// 萬能分工 OmniDivision — 適配 DingJun1028/ai-team-system (MIT, head 50d35d1)
// 安全子集：PM 制分工表、水位 50/80/90、額度筆記四行、交接格式、探針制。
// 不採用：Jetpost/急件通道本體、密語機制（JunAiKey 核准門更嚴）、
// 紅黃綠授權原級（合併/刪除/寄送/付款/登入/密鑰一律逐項核准，永不自動）。
export type Water = "green" | "yellow" | "orange" | "red" | "unknown";
export interface Member { id: string; strengths: string[]; limits: string[]; quotaPct: number | null; probed: boolean }
export function waterLevel(pct: number | null): Water {
  if (pct === null || !Number.isFinite(pct)) return "unknown"; // 無法查核不編數字
  if (pct >= 90) return "red"; if (pct > 80) return "orange";
  if (pct > 50) return "yellow"; return "green";
}
export const badge: Record<Water, string> = { green: "精神飽滿", yellow: "有點忙", orange: "電量不足", red: "充電中", unknown: "待回報" };
/** 派工：已探針、非紅燈、水位最低優先；未知水位不派重工作。 */
export function pickAssignee(members: Member[], heavy = false): Member | null {
  const ok = members.filter(m => m.probed && waterLevel(m.quotaPct) !== "red" && !(heavy && m.quotaPct === null));
  return ok.sort((a, b) => (a.quotaPct ?? 999) - (b.quotaPct ?? 999))[0] ?? null;
}
export interface Handoff { from: string; to: string; deadline: string; status: string; background: string; task: string; deliverable: string; limits: string }
export function validateHandoff(h: Partial<Handoff>): string[] {
  return (["from","to","deadline","status","background","task","deliverable","limits"] as const)
    .filter(k => !h[k]?.trim()).map(k => `missing:${k}`);
}
const ALWAYS_ASK = ["merge","delete","send","publish","pay","subscribe","login","secret","deploy","migrate"];
export function authTier(action: string): "ask" | "auto" {
  return ALWAYS_ASK.some(a => action.toLowerCase().includes(a)) ? "ask" : "auto";
}
export function parseQuotaNote(text: string): { pct: number | null; status: string } {
  const m = text.match(/本週已用[：:]\s*(\d+(?:\.\d+)?)%/);
  const s = text.match(/狀態[：:]\s*(.+)/);
  return { pct: m ? Number(m[1]) : null, status: s?.[1]?.trim() ?? "無法查核" };
}
