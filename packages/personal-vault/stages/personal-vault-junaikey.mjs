// 個人聖櫃階段 C：JunAiKey 萬能元鑰對接（2026-12-17）
// C1 分工：聖櫃＝保管與分類（metadata only）；萬能元鑰＝授權與運用。
// C2 授權鏈：evidence-gate（證據先行、hash 綁 action+params、TTL、
//    BLOCKED/UNKNOWN/缺證據 fail-closed）＋人類逐項核准；高風險另須
//    exact「GO」（GO gate：單次、大小寫敏感、非核准替代品）。
// C3 健康檢查：metadata only，異常以標籤提案標記，不自動改寫。
// C4 Supabase 登記：輪換完成經人類確認後，僅以 A3 提案登記 metadata。
// 全程不讀、不收、不回傳任何密鑰值；取用授權只回存放參照名。

import { randomUUID } from "node:crypto";
import { hashOf } from "./personal-vault-ai.mjs";
import { derivedTags, reminders } from "./personal-vault-tags.mjs";

export const EVIDENCE_TTL_MS = 60 * 60 * 1000; // evidence-gate TTL 3600s
export const GRANT_TTL_MS = 5 * 60 * 1000; // 取用授權 5 分鐘、單次
export const HIGH_RISK_ACTIONS = [
  "merge", "send", "delete", "publish", "pay", "login",
  "credential", "rotate", "revoke", "upload",
];

// C1 分工定版表
export const DIVISION_OF_LABOR = Object.freeze({
  vault: {
    role: "保管與分類",
    owns: ["五類 metadata", "萬能標籤", "到期／輪換日", "存放參照名", "稽核紀錄"],
    never: ["保存密鑰值", "自行授權取用", "自行解鎖", "無核准寫入"],
  },
  junaikey: {
    role: "授權與運用",
    owns: ["evidence-gate 證據判定", "GO gate", "逐項核准綁定", "健康檢查", "取用授權發放"],
    never: ["讀取密鑰值", "以 GO 取代逐項核准", "AI 自核", "繞過解鎖閘門"],
  },
  human: {
    role: "最終核准",
    owns: ["解鎖", "寫入核准", "高風險取用核准＋GO", "輪換／撤銷執行與確認"],
    never: ["在對話傳送密鑰值"],
  },
});

const SECRET_KEY = /(password|passwd|secret|token|api[-_]?key|credential|private[-_]?key|otp)/i;
const SECRET_VALUE = /(sb_secret_|sbp_|ghp_|github_pat_|sk-[A-Za-z0-9]|-----BEGIN [A-Z ]*PRIVATE KEY-----|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.)/;
const clone = (v) => JSON.parse(JSON.stringify(v));

function assertActor(actor) {
  if (!actor || !["ai", "human"].includes(actor.type) || !actor.id)
    throw new Error("actor 須為 {type:'ai'|'human', id}");
}
function scanNoSecrets(value, path = "params") {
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

export function classifyRisk(entry, action) {
  const reasons = [];
  if (HIGH_RISK_ACTIONS.includes(String(action).toLowerCase())) reasons.push(`高風險動作:${action}`);
  if (entry?.accessLevel === "高風險") reasons.push("取用授權等級:高風險");
  if ((entry?.tags ?? []).includes("高風險")) reasons.push("標籤:高風險");
  if ((entry?.tags ?? []).includes("付款")) reasons.push("標籤:付款");
  if (entry?.category === "password") reasons.push("密碼類取用");
  return { level: reasons.length ? "high" : "normal", reasons };
}

export class PersonalVaultJunAiKey {
  #gate; #now; #requests = new Map(); #grants = new Map();
  #audit = []; #seq = 0;

  constructor(gate, { now = () => new Date() } = {}) {
    if (!gate) throw new Error("須提供 A4 解鎖閘門（PersonalVaultUnlockGate）");
    this.#gate = gate; this.#now = now;
  }

  #log(actor, action, detail = {}) {
    this.#audit.push({ seq: ++this.#seq, at: this.#now().toISOString(),
      actorType: actor.type, actorId: actor.id, action, ...detail });
  }

  division() { return clone(DIVISION_OF_LABOR); }

  // ---------- C2 evidence-gate＋授權請求 ----------
  requestUse(actor, { entryId, action, params = {}, purpose, evidence } = {}) {
    assertActor(actor);
    const deny = (reason) => {
      this.#log(actor, "use.request", { entryId, action, result: "denied", reason });
      throw new Error(`取用請求拒絕（fail-closed）：${reason}`);
    };
    if (!entryId || !action || !purpose) deny("entryId/action/purpose 必填");
    try { scanNoSecrets(params); } catch (e) { deny(e.message); }
    // evidence-gate：證據先行；缺失／BLOCKED／UNKNOWN／逾期一律拒絕
    if (!evidence || !evidence.summary || !evidence.sourceRef) deny("缺 evidence（證據先行）");
    if (evidence.verdict !== "allow") deny(`evidence verdict=${evidence.verdict ?? "missing"}，非 allow`);
    const issuedAt = Date.parse(evidence.issuedAt ?? "");
    if (!Number.isFinite(issuedAt)) deny("evidence 缺 issuedAt");
    if (this.#now().getTime() - issuedAt > EVIDENCE_TTL_MS) deny("evidence 已逾期（TTL 3600s）");
    try { scanNoSecrets(evidence, "evidence"); } catch (e) { deny(e.message); }

    const entry = this.#gate.get(actor, entryId); // 未解鎖在此 fail-closed
    if (!entry) deny("條目不存在");
    if (!["api", "password"].includes(entry.category)) deny("取用授權僅 API／密碼類");
    if (["已封存", "已撤銷"].includes(entry.status)) deny(`條目狀態 ${entry.status}，不可取用`);

    const risk = classifyRisk(entry, action);
    const hash = hashOf({ entryId, action, params, purpose });
    const req = {
      requestId: randomUUID(), entryId, action, purpose, hash, risk,
      evidenceHash: hashOf({ summary: evidence.summary, sourceRef: evidence.sourceRef, issuedAt: evidence.issuedAt }),
      requestedBy: { type: actor.type, id: actor.id },
      requestedAt: this.#now().toISOString(),
      expiresAt: new Date(issuedAt + EVIDENCE_TTL_MS).toISOString(),
      status: "pending-approval",
      requiresGo: risk.level === "high",
    };
    this.#requests.set(req.requestId, { ...req, params: clone(params) });
    this.#log(actor, "use.request", { requestId: req.requestId, entryId, action,
      risk: risk.level, hash, result: "pending-approval" });
    return clone(req); // 不含 params 值回顯以外的新資訊、不含密鑰
  }

  // 人類逐項核准；高風險另須 exact GO（單次消費，GO 非核准替代品）
  approveUse(approver, requestId, approvalHash, { go } = {}) {
    assertActor(approver);
    const req = this.#requests.get(requestId);
    const deny = (reason) => {
      this.#log(approver, "use.approve", { requestId, result: "denied", reason });
      throw new Error(`取用核准拒絕（fail-closed）：${reason}`);
    };
    if (!req) deny("請求不存在");
    if (approver.type !== "human") deny("核准者須為人類，AI 不得自核");
    if (req.status !== "pending-approval") deny(`請求已${req.status}，不可重用`);
    if (this.#now().getTime() > Date.parse(req.expiresAt)) { req.status = "expired"; deny("evidence 已逾期"); }
    if (approvalHash !== req.hash) deny("核准雜湊與請求不符（action/params 已變）");
    if (req.requiresGo && go !== "GO") deny("高風險須人類 exact「GO」（大小寫敏感）");
    // 核准當下複查解鎖與條目狀態
    const entry = this.#gate.get(approver, req.entryId);
    if (!entry || ["已封存", "已撤銷"].includes(entry.status)) deny("條目已不可取用");

    req.status = "approved";
    const grant = {
      grantId: randomUUID(), requestId, entryId: req.entryId, action: req.action,
      hash: req.hash, issuedAt: this.#now().toISOString(),
      expiresAt: new Date(this.#now().getTime() + GRANT_TTL_MS).toISOString(),
      status: "active",
    };
    this.#grants.set(grant.grantId, grant);
    this.#log(approver, "use.approve", { requestId, grantId: grant.grantId,
      risk: req.risk.level, goUsed: req.requiresGo, hash: req.hash, result: "approved" });
    return clone(grant);
  }

  rejectUse(approver, requestId) {
    assertActor(approver);
    const req = this.#requests.get(requestId);
    if (!req || req.status !== "pending-approval") throw new Error("請求不存在或已處理");
    req.status = "rejected";
    this.#log(approver, "use.reject", { requestId, result: "rejected" });
    return { requestId, status: req.status };
  }

  // 兌現授權：params 必須與核准時逐字一致（hash 綁定）；單次；只回參照名
  redeemUse(actor, grantId, { action, params = {} } = {}) {
    assertActor(actor);
    const grant = this.#grants.get(grantId);
    const deny = (reason) => {
      this.#log(actor, "use.redeem", { grantId, result: "denied", reason });
      throw new Error(`取用兌現拒絕（fail-closed）：${reason}`);
    };
    if (!grant) deny("授權不存在");
    if (grant.status !== "active") deny(`授權已${grant.status}，單次使用不可重用`);
    if (this.#now().getTime() > Date.parse(grant.expiresAt)) { grant.status = "expired"; deny("授權已逾期"); }
    try { scanNoSecrets(params); } catch (e) { deny(e.message); }
    const req = this.#requests.get(grant.requestId);
    if (hashOf({ entryId: grant.entryId, action, params, purpose: req.purpose }) !== grant.hash)
      deny("action/params 與核准內容不符，須重新請求核准");
    const entry = this.#gate.get(actor, grant.entryId);
    if (!entry) deny("條目不存在");
    grant.status = "redeemed";
    this.#log(actor, "use.redeem", { grantId, entryId: grant.entryId, action, result: "redeemed" });
    return {
      entryId: entry.id, category: entry.category, name: entry.name, action,
      // 只回存放參照名，實際取用走 Secure Vault／環境變數安全路徑
      reference: entry.envVarName ?? entry.vaultRef ?? entry.sourceRef,
      note: "授權已兌現；密鑰值不經聖櫃／元鑰傳遞",
    };
  }

  // ---------- C3 健康檢查（metadata only） ----------
  healthCheck(actor) {
    assertActor(actor);
    const entries = this.#gate.list(actor); // 未解鎖 fail-closed
    const now = this.#now();
    const findings = [];
    for (const e of entries) {
      if (e.status === "已封存") continue;
      const issues = [];
      for (const t of derivedTags(e, now)) issues.push(`動態標籤:${t}`);
      if (e.status === "已撤銷") issues.push("狀態:已撤銷仍在櫃");
      if (e.category === "password" && e.twoFactorStatus === "未啟用") issues.push("2FA未啟用");
      if (e.category === "api" && !e.envVarName) issues.push("缺環境變數參照名");
      if (e.category === "password" && !e.vaultRef) issues.push("缺 Secure Vault 參照名");
      const checked = e.lastCheckedAt ? Date.parse(e.lastCheckedAt) : NaN;
      if (!Number.isFinite(checked) || now.getTime() - checked > 90 * 86400000)
        issues.push("逾90天未確認");
      if (issues.length) findings.push({
        id: e.id, category: e.category, name: e.name, status: e.status, issues,
        suggestedTags: [...new Set([
          ...(issues.some((i) => i.includes("待輪換") || i.includes("已逾期")) ? ["待輪換"] : []),
          ...(issues.some((i) => i.includes("高風險") || i.includes("2FA")) ? ["高風險"] : []),
        ])],
      });
    }
    const due = reminders(entries, { now });
    const report = {
      checkedAt: now.toISOString(), total: entries.length,
      healthy: entries.length - findings.length, findings,
      reminderCount: due.length,
      inspectedFields: ["category", "status", "tags", "expiresAt", "lastCheckedAt",
        "twoFactorStatus", "envVarName", "vaultRef"], // 明示未讀任何密鑰值
    };
    this.#log(actor, "health.check", { total: report.total, findings: findings.length, result: "ok" });
    return report;
  }

  // 異常標籤只提案（A3 逐項核准），不自動改寫
  proposeHealthTags(actor, finding) {
    assertActor(actor);
    const entry = this.#gate.get(actor, finding?.id);
    if (!entry) throw new Error("條目不存在");
    const tags = [...new Set([...(entry.tags ?? []), ...(finding.suggestedTags ?? [])])];
    if (tags.length === (entry.tags ?? []).length) return null; // 無新標籤不提案
    return this.#gate.proposeUpdate(actor, finding.id, { tags });
  }

  // ---------- C4 Supabase 輪換登記（metadata only，提案制） ----------
  registerSupabaseRotation(actor, {
    existingEntryId, projectName, envVarName, rotatedAt,
    rotationDays = 90, rotationCompleted, environment = "正式",
  } = {}) {
    assertActor(actor);
    const deny = (reason) => {
      this.#log(actor, "supabase.register", { result: "denied", reason });
      throw new Error(`Supabase 登記拒絕（fail-closed）：${reason}`);
    };
    if (actor.type !== "human") deny("輪換完成確認須人類，AI 不得代確認");
    if (rotationCompleted !== true) deny("須人類確認輪換已完成才登記（不預先登記）");
    if (!projectName || !envVarName || !rotatedAt) deny("projectName/envVarName/rotatedAt 必填");
    if (!/^[A-Z][A-Z0-9_]*$/.test(envVarName)) deny("envVarName 須為環境變數名（大寫底線），不得為值");
    const rotated = new Date(`${rotatedAt}T00:00:00+08:00`);
    if (!Number.isFinite(rotated.getTime())) deny("rotatedAt 格式須 YYYY-MM-DD");
    const expiresAt = new Date(rotated.getTime() + rotationDays * 86400000)
      .toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" });
    const patch = {
      status: "使用中", expiresAt, lastCheckedAt: rotatedAt, envVarName,
      note: `Supabase 輪換登記 ${rotatedAt}（metadata only，值在環境變數）`,
    };
    // 人類確認完成後由元鑰提出登記提案，人類再逐項核准（避免同人自核）
    const proposer = { type: "ai", id: "junaikey" };
    let proposal;
    if (existingEntryId) {
      const entry = this.#gate.get(actor, existingEntryId);
      if (!entry || entry.category !== "api") deny("既有條目須為 API 類");
      proposal = this.#gate.proposeUpdate(proposer, existingEntryId, patch);
    } else {
      proposal = this.#gate.proposeCreate(proposer, "api", {
        name: `Supabase ${projectName}`, service: "Supabase",
        purpose: "資料庫／後端存取", environment, accessLevel: "高風險",
        sourceRef: `env:${envVarName}`, tags: ["junaikey", "高風險", "部署"],
        rotationDays, ...patch,
      });
    }
    this.#log(actor, "supabase.register", { proposalId: proposal.proposalId,
      expiresAt, result: "pending-approval" });
    return { proposal, expiresAt, note: "登記為提案，待人類逐項核准後入櫃" };
  }

  auditLog(actor) {
    assertActor(actor);
    if (actor.type === "ai") this.#gate.list(actor); // AI 未解鎖不可查稽核
    return clone(this.#audit);
  }
}
