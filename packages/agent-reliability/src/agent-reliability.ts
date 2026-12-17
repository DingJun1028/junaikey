/**
 * JunAiKey · agent-reliability-core 0.8.2 模式原生實作
 *
 * 查證來源（2026-12-18）：PyPI agent-reliability-core 0.8.2
 * https://pypi.org/project/agent-reliability-core/
 * - 2026-12-17 上傳，MIT，Python 3.9+、stdlib only、零相依、
 *   本機檔案、no LLM calls；import 名 agent_reliability。
 * - EditGate：backup → edit → compile/run check → audit → rollback；
 *   失敗的 gate 留著（no silent success），直到修好或回滾；
 *   rollback／history-restore 等破壞性動作須 explicit confirm；
 *   gate_policy.json 可限制 allowed_verify_commands。
 * - IntegrityGuard：manifest snapshot、tamper detection、
 *   hash-chained history（snapshot + blobs）、restore；
 *   典型 watch：AGENTS.md、memory。
 * - 限制（上游自述）：EditGate 只 compile Python、audit 只看
 *   gate 登記檔、history 非 git 替代、blobs 未壓縮、無加密。
 *
 * 本模組為 JunAiKey 原生實作：不 pip 安裝、不連上游、不假造其
 * API、不執行 shell 驗證指令（驗證證據由外部真實執行後登記）、
 * 不直接寫檔（回滾／還原只回傳內容收據，由人類套用）。
 * JunAiKey 邊界（比上游更嚴）：
 * - 每個檔案編輯先提案、人類逐項核准（綁內容 SHA-256、單次、
 *   1 小時逾期、批次與 agent 自核拒絕）才可 begin 備份開 gate。
 * - verify 證據須含真實指令與 exitCode；指令須在 allowlist
 *   （預設拒絕未列指令）；失敗 gate 保持開啟，audit 必須乾淨
 *   才可宣稱完成。
 * - rollback／history restore 為破壞性：人類逐項核准＋exact
 *   「GO」才回傳還原內容，且只回傳、不自動套用。
 * - 密鑰形狀內容拒絕入備份／歷史；稽核只記雜湊、hash 鏈串接。
 */
import { createHash } from "node:crypto";
import { Type, type Static } from "@sinclair/typebox";
import { TypeCompiler } from "@sinclair/typebox/compiler";

export const AGENT_RELIABILITY_CORE = {
  version: "0.8.2",
  releasedAt: "2026-12-17",
  source: "https://pypi.org/project/agent-reliability-core/",
  license: "MIT",
  runtime: "python>=3.9 stdlib-only zero-dependencies",
  importName: "agent_reliability",
  modules: ["ErrorJournal", "EditGate", "IntegrityGuard"],
  stateDir: ".agent_reliability/",
  limits: [
    "EditGate compiles Python only upstream; other types need a real checker",
    "audit checks gate-registered files only, not the whole repo",
    "hash-chained local history is not a git replacement; no encryption yet",
  ],
} as const;

export const ActorSchema = Type.Object({
  id: Type.String({ minLength: 1 }),
  kind: Type.Union([Type.Literal("agent"), Type.Literal("human")]),
});
export type Actor = Static<typeof ActorSchema>;

export const EditProposalSchema = Type.Object({
  path: Type.String({ minLength: 1, maxLength: 300 }),
  purpose: Type.String({ minLength: 1, maxLength: 500 }),
  /** 編輯前內容（備份來源）；密鑰形狀拒絕。 */
  beforeContent: Type.String({ maxLength: 200_000 }),
});
export type EditProposalInput = Static<typeof EditProposalSchema>;

export const VerifyEvidenceSchema = Type.Object({
  /** 外部真實執行過的驗證指令；須命中 allowlist。 */
  command: Type.String({ minLength: 1, maxLength: 300 }),
  exitCode: Type.Integer(),
  /** 編輯後內容；與 gate 綁定雜湊比對。 */
  afterContent: Type.String({ maxLength: 200_000 }),
});
export type VerifyEvidence = Static<typeof VerifyEvidenceSchema>;

const ActorCheck = TypeCompiler.Compile(ActorSchema);
const ProposalCheck = TypeCompiler.Compile(EditProposalSchema);
const EvidenceCheck = TypeCompiler.Compile(VerifyEvidenceSchema);

const SECRET_PATTERNS: RegExp[] = [
  /\bsk-[A-Za-z0-9_-]{16,}\b/,
  /\bghp_[A-Za-z0-9]{20,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\b(api[_-]?key|access[_-]?token|password|cookie)\s*[:=]\s*\S+/i,
];

function hashOf(parts: string[]): string {
  return createHash("sha256").update(parts.join("|"), "utf8").digest("hex");
}
function assertNoSecret(label: string, text: string): void {
  for (const re of SECRET_PATTERNS) {
    if (re.test(text)) throw new Error(`suspected secret rejected in ${label}`);
  }
}
function assertSafePath(path: string): void {
  if (path.startsWith("/") || path.split("/").includes("..")) {
    throw new Error(`unsafe path rejected: ${path}`);
  }
}

export interface GateRecord {
  id: string;
  path: string;
  purpose: string;
  proposedBy: string;
  beforeHash: string;
  proposalHash: string;
  status: "pending" | "approved" | "open" | "verified" | "failed" | "rolled-back";
  approvedBy?: string;
  expiresAt?: string;
  verifyCommand?: string;
}

interface GateInternal extends GateRecord {
  backupContent: string;
}

export interface HistoryEntry {
  index: number;
  note: string;
  prevHash: string;
  entryHash: string;
  files: { path: string; hash: string }[];
}

/**
 * EditGate + IntegrityGuard 合一閘門。
 * allowlist：允許的驗證指令前綴（對應上游 allowed_verify_commands）；
 * 空清單 = 全部拒絕（fail-closed），須由人類設定。
 */
export class ReliabilityGate {
  #gates = new Map<string, GateInternal>();
  #manifest = new Map<string, string>(); // path -> hash
  #history: (HistoryEntry & { blobs: Map<string, string> })[] = [];
  #audit: { action: string; hash: string }[] = [];
  #seq = 0;
  readonly #allowedVerifyPrefixes: string[];

  constructor(allowedVerifyPrefixes: string[] = []) {
    this.#allowedVerifyPrefixes = [...allowedVerifyPrefixes];
  }

  #log(action: string, hash: string): void {
    const prev = this.#audit.at(-1)?.hash ?? "genesis";
    this.#audit.push({ action, hash: hashOf([prev, action, hash]) });
  }
  auditTrail(): readonly { action: string; hash: string }[] {
    return [...this.#audit];
  }

  // ---- EditGate ----

  /** 提案編輯：登記編輯前內容雜湊，尚未備份、尚未開 gate。 */
  proposeEdit(input: EditProposalInput, by: Actor): GateRecord {
    if (!ActorCheck.Check(by)) throw new Error("invalid actor");
    if (!ProposalCheck.Check(input)) throw new Error("invalid edit proposal");
    assertSafePath(input.path);
    assertNoSecret("purpose", input.purpose);
    assertNoSecret("beforeContent", input.beforeContent);
    for (const g of this.#gates.values()) {
      if (g.path === input.path && (g.status === "open" || g.status === "failed")) {
        throw new Error(`gate already open for ${input.path}; fix or roll back first`);
      }
    }
    const beforeHash = hashOf([input.beforeContent]);
    const gate: GateInternal = {
      id: `gate-${++this.#seq}`,
      path: input.path,
      purpose: input.purpose,
      proposedBy: by.id,
      beforeHash,
      proposalHash: hashOf([input.path, input.purpose, beforeHash, by.id]),
      status: "pending",
      backupContent: input.beforeContent,
    };
    this.#gates.set(gate.id, gate);
    this.#log("propose-edit", gate.proposalHash);
    return this.#public(gate);
  }

  /** 人類逐項核准：綁提案雜湊、單次、1 小時逾期。 */
  approveEdit(id: string, by: Actor, now: Date = new Date()): GateRecord {
    if (Array.isArray(id)) throw new Error("batch approval rejected: approve one by one");
    if (!ActorCheck.Check(by) || by.kind !== "human") {
      throw new Error("only a human may approve; agent self-approval rejected");
    }
    const g = this.#mustGate(id);
    if (g.status !== "pending") throw new Error(`gate not pending: ${id}`);
    if (g.proposedBy === by.id) throw new Error("proposer may not approve own proposal");
    g.status = "approved";
    g.approvedBy = by.id;
    g.expiresAt = new Date(now.getTime() + 3600_000).toISOString();
    this.#log("approve-edit", g.proposalHash);
    return this.#public(g);
  }

  /** 核准後 begin：備份已在提案時封存，此處正式開 gate。 */
  begin(id: string, now: Date = new Date()): GateRecord {
    const g = this.#mustGate(id);
    if (g.status !== "approved") throw new Error(`gate not approved: ${id}`);
    if (g.expiresAt && now.getTime() > Date.parse(g.expiresAt)) {
      g.status = "rolled-back";
      throw new Error("approval expired (1h); re-propose");
    }
    g.status = "open";
    this.#log("gate-begin-backup", g.beforeHash);
    return this.#public(g);
  }

  /**
   * 登記外部真實驗證證據。本模組不執行指令。
   * exitCode=0 且指令在 allowlist → verified；否則 gate 留著（failed）。
   */
  verify(id: string, evidence: VerifyEvidence): GateRecord {
    if (!EvidenceCheck.Check(evidence)) throw new Error("invalid verify evidence");
    assertNoSecret("afterContent", evidence.afterContent);
    const g = this.#mustGate(id);
    if (g.status !== "open" && g.status !== "failed") {
      throw new Error(`gate not open: ${id}`);
    }
    const allowed = this.#allowedVerifyPrefixes.some((p) =>
      evidence.command.startsWith(p),
    );
    if (!allowed) {
      g.status = "failed";
      this.#log("gate-verify-rejected-command", hashOf([g.proposalHash, evidence.command]));
      throw new Error("verify command not in allowlist; gate stays open");
    }
    g.verifyCommand = evidence.command;
    if (evidence.exitCode !== 0) {
      g.status = "failed"; // no silent success：失敗 gate 留著
      this.#log("gate-verify-failed", hashOf([g.proposalHash, String(evidence.exitCode)]));
      return this.#public(g);
    }
    g.status = "verified";
    this.#log("gate-verified", hashOf([g.proposalHash, hashOf([evidence.afterContent])]));
    return this.#public(g);
  }

  /** audit：回傳未關閉 gate（open/failed）；空陣列才可宣稱完成。 */
  audit(): GateRecord[] {
    return [...this.#gates.values()]
      .filter((g) => g.status === "open" || g.status === "failed")
      .map((g) => this.#public(g));
  }

  /**
   * 回滾：破壞性，人類逐項核准＋exact「GO」。
   * 只回傳備份內容收據，不自動寫檔。
   */
  rollback(
    id: string,
    by: Actor,
    opts: { go?: string } = {},
  ): { path: string; restoredContent: string; receiptHash: string } {
    if (Array.isArray(id)) throw new Error("batch rollback rejected");
    if (!ActorCheck.Check(by) || by.kind !== "human") {
      throw new Error("only a human may roll back");
    }
    if (opts.go !== "GO") throw new Error('rollback requires exact "GO"');
    const g = this.#mustGate(id);
    if (g.status !== "open" && g.status !== "failed") {
      throw new Error(`gate not open/failed: ${id}`);
    }
    g.status = "rolled-back";
    const receiptHash = hashOf([g.proposalHash, g.beforeHash, by.id]);
    this.#log("gate-rollback", receiptHash);
    return { path: g.path, restoredContent: g.backupContent, receiptHash };
  }

  // ---- IntegrityGuard ----

  /** snapshot：登記受保護檔（AGENTS.md／memory 等）內容雜湊清單。 */
  snapshot(files: { path: string; content: string }[]): { path: string; hash: string }[] {
    if (files.length === 0) throw new Error("snapshot requires at least one watched file");
    this.#manifest.clear();
    for (const f of files) {
      assertSafePath(f.path);
      assertNoSecret(`watched file ${f.path}`, f.content);
      this.#manifest.set(f.path, hashOf([f.content]));
    }
    const out = [...this.#manifest].map(([path, hash]) => ({ path, hash }));
    this.#log("guard-snapshot", hashOf(out.map((o) => `${o.path}:${o.hash}`)));
    return out;
  }

  /** verify：與 manifest 比對，偵測竄改／遺失／新增。 */
  guardVerify(files: { path: string; content: string }[]): {
    ok: boolean;
    tampered: string[];
    missing: string[];
    added: string[];
  } {
    const seen = new Map(files.map((f) => [f.path, hashOf([f.content])]));
    const tampered: string[] = [];
    const missing: string[] = [];
    for (const [path, hash] of this.#manifest) {
      if (!seen.has(path)) missing.push(path);
      else if (seen.get(path) !== hash) tampered.push(path);
    }
    const added = [...seen.keys()].filter((p) => !this.#manifest.has(p));
    const ok = tampered.length === 0 && missing.length === 0 && added.length === 0;
    this.#log("guard-verify", hashOf([String(ok), ...tampered, ...missing, ...added]));
    return { ok, tampered, missing, added };
  }

  /** history-save：hash 鏈串接的快照＋blobs（密鑰形狀拒絕）。 */
  historySave(
    files: { path: string; content: string }[],
    note: string,
  ): HistoryEntry {
    if (files.length === 0) throw new Error("history-save requires watched files");
    assertNoSecret("history note", note);
    const blobs = new Map<string, string>();
    const entries: { path: string; hash: string }[] = [];
    for (const f of files) {
      assertSafePath(f.path);
      assertNoSecret(`watched file ${f.path}`, f.content);
      blobs.set(f.path, f.content);
      entries.push({ path: f.path, hash: hashOf([f.content]) });
    }
    const prevHash = this.#history.at(-1)?.entryHash ?? "genesis";
    const entryHash = hashOf([
      prevHash, note, ...entries.map((e) => `${e.path}:${e.hash}`),
    ]);
    const entry = {
      index: this.#history.length,
      note,
      prevHash,
      entryHash,
      files: entries,
      blobs,
    };
    this.#history.push(entry);
    this.#log("guard-history-save", entryHash);
    const { blobs: _blobs, ...pub } = entry;
    return pub;
  }

  /** history-verify：重算整條 hash 鏈與 blob 雜湊。 */
  historyVerify(): { ok: boolean; count: number; brokenAt?: number } {
    let prev = "genesis";
    for (const e of this.#history) {
      const recomputed = hashOf([
        prev, e.note, ...e.files.map((f) => `${f.path}:${f.hash}`),
      ]);
      const blobOk = e.files.every(
        (f) => hashOf([e.blobs.get(f.path) ?? ""]) === f.hash,
      );
      if (e.prevHash !== prev || recomputed !== e.entryHash || !blobOk) {
        return { ok: false, count: this.#history.length, brokenAt: e.index };
      }
      prev = e.entryHash;
    }
    return { ok: true, count: this.#history.length };
  }

  /**
   * history-restore：破壞性，人類逐項核准＋exact「GO」。
   * 只回傳該版內容，不自動寫檔覆蓋現行 memory。
   */
  historyRestore(
    index: number,
    by: Actor,
    opts: { go?: string } = {},
  ): { index: number; files: { path: string; content: string }[]; receiptHash: string } {
    if (!ActorCheck.Check(by) || by.kind !== "human") {
      throw new Error("only a human may restore history");
    }
    if (opts.go !== "GO") throw new Error('history restore requires exact "GO"');
    const e = this.#history[index];
    if (!e) throw new Error(`history index not found: ${index}`);
    const receiptHash = hashOf([e.entryHash, by.id]);
    this.#log("guard-history-restore", receiptHash);
    return {
      index,
      files: [...e.blobs].map(([path, content]) => ({ path, content })),
      receiptHash,
    };
  }

  /** 只呈現上游安裝計畫，不執行 pip、不下載。 */
  installPlan(): { steps: string[]; executed: false } {
    return {
      steps: [
        "人類評估是否需要在隔離 venv 試跑 agent-reliability-core 0.8.2（PyPI 無 provenance）",
        "正式流程先用本原生閘門：提案→逐項核准→備份開 gate→真實驗證→audit 乾淨",
        "AGENTS.md／memory 變更前後 snapshot＋history-save，竄改以 guardVerify 偵測",
      ],
      executed: false,
    };
  }

  #mustGate(id: string): GateInternal {
    const g = this.#gates.get(id);
    if (!g) throw new Error(`unknown gate: ${id}`);
    return g;
  }
  #public(g: GateInternal): GateRecord {
    const { backupContent: _backup, ...pub } = g;
    return { ...pub };
  }
}
