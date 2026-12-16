// JunAiKey 正典收斂 — AI Council 對照模式（原生實作，未 vendoring 上游碼）
// 查證 2026-12-16：AI Council（ai-council-io/ai-council，Apache-2.0）把決策、
// 筆記與慣例錨定在它們描述的程式碼上；MCP server 與 hooks 在 agent 讀寫該
// 檔案時把適用條目送進 context；底層程式碼改變時知識審查重新檢查對應條目。
// 本模組只做錨定/適用/審查的確定性核心，不接其容器棧、不送資料出去。
// 正典收斂原則：現行裁決優先，舊版保留在譜系中（superseded 不刪除）。
import { createHash } from "node:crypto";
import { Type, type Static } from "@sinclair/typebox";
import { Value } from "@sinclair/typebox/value";

export const EntryKind = Type.Union([
  Type.Literal("decision"), Type.Literal("note"),
  Type.Literal("convention"), Type.Literal("rule"),
]);
export type EntryKind = Static<typeof EntryKind>;

export const EntryStatus = Type.Union([
  Type.Literal("active"), Type.Literal("needs-review"), Type.Literal("superseded"),
]);
export type EntryStatus = Static<typeof EntryStatus>;

// 錨點：檔案路徑樣式（exact / * / ** glob）＋可選符號名（函式/類別/常數）
export const Anchor = Type.Object({
  path: Type.String({ minLength: 1 }),
  symbol: Type.Optional(Type.String({ minLength: 1 })),
});
export type Anchor = Static<typeof Anchor>;

export const CanonEntry = Type.Object({
  id: Type.String({ minLength: 1 }),
  kind: EntryKind,
  title: Type.String({ minLength: 1 }),
  body: Type.String({ minLength: 1 }),
  anchors: Type.Array(Anchor, { minItems: 1 }),
  // 錨定當下被錨檔案內容的 SHA-256（path 排序後串接）；底層改變即不一致
  codeHash: Type.String({ pattern: "^[0-9a-f]{64}$" }),
  revision: Type.Integer({ minimum: 1 }),
  status: EntryStatus,
  supersedes: Type.Optional(Type.String()),
});
export type CanonEntry = Static<typeof CanonEntry>;

export type FileContents = Record<string, string>;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

// glob → RegExp：** 跨目錄、* 不跨 /、? 單字元（不含 /），其餘字面跳脫
export function globToRegExp(glob: string): RegExp {
  let re = "^";
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "*") {
      if (glob[i + 1] === "*") { re += ".*"; i++; if (glob[i + 1] === "/") i++; }
      else re += "[^/]*";
    } else if (c === "?") re += "[^/]";
    else re += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(re + "$");
}
export const pathMatches = (pattern: string, path: string) =>
  globToRegExp(pattern).test(path);

// 被錨檔案集合的雜湊：只取命中任一錨點的檔案，path 排序確定性串接。
// 錨點無任何命中檔案 → throw（錨到不存在的程式碼不成立，fail-closed）。
export function anchoredHash(anchors: Anchor[], files: FileContents): string {
  const hit = Object.keys(files)
    .filter((p) => anchors.some((a) => pathMatches(a.path, p)))
    .sort();
  if (hit.length === 0) throw new Error("anchor matches no file: " + anchors.map((a) => a.path).join(","));
  return sha256(hit.map((p) => p + "\0" + files[p]).join("\0"));
}

export interface NewEntry {
  id: string; kind: EntryKind; title: string; body: string;
  anchors: Anchor[]; supersedes?: string;
}

// 建立條目並錨定到當下程式碼內容
export function anchorEntry(input: NewEntry, files: FileContents): CanonEntry {
  const entry: CanonEntry = {
    ...input,
    codeHash: anchoredHash(input.anchors, files),
    revision: 1,
    status: "active",
  };
  if (!Value.Check(CanonEntry, entry)) throw new Error("invalid canon entry: " + input.id);
  return entry;
}

// 讀寫檔案時適用的條目（MCP/hooks 送進 agent context 的內容）。
// 只給 active；needs-review 一併標示提醒先審查；superseded 永不送（譜系保留）。
export interface HookPayload {
  event: "read" | "edit";
  path: string;
  rules: { id: string; kind: EntryKind; title: string; body: string; status: EntryStatus; symbol?: string }[];
}
export function rulesForFile(
  entries: CanonEntry[], path: string, event: "read" | "edit",
): HookPayload {
  const rules = entries
    .filter((e) => e.status !== "superseded")
    .flatMap((e) => e.anchors
      .filter((a) => pathMatches(a.path, path))
      .map((a) => ({
        id: e.id, kind: e.kind, title: e.title, body: e.body,
        status: e.status, ...(a.symbol ? { symbol: a.symbol } : {}),
      })))
    .sort((x, y) => x.id.localeCompare(y.id) || (x.symbol ?? "").localeCompare(y.symbol ?? ""));
  // 同條目多錨點命中同一檔案只送一次（保留第一個符號標示）
  const seen = new Set<string>();
  return { event, path, rules: rules.filter((r) => !seen.has(r.id) && seen.add(r.id)) };
}

// 知識審查：底層程式碼改變（雜湊不一致或被錨檔案消失）→ needs-review。
// 回傳更新後條目（不改輸入）與待審清單；未變者維持 active。
export function reviewKnowledge(
  entries: CanonEntry[], files: FileContents,
): { entries: CanonEntry[]; needsReview: string[] } {
  const needsReview: string[] = [];
  const out = entries.map((e) => {
    if (e.status === "superseded") return e;
    let current: string | null = null;
    try { current = anchoredHash(e.anchors, files); } catch { current = null; }
    if (current === e.codeHash) return e.status === "active" ? e : { ...e, status: "active" as const };
    needsReview.push(e.id);
    return { ...e, status: "needs-review" as const };
  });
  return { entries: out, needsReview: needsReview.sort() };
}

// 審查後確認仍成立：以新內容重新錨定，revision+1，回 active
export function reaffirm(entry: CanonEntry, files: FileContents): CanonEntry {
  if (entry.status === "superseded") throw new Error("cannot reaffirm superseded entry: " + entry.id);
  return {
    ...entry,
    codeHash: anchoredHash(entry.anchors, files),
    revision: entry.revision + 1,
    status: "active",
  };
}

// 正典取代：新裁決 supersede 舊條目，舊版保留譜系不刪除。
// 回傳 [舊條目(superseded), 新條目(active, supersedes=舊id)]。
export function supersede(
  oldEntry: CanonEntry, input: Omit<NewEntry, "supersedes">, files: FileContents,
): [CanonEntry, CanonEntry] {
  if (oldEntry.status === "superseded") throw new Error("already superseded: " + oldEntry.id);
  const next = anchorEntry({ ...input, supersedes: oldEntry.id }, files);
  return [{ ...oldEntry, status: "superseded" }, next];
}

// JunAiKey 正典種子：命名/用字規則錨定到程式碼，讀寫時自動送達。
export function junAiKeyCanonSeed(files: FileContents): CanonEntry[] {
  const seed: NewEntry[] = [
    {
      id: "canon-naming", kind: "rule", title: "命名正典",
      body: "JunAiKey（非鵬洛客/Planeswalker/Jun.Ai）、ESG GO（非 InfoOne）、5T 協議（非 4T）、Aitable（非 Airtable）、OmniAgent 萬能代理（非 Second Me）、主堡/Core Bastion、封緘=Seal。",
      anchors: [{ path: "src/**/*.ts" }, { path: "packages/**/src/*.ts" }],
    },
    {
      id: "canon-devotion", kind: "rule", title: "奉獻用字",
      body: "萬能元鑰核心 [-X] 奉獻換取神器；用「奉獻」不用「犧牲」。",
      anchors: [{ path: "src/**/*.ts" }, { path: "docs/**/*.md" }],
    },
    {
      id: "canon-stack", kind: "convention", title: "技術棧",
      body: "Supabase/Postgres；@sinclair/typebox TypeBox AOT，不用 Zod。",
      anchors: [{ path: "packages/**/package.json" }, { path: "package.json" }],
    },
    {
      id: "canon-approval", kind: "decision", title: "逐項核准邊界",
      body: "合併/寄送/刪除/發布/付款/登入逐項核准；規則送達不是核准，證據閘門與人類核准兩道門都要過。",
      anchors: [{ path: "packages/evidence-gate/src/*.ts" }, { path: "packages/harness/src/*.ts" }],
    },
  ];
  // 種子只錨定實際存在的檔案；全無命中者略過（不捏造錨點）
  return seed.flatMap((s) => {
    try { return [anchorEntry(s, files)]; } catch { return []; }
  });
}
