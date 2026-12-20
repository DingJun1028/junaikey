/**
 * lockOmniSpace / verifyOmniSpace — 遞迴 canonical JSON + SHA-256 + Object.freeze。
 *
 * 修正 Gemini 原版 bug：JSON.stringify(space, Object.keys(space).sort())
 * 只排序頂層鍵，巢狀物件鍵序不穩、雜湊不可靠。
 * 本版：遞迴排序所有巢狀鍵、陣列保序；只接受 JSON 值
 * （拒絕 undefined/function/symbol/bigint/非有限數字）。
 *
 * 雜湊涵蓋範圍：整個 OmniSpace，但排除 lock 本身三欄——
 * governance.trustworthy.canonicalHash / lockedAt / isFrozen——
 * 否則雜湊自我指涉、永遠對不上。其餘欄位（含 updatedAt、slots 巢狀內容）
 * 任一篡改都會使 verify 失敗。
 */
import { createHash } from "node:crypto";
import { assertValidOmniSpace, type OmniSpace } from "./schema.js";

export function canonicalJson(value: unknown): string {
  if (value === null) return "null";
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("canonicalJson: non-finite number not allowed");
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return `[${value.map((v) => canonicalJson(v)).join(",")}]`;
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const keys = Object.keys(obj).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`).join(",")}}`;
  }
  throw new Error(`canonicalJson: unsupported type ${typeof value}`);
}

/** 雜湊輸入：深複製後移除 lock 本身三欄。 */
export function hashInput(space: OmniSpace): unknown {
  const clone = JSON.parse(JSON.stringify(space)) as OmniSpace;
  delete clone.governance.trustworthy.canonicalHash;
  delete clone.governance.trustworthy.lockedAt;
  // isFrozen 為 lock 狀態本身，不納入雜湊（型別上必填，故以 delete 移除）
  delete (clone.governance.trustworthy as Record<string, unknown>).isFrozen;
  return clone;
}

export function computeCanonicalHash(space: OmniSpace): string {
  return createHash("sha256").update(canonicalJson(hashInput(space)), "utf8").digest("hex");
}

export function deepFreeze<T>(value: T): Readonly<T> {
  if (value !== null && typeof value === "object") {
    for (const v of Object.values(value as Record<string, unknown>)) deepFreeze(v);
    Object.freeze(value);
  }
  return value;
}

/**
 * 鎖定空間：驗證 → 計算 canonicalHash → 寫入 lockedAt/isFrozen=true → 深層 Object.freeze。
 * 回傳新物件，不改動輸入。frozen 空間之後任何寫入由 guardWrite 全阻斷。
 */
export function lockOmniSpace(space: OmniSpace, lockedAt: string = new Date().toISOString()): Readonly<OmniSpace> {
  assertValidOmniSpace(space);
  const clone = JSON.parse(JSON.stringify(space)) as OmniSpace;
  clone.governance.trustworthy.canonicalHash = computeCanonicalHash(clone);
  clone.governance.trustworthy.lockedAt = lockedAt;
  clone.governance.trustworthy.isFrozen = true;
  assertValidOmniSpace(clone);
  return deepFreeze(clone);
}

export interface VerifyResult {
  ok: boolean;
  expected: string | null;
  actual: string;
  reason?: string;
}

/** 驗證鎖定雜湊；任一涵蓋欄位被篡改（含巢狀）即 ok=false。 */
export function verifyOmniSpace(space: OmniSpace): VerifyResult {
  const expected = space.governance.trustworthy.canonicalHash ?? null;
  const actual = computeCanonicalHash(space);
  if (!expected) return { ok: false, expected, actual, reason: "not locked: canonicalHash missing" };
  return expected === actual
    ? { ok: true, expected, actual }
    : { ok: false, expected, actual, reason: "canonical hash mismatch: content tampered after lock" };
}

/** frozen 空間寫入全阻斷；未 frozen 才可寫。 */
export function guardWrite(space: OmniSpace, operation = "write"): void {
  if (space.governance.trustworthy.isFrozen) {
    throw new Error(`OmniSpace ${space.slug} is frozen (locked); ${operation} blocked`);
  }
}

/**
 * agent 動作把關：
 * - read：frozen 亦可讀。
 * - propose/execute：frozen 全阻斷。
 * - execute：另須 JunAiKey 核准門逐項核准（approved === true），預設不核准。
 */
export function assertAgentAction(
  space: OmniSpace,
  agentId: string,
  action: "read" | "propose" | "execute",
  opts: { approved?: boolean } = {},
): void {
  const binding = space.agentBindings.find((b) => b.agentId === agentId);
  if (!binding) throw new Error(`agent ${agentId} has no binding on space ${space.slug}`);
  if (!binding.capabilities.includes(action)) {
    throw new Error(`agent ${agentId} lacks capability ${action} on space ${space.slug}`);
  }
  if (action !== "read") guardWrite(space, `${action} by ${agentId}`);
  if (action === "execute" && opts.approved !== true) {
    throw new Error(`execute by ${agentId} requires JunAiKey per-item approval (核准門)`);
  }
}
