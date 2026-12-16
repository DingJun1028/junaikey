/**
 * JunAiKey agent custody — agent-custody pattern, native implementation.
 *
 * 查證（2026-12-17）：svayatta/agent-custody（Apache-2.0）為 Claude Code 加 hook，
 * shell／檔案編輯／MCP 工具呼叫執行前先對 deny list 檢查，每次呼叫（allow 或 deny）
 * 簽成收據（receipt）進防竄改 log，審核者持公鑰即可離線驗證；預設 observe mode
 * 只記錄不阻擋，`audit-sessions --since 7d` 唯讀本機紀錄、不寫入，先看 deny list
 * 會攔下什麼。starter deny list 只比對指令文字、不是 sandbox，不看
 * Read/Grep/Glob/WebFetch/WebSearch/Task。
 *
 * 本模組原生實作同一邊界：
 * - deny list 規則（id／kind／pattern／reason），observe 只記 would-deny、enforce 才阻擋
 * - 每個決策簽成收據：canonical JSON → SHA-256 雜湊鏈（prevHash）+ Ed25519 簽名
 * - 收據只存參數雜湊與遮罩摘要，疑似密鑰欄位只留 commitment，不落明文
 * - auditSessions 唯讀回放歷史紀錄列出 would-deny，不寫入、不執行
 * - 收據不是核准：高風險動作仍須人類逐項核准，deny 不能被核准覆寫
 * 未 vendoring 上游碼、未安裝 @agent-custody/receipts、未實跑 hook/gateway。
 */
import { Type, type Static } from "@sinclair/typebox";
import {
  createHash, generateKeyPairSync, randomUUID, sign as cryptoSign,
  verify as cryptoVerify, type KeyObject,
} from "node:crypto";

export const CallKind = Type.Union([
  Type.Literal("shell"), Type.Literal("file-edit"), Type.Literal("mcp"),
]);
export type CallKind = Static<typeof CallKind>;

export const AgentCall = Type.Object({
  kind: CallKind,
  /** shell 指令文字／檔案路徑／MCP server.tool */
  target: Type.String({ minLength: 1 }),
  params: Type.Optional(Type.Record(Type.String(), Type.Unknown())),
});
export type AgentCall = Static<typeof AgentCall>;

export const DenyRule = Type.Object({
  id: Type.String({ minLength: 1 }),
  kinds: Type.Array(CallKind, { minItems: 1 }),
  /** 比對 target 的正規表示式來源 */
  pattern: Type.String({ minLength: 1 }),
  reason: Type.String({ minLength: 1 }),
});
export type DenyRule = Static<typeof DenyRule>;

export type CustodyMode = "observe" | "enforce";
export type Decision = "allow" | "deny" | "would-deny";

/** starter deny list：只比對指令文字的平直形式，不是 sandbox（與上游同限）。 */
export const STARTER_DENY_LIST: DenyRule[] = [
  { id: "force-push", kinds: ["shell"], pattern: "git\\s+push\\b[^|;&]*--force", reason: "force push 改寫遠端歷史" },
  { id: "rm-rf-root", kinds: ["shell"], pattern: "rm\\s+-[a-z]*r[a-z]*f[a-z]*\\s+(/|~)(\\s|$)", reason: "rm -rf 根目錄/家目錄" },
  { id: "terraform-destroy", kinds: ["shell"], pattern: "terraform\\s+destroy\\b", reason: "terraform destroy 刪除基礎設施" },
  { id: "drop-database", kinds: ["shell", "mcp"], pattern: "drop\\s+(database|table)\\b", reason: "drop database/table 不可逆" },
  { id: "secret-file-edit", kinds: ["file-edit"], pattern: "(^|/)(\\.env[^/]*|credentials[^/]*|id_rsa[^/]*|[^/]*\\.(pem|key))$", reason: "編輯密鑰/憑證檔" },
];

const SECRET_KEY = /(key|token|secret|password|auth|credential|private|bearer|session|cookie)/i;

function canonical(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(",")}}`;
}
const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

/** 參數摘要：疑似密鑰欄位只留雜湊 commitment，明文不進收據。 */
export function summarizeParams(params: Record<string, unknown> = {}): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(params)) {
    out[k] = SECRET_KEY.test(k) ? `commitment:${sha256(canonical(v))}` : sha256(canonical(v));
  }
  return out;
}

export interface Evaluation { decision: Decision; rule?: DenyRule; blocked: boolean }

export function evaluateCall(call: AgentCall, rules: DenyRule[], mode: CustodyMode): Evaluation {
  for (const rule of rules) {
    if (!rule.kinds.includes(call.kind)) continue;
    if (new RegExp(rule.pattern, "i").test(call.target)) {
      return mode === "enforce"
        ? { decision: "deny", rule, blocked: true }
        : { decision: "would-deny", rule, blocked: false };
    }
  }
  return { decision: "allow", blocked: false };
}

export interface Receipt {
  id: string; ts: string; kind: CallKind; target: string;
  paramsHash: string; decision: Decision; ruleId: string | null;
  reason: string | null; prevHash: string; hash: string; signature: string;
}

export interface CustodyKeys { publicKey: KeyObject; privateKey: KeyObject }
export const generateCustodyKeys = (): CustodyKeys =>
  generateKeyPairSync("ed25519");

const receiptBody = (r: Omit<Receipt, "hash" | "signature">) => canonical(r);

export class CustodyLog {
  private receipts: Receipt[] = [];
  private keys: CustodyKeys;
  private rules: DenyRule[];
  private mode: CustodyMode;
  constructor(keys: CustodyKeys, rules: DenyRule[] = STARTER_DENY_LIST, mode: CustodyMode = "observe") {
    this.keys = keys; this.rules = rules; this.mode = mode;
  }

  /** 執行前檢查並簽收據；enforce 命中 deny 時 blocked=true，呼叫端不得執行。 */
  check(call: AgentCall): { evaluation: Evaluation; receipt: Receipt } {
    const evaluation = evaluateCall(call, this.rules, this.mode);
    const prevHash = this.receipts.at(-1)?.hash ?? "genesis";
    const body = {
      id: randomUUID(), ts: new Date().toISOString(), kind: call.kind,
      target: call.target, paramsHash: sha256(canonical(summarizeParams(call.params))),
      decision: evaluation.decision, ruleId: evaluation.rule?.id ?? null,
      reason: evaluation.rule?.reason ?? null, prevHash,
    };
    const hash = sha256(receiptBody(body));
    const signature = cryptoSign(null, Buffer.from(hash), this.keys.privateKey).toString("base64");
    const receipt: Receipt = { ...body, hash, signature };
    this.receipts.push(receipt);
    return { evaluation, receipt };
  }

  list(): Receipt[] { return [...this.receipts]; }
}

/** 離線驗證單張收據：雜湊重算 + 公鑰驗簽，竄改任一欄位即失敗。 */
export function verifyReceipt(receipt: Receipt, publicKey: KeyObject): boolean {
  const { hash, signature, ...body } = receipt;
  if (sha256(receiptBody(body)) !== hash) return false;
  return cryptoVerify(null, Buffer.from(hash), publicKey, Buffer.from(signature, "base64"));
}

/** 驗證整條證據鏈：逐張驗簽 + prevHash 銜接，刪改/重排即失敗。 */
export function verifyChain(receipts: Receipt[], publicKey: KeyObject): boolean {
  let prev = "genesis";
  for (const r of receipts) {
    if (r.prevHash !== prev || !verifyReceipt(r, publicKey)) return false;
    prev = r.hash;
  }
  return true;
}

/** report：驗證全部收據並列出 deny／would-deny（拒絕也有收據）。 */
export function custodyReport(receipts: Receipt[], publicKey: KeyObject) {
  return {
    total: receipts.length,
    chainValid: verifyChain(receipts, publicKey),
    denied: receipts.filter((r) => r.decision === "deny"),
    wouldDeny: receipts.filter((r) => r.decision === "would-deny"),
  };
}

/**
 * audit-sessions 等價物：唯讀回放歷史呼叫紀錄，列出 deny list 會攔下的，
 * 不寫入、不執行、不簽收據。先看邊界再決定是否 enforce。
 */
export function auditSessions(calls: AgentCall[], rules: DenyRule[] = STARTER_DENY_LIST) {
  const wouldDeny = calls
    .map((call) => ({ call, evaluation: evaluateCall(call, rules, "enforce") }))
    .filter(({ evaluation }) => evaluation.decision === "deny")
    .map(({ call, evaluation }) => ({ call, ruleId: evaluation.rule!.id, reason: evaluation.rule!.reason }));
  return { scanned: calls.length, wouldDeny, writes: 0 as const };
}

const HIGH_RISK = /(merge|send|delete|pay|publish|login|credential)/i;
/** 收據不是核准：allow 收據不授權高風險動作，仍須人類逐項核准；deny 不可覆寫。 */
export function requiresHumanApproval(call: AgentCall, evaluation: Evaluation): boolean {
  if (evaluation.decision === "deny") return false; // 已阻擋，核准不能覆寫
  return HIGH_RISK.test(call.target);
}
