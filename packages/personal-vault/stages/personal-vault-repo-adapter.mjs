// 個人聖櫃 D3：JunAiKey repo 介面對齊（2026-12-17）
// 對齊對象（已查證本機 repo 原始碼）：
// - packages/evidence-gate：GuardrailSpec{id,revision,tool,category,checks,ttlSeconds}
//   EvidenceItem{checkId,verdict:PASS|BLOCKED|UNKNOWN,evidence}
//   HumanApproval{approver,approvedAt,argsHash}；argsHash=sha256(tool+"\n"+canonicalJson(args))
//   HumanGateCategories: merge/send/delete/publish/pay/login/credential；TTL 預設 3600s
// - packages/go-gate：exact GO（人類來源、trim 全等、大小寫敏感）、單次消耗、
//   非人類來源不繼承、dry-run 永不 allow
// 本模組只做形狀轉換與契約守衛，不 import repo 程式碼、不開 PR、不觸碰密鑰值；
// 正式封裝進 repo 仍開 PR 逐項核准。

import { createHash } from "node:crypto";
import { classifyRisk, HIGH_RISK_ACTIONS } from "./personal-vault-junaikey.mjs";

export const ADAPTER_REVISION = "personal-vault-repo-adapter@1";
export const HUMAN_GATE_CATEGORIES = [
  "merge", "send", "delete", "publish", "pay", "login", "credential",
];
export const EVIDENCE_TTL_SECONDS = 3600;

const SECRET_KEY = /(password|passwd|secret|token|api[-_]?key|credential|private[-_]?key|otp)/i;
const SECRET_VALUE = /(sb_secret_|sbp_|ghp_|github_pat_|sk-[A-Za-z0-9]|-----BEGIN [A-Z ]*PRIVATE KEY-----|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.)/;

export function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object")
    return `{${Object.keys(value).sort()
      .map((k) => `${JSON.stringify(k)}:${canonicalJson(value[k])}`).join(",")}}`;
  return JSON.stringify(value);
}
// 與 evidence-gate argsHash 同公式，確保跨 repo 雜湊一致
export function repoArgsHash(tool, args) {
  return createHash("sha256").update(`${tool}\n${canonicalJson(args)}`).digest("hex");
}

function scanNoSecrets(value, path = "args") {
  if (Array.isArray(value)) return value.forEach((v, i) => scanNoSecrets(v, `${path}[${i}]`));
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      if (SECRET_KEY.test(k)) throw new Error(`禁止密鑰欄位：${path}.${k}（只綁參照與雜湊）`);
      scanNoSecrets(v, `${path}.${k}`);
    }
  } else if (typeof value === "string" && SECRET_VALUE.test(value)) {
    throw new Error(`疑似密鑰值：${path}（拒絕處理，fail-closed）`);
  }
}

export function vaultTool(entry) {
  if (!entry?.category) throw new Error("entry.category 必填");
  return `vault.use.${entry.category}`;
}
// 聖櫃 action → evidence-gate category；取用本身歸 credential（人類核准類）
export function gateCategory(action) {
  const a = String(action ?? "").toLowerCase();
  return HUMAN_GATE_CATEGORIES.includes(a) ? a : "credential";
}
export function vaultArgs({ entryId, action, params = {}, purpose }) {
  if (!entryId || !action || !purpose) throw new Error("entryId/action/purpose 必填");
  scanNoSecrets(params, "params");
  return { entryId, action, params, purpose };
}

export function toGuardrailSpec(entry, action) {
  return {
    id: `personal-vault-use-${entry.category}`,
    revision: ADAPTER_REVISION,
    tool: vaultTool(entry),
    category: gateCategory(action),
    ttlSeconds: EVIDENCE_TTL_SECONDS,
    checks: [
      { id: "entry-active", pass: "條目使用中", block: "條目封存/撤銷",
        unknown: "條目狀態未知", evidenceFields: ["entryId", "status"] },
      { id: "evidence-present", pass: "證據齊備", block: "證據矛盾",
        unknown: "缺證據", evidenceFields: ["summary", "sourceRef"] },
      { id: "reference-only", pass: "只回存放參照名", block: "要求密鑰值",
        unknown: "參照未明", evidenceFields: ["referenceKind"] },
    ],
  };
}

// 聖櫃 evidence{summary,sourceRef,verdict:allow|blocked|unknown} → EvidenceItem[]
export function toEvidenceItems(entry, evidence) {
  if (!evidence) return [];
  const verdict = evidence.verdict === "allow" ? "PASS"
    : evidence.verdict === "blocked" ? "BLOCKED" : "UNKNOWN";
  scanNoSecrets(evidence, "evidence");
  return [
    { checkId: "entry-active", verdict: entry?.status === "使用中" ? verdict : "BLOCKED",
      evidence: { entryId: entry?.id ?? "", status: entry?.status ?? "" } },
    { checkId: "evidence-present", verdict,
      evidence: { summary: evidence.summary ?? "", sourceRef: evidence.sourceRef ?? "" } },
    { checkId: "reference-only", verdict,
      evidence: { referenceKind: entry?.category === "api" ? "env" : "secure-vault" } },
  ];
}

export function toHumanApproval({ approver, approvedAt, tool, args }) {
  if (!approver || !approvedAt) throw new Error("approver/approvedAt 必填");
  return { approver, approvedAt, argsHash: repoArgsHash(tool, args) };
}

// go-gate 對齊：exact GO、人類來源、單次消耗、dry-run 永不 allow
export class VaultGoGate {
  #open = false; #consumed = 0; #denied = 0;
  observe(msg) {
    if (!msg || msg.source !== "human") return; // 不繼承、不關閉
    this.#open = typeof msg.text === "string" && msg.text.trim() === "GO";
  }
  get isOpen() { return this.#open; }
  get stats() { return { consumed: this.#consumed, denied: this.#denied }; }
  check({ dryRun = false } = {}) {
    if (dryRun) return { decision: "deny", dryRun: true,
      reason: this.#open ? "dry_run_preview_would_allow" : "dry_run_preview_needs_go" };
    if (!this.#open) { this.#denied++;
      return { decision: "deny", dryRun: false, reason: "gate_closed_needs_exactly_go" }; }
    this.#open = false; this.#consumed++;
    return { decision: "allow", dryRun: false, reason: "human_message_exactly_go_consumed" };
  }
}

// 一次組裝 repo 形狀的完整請求包（spec+args+argsHash+evidence+風險判定）
export function buildRepoRequest(entry, { action, params = {}, purpose, evidence } = {}) {
  const args = vaultArgs({ entryId: entry?.id, action, params, purpose });
  const spec = toGuardrailSpec(entry, action);
  const risk = classifyRisk(entry, action);
  return {
    spec, tool: spec.tool, args,
    argsHash: repoArgsHash(spec.tool, args),
    evidenceItems: toEvidenceItems(entry, evidence),
    requiresHumanApproval: HUMAN_GATE_CATEGORIES.includes(spec.category),
    requiresGo: risk.level === "high" || HIGH_RISK_ACTIONS.includes(String(action).toLowerCase()),
    risk,
  };
}
