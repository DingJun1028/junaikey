// 階段 M 測試：確認清單/session 執行/啟動確認收據/每週運轉確認/收尾確認書；
// 現況不假造觸發；走通流程僅測試夾具模擬人類確認，非真實觸發、不開真 PR。
import assert from "node:assert/strict";
import { PersonalVaultAI } from "./personal-vault-ai.mjs";
import { PersonalVaultStageG } from "./personal-vault-stage-g.mjs";
import { PersonalVaultStageI } from "./personal-vault-stage-i.mjs";
import { PersonalVaultStageJ } from "./personal-vault-stage-j.mjs";
import { PersonalVaultStageK } from "./personal-vault-stage-k.mjs";
import { PersonalVaultStageL, L_OPS } from "./personal-vault-stage-l.mjs";
import { PersonalVaultStageM, validateStageMSnapshot }
  from "./personal-vault-stage-m.mjs";
import { runD1Intake, D1_SKIPPED } from "./personal-vault-d1-intake.mjs";
import { buildWeeklyReport } from "./personal-vault-health-schedule.mjs";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const throws = (fn, re, m) => { assert.throws(fn, re, m); n++; };
const human = { type: "human", id: "DingJun" };
const ai = { type: "ai", id: "muse" };
let clock = new Date("2026-12-17T03:39:00Z"); // 11:39 Taipei
const now = () => clock;
const { entries } = runD1Intake({ now });
const vault = new PersonalVaultAI({ entries: entries.map(({ id, ...e }) => e), now });
const g = new PersonalVaultStageG({ vaultAI: vault, now });
const stageI = new PersonalVaultStageI({ stageG: g, now });
const stageJ = new PersonalVaultStageJ({ stageI, now });
const stageK = new PersonalVaultStageK({ stageI, stageJ, now });
const stageL = new PersonalVaultStageL({ stageK, now });
const m = new PersonalVaultStageM({ stageL, now });
const allOps = L_OPS.map((o) => o.id);

// 現況（2026-12-17 真實狀態）：waiting-triggers、不可確認啟動
const plan0 = m.confirmationPlan({ entries,
  envPresence: { SCALEDOWN_API_KEY: false, GEMINI_API_KEY: false } });
ok(plan0.phase === "waiting-triggers" && plan0.blockerCount === 6
  && plan0.canConfirmActivation === false && plan0.confirmed === false,
  "現況等觸發不可確認啟動");
ok(plan0.triggered === false && plan0.proposalCreated === false
  && plan0.secretsTouched === false && m.ledger().length === 0,
  "plan 不觸發不提案不寫帳本");
ok(plan0.requiredAcknowledgements.length === 3, "運轉三項須逐項勾選");
throws(() => m.confirmActivation(human, { acknowledgedOps: allOps }),
  /未過門/, "未過門拒提前確認啟動");
throws(() => m.confirmActivation(ai, { acknowledgedOps: allOps }),
  /只准人類/, "AI 不得確認啟動");
throws(() => m.confirmActivation(human, { acknowledgedOps: allOps.slice(0, 2) }),
  /未逐項勾選/, "缺勾運轉項目拒啟動");
throws(() => m.weeklyOpsConfirm(ai, { entries, skipped: D1_SKIPPED }),
  /未確認啟動/, "未確認拒每週運轉");
throws(() => m.closeoutCertificate(), /不可提前產出/, "未確認拒收尾確認書");
throws(() => m.executeStep(ai, "scaledown-key", "fire",
  { envVarName: "SCALEDOWN_API_KEY", createdAt: "2026-12-17" }),
  /人類|human/i, "AI 不得代觸發");
throws(() => m.executeStep(human, ["a", "b"], "approve", {}),
  /不准批次/, "批次拒絕");
throws(() => m.executeMany(), /不准批次/, "executeMany 明文拒絕");
throws(() => m.healthFirstRun(ai, { entries: vault.list(ai), skipped: D1_SKIPPED }),
  /未到|順序/, "健康首次未到日拒預核對");
ok(vault.pendingProposals(ai).length === 0, "拒絕後仍無提案");

// 夾具走通（模擬人類確認，非真實觸發）：六項→健康→同步→確認啟動
const run = (itemId, payload) => {
  const f = m.executeStep(human, itemId, "fire", payload);
  ok(f.phase === "executing", `${itemId} 執行中`);
  return m.executeStep(human, itemId, "approve", { approvalHash: f.proposalHash });
};
const runKey = (itemId, envVarName) => {
  run(itemId, { envVarName, createdAt: "2026-12-20" });
  const v = m.executeStep(ai, itemId, "verify-record",
    { result: "ok", method: "env-presence", checkedAt: "2026-12-20" });
  m.executeStep(human, itemId, "verify-approve",
    { approvalHash: v.verify.proposalHash });
};
run("document-designation", { name: "範例報告書", sourceRef: "Drive",
  documentType: "報告書", project: "ESG GO", storageRef: "Drive/範例" });
run("certificate-designation", { name: "護照", sourceRef: "正本",
  certificateType: "護照", validUntil: "2030-01-01", originalLocationRef: "家中" });
runKey("scaledown-key", "SCALEDOWN_API_KEY");
runKey("gemini-key", "GEMINI_API_KEY");
run("itchio-repair", { resolution: "github-only" });
throws(() => m.confirmActivation(human, { acknowledgedOps: allOps }),
  /未過門/, "健康未核對前仍不可確認啟動");

clock = new Date("2026-12-21T00:05:00Z");
const d2 = buildWeeklyReport({ entries: vault.list(ai), skipped: D1_SKIPPED }, clock);
const health = m.healthFirstRun(ai, { entries: vault.list(ai), skipped: D1_SKIPPED,
  expected: { total: d2.total, due: d2.due.length,
    pending: d2.pending.length, repair: d2.repair.length } });
ok(health.phase === "ready-sync" && health.crossCheck.consistent === true,
  "健康首次交叉比對一致 ready-sync");
ok(m.confirmationPlan().canConfirmActivation === false, "同步未合併前不可確認");

const req = stageK.requestSync(human);
stageK.approveSync(human, req.manifestHash);
stageK.recordSyncOpened(ai,
  { prNumber: 87, url: "https://github.com/DingJun1028/junaikey/pull/87" });
stageK.recordSyncMerged(human, { mergeCommit: "abc1234" });
ok(m.confirmationPlan().canConfirmActivation === true, "合併登記後可確認啟動");
throws(() => m.confirmActivation(human, { acknowledgedOps: [] }),
  /未逐項勾選/, "過門後缺勾仍拒啟動");
const receipt = m.confirmActivation(human, { acknowledgedOps: allOps });
ok(receipt.status === "confirmed" && receipt.receiptHash
  && receipt.acknowledgedOps.length === 3, "人類逐項勾選確認啟動收據");
const again = m.confirmActivation(human, { acknowledgedOps: allOps });
ok(again.idempotent === true && again.receiptHash === receipt.receiptHash,
  "重複確認冪等回原收據");
throws(() => m.executeStep(human, "itchio-repair", "fire",
  { resolution: "github-only" }), /常態已啟動/, "確認啟動後 session 結束");

// 每週運轉確認：收據雜湊、同雜湊安靜去重、異常只產草稿
const ops1 = m.weeklyOpsConfirm(ai, { entries: vault.list(ai), skipped: D1_SKIPPED });
ok(ops1.receipt.run === 1 && ops1.receipt.receiptHash
  && ops1.anomalyDrafts.every((d) => d.status === "draft-not-applied"),
  "每週運轉確認收據、異常只產草稿");
const ops2 = m.weeklyOpsConfirm(ai, { entries: vault.list(ai), skipped: D1_SKIPPED });
ok(ops2.receipt.run === 2 && ops2.notify === false
  && ops2.receipt.receiptHash !== ops1.receipt.receiptHash,
  "同雜湊安靜、收據各自雜湊");

// 收尾確認書：啟動收據＋每週摘要＋確認書雜湊，無密鑰值
const cert = m.closeoutCertificate();
ok(cert.certificateHash && cert.weeklyRuns === 2
  && cert.activation.receiptHash === receipt.receiptHash
  && cert.secretsTouched === false, "收尾確認書產出");

// 帳本與快照：只記動作/項目/步驟/雜湊，無 payload/密鑰值
const ledger = m.ledger();
ok(ledger.length >= 15 && ledger.every((a) => !("payload" in a)), "帳本不含 payload");
ok(!JSON.stringify(ledger).includes("API_KEY="), "帳本無密鑰值");
ok(ledger.some((a) => a.action === "confirm-activation"
  && a.result === "confirmed"), "帳本記啟動確認");
const snap = m.snapshot();
ok(validateStageMSnapshot(snap).ok && snap.secretsTouched === false, "快照驗證通過");
throws(() => validateStageMSnapshot({ stage: "M",
  status: { confirmed: true, phase: "waiting-triggers" }, ledger: [] }),
  /不一致/, "快照確認/phase 不一致拒絕");
throws(() => validateStageMSnapshot({ stage: "M",
  status: { confirmed: false, phase: "waiting-triggers" },
  ledger: [{ secret: "x" }] }), /禁止欄位/, "快照禁止欄位拒絕");

console.log(`test-personal-vault-stage-m PASS (${n} assertions)`);
