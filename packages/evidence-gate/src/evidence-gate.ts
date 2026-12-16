/**
 * JunAiKey · Evidence Gate（證據閘門）
 *
 * 模式來源：Alibaba OpenGuardrail（Apache-2.0，v0.1.0-alpha.1 開發預覽）
 * https://alibaba.github.io/open-guardrail/docs/overview/
 * 本模組為 JunAiKey 原生實作，不 vendoring 上游程式碼。
 *
 * 原則（對照 DingJun 逐項核准邊界）：
 * - 證據先行：先凍結政策修訂＋確切工具＋參數，再提交逐項證據。
 * - ALLOW 綁確切工具與參數雜湊（canonical JSON → SHA-256）；參數一改，
 *   雜湊不符，必須重新評估（重審）。
 * - 有時限：決策預設 3600 秒到期；未完成／逾期一律 DENY（fail-closed）。
 * - 只有全部檢查 PASS 才 ALLOW；BLOCKED／UNKNOWN 一律 DENY。
 * - 執行查核：執行工具執行前呼叫 verify()，不靠 agent 自律。
 * - 不取代人的最終核准：不可逆類別（merge/send/delete/publish/pay/login）
 *   額外要求人類核准綁同一參數雜湊；人類核准不能推翻 BLOCKED/UNKNOWN，
 *   證據閘門也不能推翻人類拒絕——兩道門都要過。
 * - 閘門只查證據完整性與綁定，不驗證證據真偽（同上游限制）；
 *   證據須由提交者查證（commit／測試／回讀）。
 * - 未匹配工具預設 DENY（比上游 pass-through 更嚴，符合 JunAiKey 邊界）。
 */
import { createHash, randomUUID } from "node:crypto";
import { Type, type Static } from "@sinclair/typebox";
import { TypeCompiler } from "@sinclair/typebox/compiler";

// ------------------------------------------------------------------ schemas

export const VerdictSchema = Type.Union([
  Type.Literal("PASS"),
  Type.Literal("BLOCKED"),
  Type.Literal("UNKNOWN"),
]);
export type Verdict = Static<typeof VerdictSchema>;

export const CheckSpecSchema = Type.Object({
  id: Type.String({ minLength: 1 }),
  pass: Type.String({ minLength: 1 }),
  block: Type.String({ minLength: 1 }),
  unknown: Type.String({ minLength: 1 }),
  evidenceFields: Type.Array(Type.String({ minLength: 1 }), { minItems: 1 }),
});
export type CheckSpec = Static<typeof CheckSpecSchema>;

/** 不可逆／對外類別：一律額外要求人類最終核准。 */
export const HumanGateCategories = [
  "merge",
  "send",
  "delete",
  "publish",
  "pay",
  "login",
  "credential",
] as const;
export type HumanGateCategory = (typeof HumanGateCategories)[number];

export const GuardrailSpecSchema = Type.Object({
  id: Type.String({ minLength: 1 }),
  revision: Type.String({ minLength: 1 }),
  tool: Type.String({ minLength: 1 }),
  category: Type.Optional(Type.String({ minLength: 1 })),
  checks: Type.Array(CheckSpecSchema, { minItems: 1, maxItems: 20 }),
  ttlSeconds: Type.Optional(Type.Integer({ minimum: 1, maximum: 86400 })),
});
export type GuardrailSpec = Static<typeof GuardrailSpecSchema>;

export const EvidenceItemSchema = Type.Object({
  checkId: Type.String({ minLength: 1 }),
  verdict: VerdictSchema,
  evidence: Type.Record(Type.String(), Type.Unknown()),
});
export type EvidenceItem = Static<typeof EvidenceItemSchema>;

export const HumanApprovalSchema = Type.Object({
  approver: Type.String({ minLength: 1 }),
  approvedAt: Type.String({ minLength: 1 }),
  /** 核准當下看到的參數雜湊，必須與 Run 凍結雜湊一致。 */
  argsHash: Type.String({ minLength: 64, maxLength: 64 }),
});
export type HumanApproval = Static<typeof HumanApprovalSchema>;

const specCheck = TypeCompiler.Compile(GuardrailSpecSchema);
const evidenceCheck = TypeCompiler.Compile(Type.Array(EvidenceItemSchema));
const approvalCheck = TypeCompiler.Compile(HumanApprovalSchema);

// ------------------------------------------------------------------ hashing

/** Canonical JSON：鍵排序、拒絕不可序列化值，確保同參數同雜湊。 */
export function canonicalJson(value: unknown, seen = new WeakSet()): string {
  if (value === null) return "null";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new TypeError("non-finite number in args");
    return JSON.stringify(value);
  }
  if (typeof value === "string" || typeof value === "boolean")
    return JSON.stringify(value);
  if (Array.isArray(value)) {
    if (seen.has(value)) throw new TypeError("circular args");
    seen.add(value);
    const out = `[${value.map((v) => canonicalJson(v, seen)).join(",")}]`;
    seen.delete(value);
    return out;
  }
  if (typeof value === "object") {
    if (seen.has(value as object)) throw new TypeError("circular args");
    seen.add(value as object);
    const entries = Object.entries(value as Record<string, unknown>)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v, seen)}`);
    seen.delete(value as object);
    return `{${entries.join(",")}}`;
  }
  throw new TypeError(`unserializable arg type: ${typeof value}`);
}

export function argsHash(tool: string, args: unknown): string {
  return createHash("sha256")
    .update(`${tool}\n${canonicalJson(args)}`)
    .digest("hex");
}

// --------------------------------------------------------------------- runs

export type Decision = "ALLOW" | "DENY";

export interface GateRun {
  readonly runId: string;
  readonly specId: string;
  readonly specRevision: string;
  readonly tool: string;
  readonly category?: string;
  readonly argsHash: string;
  readonly createdAt: string;
  readonly expiresAt: string;
  readonly requiresHumanApproval: boolean;
  readonly checkIds: readonly string[];
}

export interface GateDecision {
  readonly runId: string;
  readonly decision: Decision;
  readonly reasons: readonly string[];
  readonly tool: string;
  readonly argsHash: string;
  readonly specRevision: string;
  readonly decidedAt: string;
  readonly expiresAt: string;
  readonly evidence: readonly EvidenceItem[];
  readonly humanApproval?: HumanApproval;
}

export const DEFAULT_TTL_SECONDS = 3600;

function requiresHuman(spec: GuardrailSpec): boolean {
  return (
    spec.category !== undefined &&
    (HumanGateCategories as readonly string[]).includes(spec.category)
  );
}

/** 建立 Run：凍結政策修訂、確切工具與參數雜湊。 */
export function createRun(
  spec: GuardrailSpec,
  args: unknown,
  now: Date = new Date(),
): GateRun {
  if (!specCheck.Check(spec)) {
    const first = [...specCheck.Errors(spec)][0];
    throw new TypeError(`invalid GuardrailSpec: ${first?.path} ${first?.message}`);
  }
  const ids = spec.checks.map((c) => c.id);
  if (new Set(ids).size !== ids.length)
    throw new TypeError("duplicate check id in GuardrailSpec");
  const ttl = spec.ttlSeconds ?? DEFAULT_TTL_SECONDS;
  return Object.freeze({
    runId: randomUUID(),
    specId: spec.id,
    specRevision: spec.revision,
    tool: spec.tool,
    category: spec.category,
    argsHash: argsHash(spec.tool, args),
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + ttl * 1000).toISOString(),
    requiresHumanApproval: requiresHuman(spec),
    checkIds: Object.freeze(ids),
  });
}

/**
 * 提交證據並裁決。fail-closed：
 * 缺項／多項／證據欄位不全／任一非 PASS／逾期／人類核准缺失或雜湊不符 → DENY。
 */
export function decide(
  run: GateRun,
  spec: GuardrailSpec,
  evidence: EvidenceItem[],
  humanApproval?: HumanApproval,
  now: Date = new Date(),
): GateDecision {
  const reasons: string[] = [];
  if (spec.id !== run.specId || spec.revision !== run.specRevision)
    reasons.push("spec revision changed since run creation; re-evaluate");
  if (now.getTime() > Date.parse(run.expiresAt))
    reasons.push("run expired before decision");
  if (!evidenceCheck.Check(evidence)) reasons.push("malformed evidence");

  const byId = new Map<string, EvidenceItem>();
  for (const item of Array.isArray(evidence) ? evidence : []) {
    if (byId.has(item.checkId)) reasons.push(`duplicate evidence: ${item.checkId}`);
    byId.set(item.checkId, item);
  }
  for (const check of spec.checks) {
    const item = byId.get(check.id);
    if (!item) {
      reasons.push(`missing evidence: ${check.id} (UNKNOWN)`);
      continue;
    }
    for (const field of check.evidenceFields) {
      const v = item.evidence?.[field];
      if (v === undefined || v === null || v === "")
        reasons.push(`evidence field empty: ${check.id}.${field}`);
    }
    if (item.verdict !== "PASS")
      reasons.push(`check ${check.id} verdict ${item.verdict}`);
  }
  for (const id of byId.keys())
    if (!run.checkIds.includes(id)) reasons.push(`unexpected evidence: ${id}`);

  if (run.requiresHumanApproval) {
    if (!humanApproval) {
      reasons.push(
        `category ${run.category} requires human final approval (gate does not replace it)`,
      );
    } else if (!approvalCheck.Check(humanApproval)) {
      reasons.push("malformed human approval");
    } else if (humanApproval.argsHash !== run.argsHash) {
      reasons.push("human approval bound to different args; re-approve exact params");
    }
  }

  return Object.freeze({
    runId: run.runId,
    decision: reasons.length === 0 ? "ALLOW" : "DENY",
    reasons: Object.freeze(reasons),
    tool: run.tool,
    argsHash: run.argsHash,
    specRevision: run.specRevision,
    decidedAt: now.toISOString(),
    expiresAt: run.expiresAt,
    evidence: Object.freeze([...byId.values()]),
    humanApproval,
  });
}

/**
 * 執行查核：執行工具在動作前呼叫。
 * 工具或任一參數改變 → 雜湊不符 → DENY，必須重新評估。
 */
export function verify(
  decision: GateDecision,
  tool: string,
  args: unknown,
  now: Date = new Date(),
): { allowed: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (decision.decision !== "ALLOW") reasons.push("decision is DENY");
  if (now.getTime() > Date.parse(decision.expiresAt))
    reasons.push("decision expired; re-evaluate");
  if (tool !== decision.tool) reasons.push("tool mismatch; re-evaluate");
  else if (argsHash(tool, args) !== decision.argsHash)
    reasons.push("args changed since ALLOW; re-evaluate exact params");
  return { allowed: reasons.length === 0, reasons };
}
