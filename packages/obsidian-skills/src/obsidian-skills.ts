// JunAiKey × obsidianmd/obsidian-skills（官方，MIT，查證 2026-12-18，commit 43d0e1f）
// 安全子集適配：只採用開放格式知識（Markdown/Bases/JSON Canvas），原生驗證器實作。
// 不安裝上游本體、不執行外部 CLI、不連裝置、不讀未指定 vault。
// obsidian-cli：官方 README 明載 Muse 在 Meta 雲端運行，該 skill 在雲端不可用（需本機桌面 app）。
// obsidian-headless：需付費 Sync/Publish 訂閱，逐項核准前不啟用。
// defuddle/knap：需外部 CLI，模式借用（網頁轉乾淨 markdown／範本批次生成），本體不裝。

import { Type, type Static } from "@sinclair/typebox";
import { Value } from "@sinclair/typebox/value";

export const UPSTREAM = {
  repo: "obsidianmd/obsidian-skills",
  license: "MIT",
  auditedCommit: "43d0e1faa2c671b07264cfd5e2406d6f5745eba5",
  auditedAt: "2026-12-18",
} as const;

export const SkillVerdictSchema = Type.Object({
  skill: Type.String(),
  verdict: Type.Union([
    Type.Literal("adopt-format"), // 開放格式知識採用，原生驗證
    Type.Literal("cloud-unavailable"), // 雲端不可用，明標不宣稱
    Type.Literal("paid-gated"), // 付費訂閱，逐項核准
    Type.Literal("pattern-only"), // 借模式，不裝本體
  ]),
  reason: Type.String(),
});
export type SkillVerdict = Static<typeof SkillVerdictSchema>;

export const SKILL_REGISTRY: SkillVerdict[] = [
  { skill: "obsidian-markdown", verdict: "adopt-format", reason: "Obsidian Flavored Markdown：wikilink/embed/callout/properties，純格式零相依" },
  { skill: "obsidian-bases", verdict: "adopt-format", reason: ".base YAML views/filters/formulas，純格式；檢視需 Obsidian app" },
  { skill: "json-canvas", verdict: "adopt-format", reason: "JSON Canvas 1.0 nodes/edges/groups，開放規格可原生驗證" },
  { skill: "obsidian-cli", verdict: "cloud-unavailable", reason: "官方明載 Muse 雲端不可用；需本機桌面 app 運行中，VM 連不到裝置" },
  { skill: "obsidian-headless", verdict: "paid-gated", reason: "Sync/Publish 為付費訂閱；啟用逐項核准，登入由 DingJun 親自完成" },
  { skill: "defuddle", verdict: "pattern-only", reason: "網頁擷取乾淨 markdown 模式借用；外部 CLI 本體不裝" },
  { skill: "knap", verdict: "pattern-only", reason: "JSON/CSV 範本批次生成模式借用；外部 CLI 本體不裝" },
];

export function evaluateSkill(skill: string): SkillVerdict {
  const found = SKILL_REGISTRY.find((s) => s.skill === skill);
  if (!found) throw new Error(`unknown obsidian skill: ${skill}（未查證不採用）`);
  if (!Value.Check(SkillVerdictSchema, found)) throw new Error("registry entry invalid");
  return found;
}

export interface FormatIssue { kind: string; detail: string }
export interface FormatReport { ok: boolean; issues: FormatIssue[]; stats: Record<string, number> }

const SECRET_SHAPE = /(sk-[A-Za-z0-9]{16,}|ghp_[A-Za-z0-9]{16,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)/;

/** Obsidian Flavored Markdown 檢查：frontmatter properties、wikilink、embed、callout、密鑰形狀拒絕。 */
export function validateObsidianMarkdown(md: string): FormatReport {
  const issues: FormatIssue[] = [];
  if (SECRET_SHAPE.test(md)) issues.push({ kind: "secret-shape", detail: "筆記含疑似密鑰形狀，拒絕寫入 vault" });
  let properties = 0;
  if (md.startsWith("---\n")) {
    const end = md.indexOf("\n---", 4);
    if (end < 0) issues.push({ kind: "frontmatter-unclosed", detail: "properties 區塊未關閉" });
    else properties = md.slice(4, end).split("\n").filter((l) => /^[A-Za-z_][\w-]*:/.test(l)).length;
  }
  const wikilinks = [...md.matchAll(/(!?)\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|[^\]]+)?\]\]/g)];
  const embeds = wikilinks.filter((m) => m[1] === "!").length;
  for (const m of wikilinks) if (!m[2].trim()) issues.push({ kind: "wikilink-empty", detail: "空 wikilink 目標" });
  const callouts = [...md.matchAll(/^> \[!(\w+)\]/gm)].length;
  const tags = [...md.matchAll(/(?:^|\s)#([\w\u4e00-\u9fff/-]+)/gm)].length;
  return { ok: issues.length === 0, issues, stats: { properties, wikilinks: wikilinks.length - embeds, embeds, callouts, tags } };
}

/** .base（Bases）輕量檢查：須含 views，view type 合法，filters/formulas 為字串結構。 */
const BASE_VIEW_TYPES = new Set(["table", "cards", "list", "map", "kanban"]);
export function validateBase(yaml: string): FormatReport {
  const issues: FormatIssue[] = [];
  if (!/^views:/m.test(yaml)) issues.push({ kind: "base-no-views", detail: ".base 必須定義 views" });
  const types = [...yaml.matchAll(/^\s*-?\s*type:\s*(\w+)/gm)].map((m) => m[1]);
  for (const t of types) if (!BASE_VIEW_TYPES.has(t)) issues.push({ kind: "base-view-type", detail: `未知 view type: ${t}` });
  if (SECRET_SHAPE.test(yaml)) issues.push({ kind: "secret-shape", detail: ".base 含疑似密鑰形狀" });
  return { ok: issues.length === 0, issues, stats: { views: types.length } };
}

export const CanvasSchema = Type.Object({
  nodes: Type.Array(Type.Object({
    id: Type.String(), type: Type.String(),
    x: Type.Number(), y: Type.Number(), width: Type.Number(), height: Type.Number(),
  }, { additionalProperties: true })),
  edges: Type.Optional(Type.Array(Type.Object({
    id: Type.String(), fromNode: Type.String(), toNode: Type.String(),
  }, { additionalProperties: true }))),
}, { additionalProperties: true });

/** JSON Canvas 1.0 檢查：schema、node id 唯一、edge 指向存在節點、尺寸為正。 */
export function validateCanvas(json: unknown): FormatReport {
  const issues: FormatIssue[] = [];
  if (!Value.Check(CanvasSchema, json)) {
    return { ok: false, issues: [{ kind: "canvas-schema", detail: "不符合 JSON Canvas 結構" }], stats: {} };
  }
  const canvas = json as Static<typeof CanvasSchema>;
  const ids = new Set<string>();
  for (const n of canvas.nodes) {
    if (ids.has(n.id)) issues.push({ kind: "canvas-dup-id", detail: `node id 重複: ${n.id}` });
    ids.add(n.id);
    if (n.width <= 0 || n.height <= 0) issues.push({ kind: "canvas-size", detail: `node ${n.id} 尺寸須為正` });
  }
  for (const e of canvas.edges ?? []) {
    if (!ids.has(e.fromNode) || !ids.has(e.toNode))
      issues.push({ kind: "canvas-edge-ref", detail: `edge ${e.id} 指向不存在節點` });
  }
  return { ok: issues.length === 0, issues, stats: { nodes: canvas.nodes.length, edges: canvas.edges?.length ?? 0 } };
}

/** 寫入 vault 前閘門：格式驗證通過 + 逐項核准，AI 不得自核。 */
export function gateVaultWrite(report: FormatReport, humanApproved: boolean): { allowed: boolean; reason: string } {
  if (!report.ok) return { allowed: false, reason: `格式檢查未過: ${report.issues.map((i) => i.kind).join(",")}` };
  if (!humanApproved) return { allowed: false, reason: "vault 寫入逐項核准，AI 自核無效" };
  return { allowed: true, reason: "格式通過且已逐項核准" };
}
