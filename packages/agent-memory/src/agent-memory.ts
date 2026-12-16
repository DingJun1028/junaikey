/**
 * JunAiKey · Agent Memory（持久記憶＋正典晉升）
 *
 * 模式來源：ipiton/agent-memory-mcp（MIT，Go + SQLite 本機 MCP server）
 * https://github.com/ipiton/agent-memory-mcp
 * 本模組為 JunAiKey 原生實作，不 vendoring 上游程式碼、不接其 binary；
 * 上游 standalone 需 embedding provider、Claude Code plugin 免設定，
 * 本模組以確定性本機 token 向量做語意搜尋，零外部呼叫。
 *
 * 原則（正典要人點頭）：
 * - 筆記一律以 raw 層寫入；agent 不能直接寫入 canonical，
 *   也不能驗證／背書自己的筆記（self-verify 禁止）。
 * - 升正典只有一條路：promoteToCanonical，且核准者必須是人類、
 *   且不得是該筆記作者本人；晉升留譜系（approver/時間/理由）。
 * - 搜尋記憶與文件一起排名，每筆命中明示信任：layer/source/
 *   confidence/freshness/owner，不裸稱可信。
 * - stewardRun 找重複／矛盾／陳舊，風險項送 review inbox，
 *   不自動刪除、不自動晉升。
 * - driftScan：來源檔改變或消失的記憶標 needs-review，
 *   正典不因漂移自動失效，但搜尋時明示待審。
 * - 持久化以 serialize/deserialize JSON 交接（呼叫端存 SQLite/檔案）；
 *   反序列化同樣禁止偽造 canonical（無晉升譜系者降回 raw）。
 */
import { createHash, randomUUID } from "node:crypto";
import { Type, type Static } from "@sinclair/typebox";
import { TypeCompiler } from "@sinclair/typebox/compiler";

// ------------------------------------------------------------------ schemas

export const ActorSchema = Type.Object({
  id: Type.String({ minLength: 1 }),
  kind: Type.Union([Type.Literal("agent"), Type.Literal("human")]),
});
export type Actor = Static<typeof ActorSchema>;

export const MemorySourceSchema = Type.Union([
  Type.Literal("decision"),
  Type.Literal("fact"),
  Type.Literal("procedure"),
  Type.Literal("doc"),
]);
export type MemorySource = Static<typeof MemorySourceSchema>;

export const PromotionSchema = Type.Object({
  approver: ActorSchema,
  approvedAt: Type.String({ minLength: 1 }),
  reason: Type.String({ minLength: 1 }),
});
export type Promotion = Static<typeof PromotionSchema>;

export const MemoryEntrySchema = Type.Object({
  id: Type.String({ minLength: 1 }),
  title: Type.String({ minLength: 1 }),
  content: Type.String({ minLength: 1 }),
  source: MemorySourceSchema,
  author: ActorSchema,
  layer: Type.Union([Type.Literal("raw"), Type.Literal("canonical")]),
  confidence: Type.Number({ minimum: 0, maximum: 1 }),
  owner: Type.String({ minLength: 1 }),
  tags: Type.Array(Type.String()),
  sourceFile: Type.Optional(Type.String({ minLength: 1 })),
  sourceHash: Type.Optional(Type.String({ minLength: 64, maxLength: 64 })),
  needsReview: Type.Boolean(),
  promotion: Type.Optional(PromotionSchema),
  createdAt: Type.String({ minLength: 1 }),
  updatedAt: Type.String({ minLength: 1 }),
});
export type MemoryEntry = Static<typeof MemoryEntrySchema>;

const EntryCheck = TypeCompiler.Compile(MemoryEntrySchema);
const ActorCheck = TypeCompiler.Compile(ActorSchema);

export interface Trust {
  layer: "raw" | "canonical";
  source: MemorySource;
  confidence: number;
  freshness: number;
  owner: string;
  needsReview: boolean;
}

export interface SearchHit {
  entry: MemoryEntry;
  relevance: number;
  trust: Trust;
}

export interface ReviewItem {
  kind: "duplicate" | "contradiction" | "stale" | "drift";
  entryIds: string[];
  detail: string;
}

// ------------------------------------------------------- semantic (local)

function tokenize(text: string): string[] {
  const lower = text.toLowerCase();
  const words = lower.match(/[a-z0-9][a-z0-9_-]*/g) ?? [];
  const cjk = lower.match(/[㐀-鿿]/g) ?? [];
  const bigrams: string[] = [];
  for (let i = 0; i + 1 < cjk.length; i++) bigrams.push(cjk[i] + cjk[i + 1]);
  return [...words, ...cjk, ...bigrams];
}

function vector(text: string): Map<string, number> {
  const v = new Map<string, number>();
  for (const t of tokenize(text)) v.set(t, (v.get(t) ?? 0) + 1);
  return v;
}

function cosine(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const x of a.values()) na += x * x;
  for (const x of b.values()) nb += x * x;
  if (na === 0 || nb === 0) return 0;
  for (const [k, x] of a) dot += x * (b.get(k) ?? 0);
  return dot / Math.sqrt(na * nb);
}

export function hashContent(content: string): string {
  return createHash("sha256").update(content, "utf8").digest("hex");
}

function freshness(entry: MemoryEntry, now: Date): number {
  const ageDays =
    (now.getTime() - new Date(entry.updatedAt).getTime()) / 86_400_000;
  if (!Number.isFinite(ageDays) || ageDays <= 0) return 1;
  return Math.max(0, Math.min(1, 1 / (1 + ageDays / 90)));
}

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

// ------------------------------------------------------------------- store

export interface AddNoteInput {
  title: string;
  content: string;
  source: MemorySource;
  author: Actor;
  confidence?: number;
  owner?: string;
  tags?: string[];
  sourceFile?: string;
  sourceContent?: string;
  now?: Date;
}

export function createMemoryStore(seed: MemoryEntry[] = []) {
  const entries = new Map<string, MemoryEntry>();
  for (const e of seed) entries.set(e.id, sanitize(clone(e)));

  /** 無晉升譜系的 canonical 一律降回 raw（防偽造正典）。 */
  function sanitize(e: MemoryEntry): MemoryEntry {
    if (!EntryCheck.Check(e)) throw new Error("invalid memory entry");
    if (e.layer === "canonical" && !e.promotion) {
      e.layer = "raw";
      e.needsReview = true;
    }
    if (
      e.promotion &&
      (e.promotion.approver.kind !== "human" ||
        e.promotion.approver.id === e.author.id)
    ) {
      e.layer = "raw";
      e.needsReview = true;
      delete e.promotion;
    }
    return e;
  }

  function addNote(input: AddNoteInput): MemoryEntry {
    if (!ActorCheck.Check(input.author)) throw new Error("invalid author");
    if (!input.title.trim() || !input.content.trim())
      throw new Error("title/content required");
    const now = (input.now ?? new Date()).toISOString();
    const entry: MemoryEntry = {
      id: randomUUID(),
      title: input.title,
      content: input.content,
      source: input.source,
      author: clone(input.author),
      // 硬規則：寫入一律 raw，canonical 只能經 promoteToCanonical。
      layer: "raw",
      confidence: Math.max(0, Math.min(1, input.confidence ?? 0.5)),
      owner: input.owner ?? input.author.id,
      tags: [...(input.tags ?? [])],
      ...(input.sourceFile ? { sourceFile: input.sourceFile } : {}),
      ...(input.sourceContent !== undefined
        ? { sourceHash: hashContent(input.sourceContent) }
        : {}),
      needsReview: false,
      createdAt: now,
      updatedAt: now,
    };
    entries.set(entry.id, entry);
    return clone(entry);
  }

  function get(id: string): MemoryEntry {
    const e = entries.get(id);
    if (!e) throw new Error(`memory not found: ${id}`);
    return clone(e);
  }

  function search(
    query: string,
    opts: { limit?: number; now?: Date } = {},
  ): SearchHit[] {
    const q = vector(query);
    const now = opts.now ?? new Date();
    const hits: SearchHit[] = [];
    for (const e of entries.values()) {
      const relevance = cosine(
        q,
        vector(`${e.title} ${e.content} ${e.tags.join(" ")}`),
      );
      if (relevance <= 0) continue;
      hits.push({
        entry: clone(e),
        relevance,
        trust: {
          layer: e.layer,
          source: e.source,
          confidence: e.confidence,
          freshness: freshness(e, now),
          owner: e.owner,
          needsReview: e.needsReview,
        },
      });
    }
    // 相關性為主；同分時 canonical 在前、較新在前（確定性）。
    hits.sort(
      (a, b) =>
        b.relevance - a.relevance ||
        (a.trust.layer === b.trust.layer
          ? b.entry.updatedAt.localeCompare(a.entry.updatedAt)
          : a.trust.layer === "canonical"
            ? -1
            : 1),
    );
    return hits.slice(0, opts.limit ?? 10);
  }

  /**
   * 唯一晉升路徑。核准者須為人類且非作者本人；
   * agent 自背書、作者自核准一律拒絕（fail-closed）。
   */
  function promoteToCanonical(
    id: string,
    approval: { approver: Actor; reason: string; now?: Date },
  ): MemoryEntry {
    const e = entries.get(id);
    if (!e) throw new Error(`memory not found: ${id}`);
    if (!ActorCheck.Check(approval.approver))
      throw new Error("invalid approver");
    if (approval.approver.kind !== "human")
      throw new Error("only a human can promote to canonical");
    if (approval.approver.id === e.author.id)
      throw new Error("author cannot verify/promote own note");
    if (!approval.reason.trim()) throw new Error("promotion reason required");
    if (e.layer === "canonical") throw new Error("already canonical");
    const now = (approval.now ?? new Date()).toISOString();
    e.layer = "canonical";
    e.needsReview = false;
    e.promotion = {
      approver: clone(approval.approver),
      approvedAt: now,
      reason: approval.reason,
    };
    e.updatedAt = now;
    return clone(e);
  }

  /** steward：重複／矛盾／陳舊送 review inbox，不自動刪除或晉升。 */
  function stewardRun(
    opts: { now?: Date; staleDays?: number; duplicateThreshold?: number } = {},
  ): ReviewItem[] {
    const now = opts.now ?? new Date();
    const staleMs = (opts.staleDays ?? 180) * 86_400_000;
    const threshold = opts.duplicateThreshold ?? 0.9;
    const list = [...entries.values()];
    const items: ReviewItem[] = [];
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        const sim = cosine(
          vector(`${a.title} ${a.content}`),
          vector(`${b.title} ${b.content}`),
        );
        if (a.title === b.title && a.content !== b.content) {
          items.push({
            kind: "contradiction",
            entryIds: [a.id, b.id],
            detail: `同標題「${a.title}」內容不一致，待人類裁決`,
          });
        } else if (sim >= threshold) {
          items.push({
            kind: "duplicate",
            entryIds: [a.id, b.id],
            detail: `語意相似度 ${sim.toFixed(2)}，疑似重複`,
          });
        }
      }
      const e = list[i];
      if (
        e.layer === "raw" &&
        now.getTime() - new Date(e.updatedAt).getTime() > staleMs
      ) {
        items.push({
          kind: "stale",
          entryIds: [e.id],
          detail: `raw 筆記逾 ${opts.staleDays ?? 180} 天未更新`,
        });
      }
    }
    return items;
  }

  /** drift：來源檔現況雜湊與錨定不符／檔案消失 → needs-review。 */
  function driftScan(current: Record<string, string | null>): ReviewItem[] {
    const items: ReviewItem[] = [];
    for (const e of entries.values()) {
      if (!e.sourceFile || !e.sourceHash) continue;
      if (!(e.sourceFile in current)) continue;
      const cur = current[e.sourceFile];
      const drifted = cur === null || hashContent(cur) !== e.sourceHash;
      if (drifted) {
        e.needsReview = true;
        items.push({
          kind: "drift",
          entryIds: [e.id],
          detail:
            cur === null
              ? `來源檔消失：${e.sourceFile}`
              : `來源檔已改變：${e.sourceFile}`,
        });
      }
    }
    return items;
  }

  function serialize(): string {
    return JSON.stringify({ version: 1, entries: [...entries.values()] });
  }

  return {
    addNote,
    get,
    search,
    promoteToCanonical,
    stewardRun,
    driftScan,
    serialize,
    list: () => [...entries.values()].map(clone),
  };
}

export type MemoryStore = ReturnType<typeof createMemoryStore>;

export function deserializeMemoryStore(json: string): MemoryStore {
  const parsed = JSON.parse(json) as { version: number; entries: MemoryEntry[] };
  if (parsed.version !== 1 || !Array.isArray(parsed.entries))
    throw new Error("unsupported memory store format");
  return createMemoryStore(parsed.entries);
}

/** MCP 工具清單（對照上游工具面；promote 明示人類專屬）。 */
export const agentMemoryMcpTools = [
  {
    name: "search_memory",
    description: "記憶與文件一起語意搜尋，命中附信任層級",
    humanOnly: false,
  },
  {
    name: "add_note",
    description: "寫入 raw 筆記（不能直接寫 canonical）",
    humanOnly: false,
  },
  {
    name: "promote_to_canonical",
    description: "升為正典；核准者須為人類且非作者，agent 不能自背書",
    humanOnly: true,
  },
  {
    name: "steward_run",
    description: "找重複／矛盾／陳舊，風險項送 review inbox",
    humanOnly: false,
  },
  {
    name: "drift_scan",
    description: "來源檔改變或消失的記憶標 needs-review",
    humanOnly: false,
  },
] as const;
