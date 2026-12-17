// 階段 G 測試：觸發驅動逐項核准、冪等去重、live verify、健康首次核對
import assert from "node:assert/strict";
import { PersonalVaultAI } from "./personal-vault-ai.mjs";
import { PersonalVaultStageG } from "./personal-vault-stage-g.mjs";
import { runD1Intake, D1_SKIPPED } from "./personal-vault-d1-intake.mjs";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const human = { type: "human", id: "DingJun" };
const ai = { type: "ai", id: "muse" };
let clock = new Date("2026-12-17T03:30:00Z");
const now = () => clock;
const { entries } = runD1Intake({ now });
const vault = new PersonalVaultAI({ entries: entries.map(({ id, ...e }) => e), now });
const g = new PersonalVaultStageG({ vaultAI: vault, now });

// 初始全 waiting，不預提案
const ev0 = g.evaluate({ entries, now: clock });
ok(ev0.counts.waiting === 6, "六項 waiting");
ok(vault.pendingProposals(ai).length === 0, "觸發未發生無提案");
ok(ev0.secretsTouched === false, "未觸碰密鑰");

// AI 代觸發拒絕、未知項目拒絕、健康不走觸發
assert.throws(() => g.fireTrigger(ai, "gemini-key",
  { envVarName: "GEMINI_API_KEY", createdAt: "2026-12-17" })); n++;
assert.throws(() => g.fireTrigger(human, "nope", {})); n++;
assert.throws(() => g.fireTrigger(human, "weekly-health-first", {})); n++;
// 非法 payload 不產提案（env 名不符／密鑰欄位）
assert.throws(() => g.fireTrigger(human, "gemini-key",
  { envVarName: "OTHER", createdAt: "2026-12-17" })); n++;
assert.throws(() => g.fireTrigger(human, "gemini-key",
  { envVarName: "GEMINI_API_KEY", createdAt: "2026-12-17", apiKey: "x" })); n++;
ok(vault.pendingProposals(ai).length === 0, "非法觸發無提案");

// Gemini 觸發→提案→冪等去重→逐項核准入櫃
const t1 = g.fireTrigger(human, "gemini-key",
  { envVarName: "GEMINI_API_KEY", createdAt: "2026-12-17" });
ok(t1.state === "proposed" && t1.applied === false, "觸發只提案");
ok(vault.list(ai, { category: "api" }).length === 1, "核准前未入櫃（僅 Meta）");
const t1b = g.fireTrigger(human, "gemini-key",
  { envVarName: "GEMINI_API_KEY", createdAt: "2026-12-17" });
ok(t1b.deduped === true && t1b.proposalId === t1.proposalId, "同觸發冪等去重");
ok(vault.pendingProposals(ai).length === 1, "去重不重複提案");
assert.throws(() => g.approveTrigger(ai, "gemini-key", t1.proposalHash)); n++;
assert.throws(() => g.approveTrigger(human, "gemini-key", "wrong-hash")); n++;
const a1 = g.approveTrigger(human, "gemini-key", t1.proposalHash);
ok(a1.state === "applied" && a1.entry.name === "Gemini API", "核准入櫃");
ok(a1.entry.expiresAt === "2027-03-17", "90 天輪換日");
assert.throws(() => g.fireTrigger(human, "gemini-key",
  { envVarName: "GEMINI_API_KEY", createdAt: "2026-12-18" })); n++; // 已入櫃不重觸發
assert.throws(() => g.approveTrigger(human, "gemini-key", t1.proposalHash)); n++; // 單次

// live verify：ok 提案→核准→verified；密鑰欄位/方法非法拒絕
assert.throws(() => g.recordLiveVerify(ai, "scaledown-key",
  { result: "ok", method: "env-presence", checkedAt: "2026-12-17" })); n++; // 未入櫃
assert.throws(() => g.recordLiveVerify(ai, "gemini-key",
  { result: "ok", method: "env-presence", checkedAt: "2026-12-17", token: "x" })); n++;
assert.throws(() => g.recordLiveVerify(ai, "gemini-key",
  { result: "ok", method: "guess", checkedAt: "2026-12-17" })); n++;
const v1 = g.recordLiveVerify(ai, "gemini-key",
  { result: "ok", method: "provider-ping", checkedAt: "2026-12-17" });
ok(v1.applied === false, "verify 只提案不自動套用");
const v1a = g.approveVerify(human, "gemini-key", v1.verify.proposalHash);
ok(v1a.state === "verified" && v1a.entry.tags.includes("已驗證"), "verify 核准後 verified");
ok(v1a.entry.lastCheckedAt === "2026-12-17", "lastCheckedAt 更新");
ok(!JSON.stringify(v1a.entry).includes("sk-"), "條目無密鑰值");

// ScaleDown：觸發→駁回→重新觸發→核准→verify failed→待修復
const s1 = g.fireTrigger(human, "scaledown-key",
  { envVarName: "SCALEDOWN_API_KEY", createdAt: "2026-12-20" });
ok(g.rejectTrigger(human, "scaledown-key").state === "rejected", "駁回");
const s2 = g.fireTrigger(human, "scaledown-key",
  { envVarName: "SCALEDOWN_API_KEY", createdAt: "2026-12-20" });
ok(s2.proposalId !== s1.proposalId, "駁回後可重新觸發新提案");
g.approveTrigger(human, "scaledown-key", s2.proposalHash);
const v2 = g.recordLiveVerify(ai, "scaledown-key",
  { result: "failed", method: "env-presence", checkedAt: "2026-12-20" });
const v2a = g.approveVerify(human, "scaledown-key", v2.verify.proposalHash);
ok(v2a.state === "verify-failed" && v2a.entry.tags.includes("待修復"), "verify 失敗標待修復");

// 文件指定觸發入櫃；證件缺必填拒絕
assert.throws(() => g.fireTrigger(human, "certificate-designation", { name: "護照" })); n++;
const d1 = g.fireTrigger(human, "document-designation",
  { name: "範例報告書", sourceRef: "Drive", documentType: "報告書",
    project: "ESG GO", storageRef: "Drive/範例" });
ok(g.approveTrigger(human, "document-designation", d1.proposalHash).entry.category === "document",
  "文件觸發入櫃");

// itch 處置觸發→提案更新標籤→核准後待修復移除
const i1 = g.fireTrigger(human, "itchio-repair", { resolution: "github-only" });
const before = vault.list(ai, { category: "password", query: "itch.io" })[0];
ok(before.tags.includes("待修復"), "核准前待修復仍在");
const i1a = g.approveTrigger(human, "itchio-repair", i1.proposalHash);
ok(!i1a.entry.tags.includes("待修復") && i1a.entry.loginMethod === "GitHub", "itch 標籤更新");

// 提案逾期：觸發後逾 1 小時核准拒絕且 state=expired，可重新觸發
const c1 = g.fireTrigger(human, "certificate-designation",
  { name: "護照", sourceRef: "正本", certificateType: "護照",
    validUntil: "2030-01-01", originalLocationRef: "家中" });
clock = new Date(clock.getTime() + 61 * 60 * 1000);
assert.throws(() => g.approveTrigger(human, "certificate-designation", c1.proposalHash), /逾期/); n++;
ok(g.stateOf("certificate-designation").state === "expired", "逾期狀態");
const c2 = g.fireTrigger(human, "certificate-designation",
  { name: "護照", sourceRef: "正本", certificateType: "護照",
    validUntil: "2030-01-01", originalLocationRef: "家中" });
ok(c2.proposalId !== c1.proposalId, "逾期後重新觸發");
g.approveTrigger(human, "certificate-designation", c2.proposalHash);
ok(vault.list(ai, { category: "certificate" }).length === 1, "證件入櫃");
ok(!JSON.stringify(vault.list(ai, { category: "certificate" })).includes("A123"), "無證件號碼");

// 健康首次：12-21 前拒絕預核對；到日核對、預期比對、雜湊去重
assert.throws(() => g.reconcileWeeklyHealth(ai, { entries, skipped: D1_SKIPPED },
  new Date("2026-12-20T00:00:00Z")), /未到/); n++;
const all = vault.list(ai);
const h1 = g.reconcileWeeklyHealth(ai,
  { entries: all, skipped: D1_SKIPPED,
    expected: { total: all.length, pending: 2, repair: 2 } },
  new Date("2026-12-21T00:05:00Z"));
ok(h1.state === "applied" && h1.actual.pending === 2, "健康首次核對");
ok(h1.actual.repair === 1 && h1.diffs.length === 1 && h1.diffs[0].field === "repair",
  "預期差異抓出（預期待修復 2、實際 1：itch 已修復）");
ok(!JSON.stringify(h1.report).includes("sourceRef"), "報告最小揭露");
const h2 = g.reconcileWeeklyHealth(ai,
  { entries: all, skipped: D1_SKIPPED, previousHash: h1.report.hash },
  new Date("2026-12-21T01:00:00Z"));
ok(h2.notify === false && h2.deduped === true, "同雜湊安靜去重");

// G 全貌與稽核
const ev = g.evaluate({ entries: all, now: new Date("2026-12-21T01:00:00Z") });
ok(ev.counts.verified === 1 && ev.counts["verify-failed"] === 1, "G 狀態彙總");
const audit = g.auditLog(human);
ok(audit.length > 10 && audit.every((a) => !("payload" in a)), "稽核不含 payload 值");
ok(!JSON.stringify(audit).includes("GEMINI_API_KEY="), "稽核無密鑰值");

console.log(`test-personal-vault-stage-g PASS (${n} assertions)`);
