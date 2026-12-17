// 階段 J 測試：收尾判定/未過門拒同步/開 PR 授權鏈/常態轉換；
// 現況不假造觸發；過門流程僅測試夾具模擬人類確認，非真實觸發、不開真 PR。
import assert from "node:assert/strict";
import { PersonalVaultAI } from "./personal-vault-ai.mjs";
import { PersonalVaultStageG } from "./personal-vault-stage-g.mjs";
import { PersonalVaultStageI } from "./personal-vault-stage-i.mjs";
import { PersonalVaultStageJ, validateStageJSnapshot } from "./personal-vault-stage-j.mjs";
import { runD1Intake, D1_SKIPPED } from "./personal-vault-d1-intake.mjs";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const throws = (fn, re, m) => { assert.throws(fn, re, m); n++; };
const human = { type: "human", id: "DingJun" };
const ai = { type: "ai", id: "muse" };
let clock = new Date("2026-12-17T03:36:00Z"); // 11:36 Taipei
const now = () => clock;
const { entries } = runD1Intake({ now });
const vault = new PersonalVaultAI({ entries: entries.map(({ id, ...e }) => e), now });
const g = new PersonalVaultStageG({ vaultAI: vault, now });
const stageI = new PersonalVaultStageI({ stageG: g, now });
const stageJ = new PersonalVaultStageJ({ stageI, now });

// 現況（2026-12-17 真實狀態）：六項未完成、未過門、不產 manifest、不開 PR
const plan0 = stageJ.closeoutPlan({ entries,
  envPresence: { SCALEDOWN_API_KEY: false, GEMINI_API_KEY: false } });
ok(plan0.doneCount === 0 && plan0.blockerCount === 6, "六項全 blocker");
ok(!plan0.repoSyncPrAllowed && plan0.syncStatus === "blocked-not-passed-gate",
  "未過門同步擋下");
ok(plan0.prOpened === false && plan0.prMerged === false, "未開 PR 未合併");
ok(plan0.triggered === false && plan0.proposalCreated === false
  && plan0.secretsTouched === false, "plan 不觸發不提案不碰密鑰");
ok(plan0.items.every((i) => i.humanAction && !i.done), "每項有人類動作待辦");
ok(plan0.steadyState.status === "pending-closeout", "常態未提前啟動");
ok(stageJ.auditLog().length === 0, "plan 不寫稽核");
throws(() => stageJ.buildSyncManifest(human), /未過 completionGate.*不開 PR/,
  "未過門拒產 manifest");
throws(() => stageJ.requestSyncPr(human), /未過 completionGate/, "未過門拒開 PR 提案");
throws(() => stageJ.requestSyncPr(ai), /只准人類/, "AI 不得提案開 PR");
throws(() => stageJ.approveSyncPrOpen(human, "x"), /無待核准/, "無提案不可核准");
throws(() => stageJ.recordSyncPrOpened(ai,
  { prNumber: 87, url: "https://github.com/DingJun1028/junaikey/pull/87" }),
  /未授權/, "未授權不可登記開 PR");
throws(() => stageJ.recordSyncMerged(human, {}), /未開/, "未開 PR 不可登記合併");
ok(vault.pendingProposals(ai).length === 0, "拒絕後仍無提案");
ok(stageJ.status().syncStatus === "none", "同步狀態仍 none");

// 夾具走通六項（模擬人類確認，非真實觸發）→ 過門
const run = (itemId, payload) => {
  const f = stageI.executeStep(human, itemId, "fire", payload);
  return stageI.executeStep(human, itemId, "approve", { approvalHash: f.proposalHash });
};
const runKey = (itemId, envVarName) => {
  run(itemId, { envVarName, createdAt: "2026-12-20" });
  const v = stageI.executeStep(ai, itemId, "verify-record",
    { result: "ok", method: "env-presence", checkedAt: "2026-12-20" });
  stageI.executeStep(human, itemId, "verify-approve",
    { approvalHash: v.verify.proposalHash });
};
run("document-designation", { name: "範例報告書", sourceRef: "Drive",
  documentType: "報告書", project: "ESG GO", storageRef: "Drive/範例" });
run("certificate-designation", { name: "護照", sourceRef: "正本",
  certificateType: "護照", validUntil: "2030-01-01", originalLocationRef: "家中" });
runKey("scaledown-key", "SCALEDOWN_API_KEY");
runKey("gemini-key", "GEMINI_API_KEY");
run("itchio-repair", { resolution: "github-only" });
ok(!stageJ.closeoutPlan().repoSyncPrAllowed, "健康未核對前仍未過門");
clock = new Date("2026-12-21T00:05:00Z");
stageI.executeStep(ai, "weekly-health-first", "health-reconcile",
  { entries: vault.list(ai), skipped: D1_SKIPPED });
const plan1 = stageJ.closeoutPlan();
ok(plan1.doneCount === 6 && plan1.blockerCount === 0 && plan1.repoSyncPrAllowed,
  "六項完成過門");
ok(plan1.syncStatus === "ready-to-prepare-manifest" && !plan1.prOpened,
  "過門僅可備 manifest，未開 PR");

// manifest：prepared-not-opened、hash 綁定、不含密鑰值
const { manifest, manifestHash } = stageJ.buildSyncManifest(ai);
ok(manifest.status === "prepared-not-opened" && manifest.secretsTouched === false,
  "manifest 未開 PR 不碰密鑰");
ok(manifest.items.length === 6 && manifest.sources.length === 5
  && manifest.prDraft.title.includes("personal-vault"), "manifest 內容齊");
ok(!JSON.stringify(manifest).includes("API_KEY="), "manifest 無密鑰值");

// 開 PR 授權鏈：人類提案→hash 核准單次→登記開 PR→人類登記合併→常態
const req = stageJ.requestSyncPr(human);
ok(req.status === "proposed" && req.prOpened === false
  && req.manifestHash === manifestHash, "提案 hash 一致未開 PR");
throws(() => stageJ.requestSyncPr(human), /已在進行/, "不重複提案");
throws(() => stageJ.approveSyncPrOpen(ai, req.manifestHash), /只准人類/,
  "AI 不得核准開 PR");
throws(() => stageJ.approveSyncPrOpen(human, "wrong"), /不符/, "hash 不符拒絕");
const auth = stageJ.approveSyncPrOpen(human, req.manifestHash);
ok(auth.status === "authorized-to-open" && auth.prOpened === false,
  "授權不等於已開 PR");
throws(() => stageJ.approveSyncPrOpen(human, req.manifestHash), /無待核准/,
  "授權單次不可重用");
throws(() => stageJ.recordSyncPrOpened(ai,
  { prNumber: 87, url: "https://github.com/DingJun1028/junaikey/pull/88" }),
  /不一致/, "PR 號與 URL 不一致拒絕");
throws(() => stageJ.recordSyncPrOpened(ai,
  { prNumber: 87, url: "https://github.com/DingJun1028/junaikey/pull/87", token: "x" }),
  /禁止欄位/, "登記禁止欄位拒絕");
const opened = stageJ.recordSyncPrOpened(ai,
  { prNumber: 87, url: "https://github.com/DingJun1028/junaikey/pull/87" });
ok(opened.status === "opened" && opened.merged === false, "登記已開未合併");
ok(stageJ.steadyStatePlan().status === "pending-closeout", "合併前常態未啟動");
throws(() => stageJ.recordSyncMerged(ai, { mergeCommit: "abc1234" }), /只准人類/,
  "AI 不得登記合併");
const merged = stageJ.recordSyncMerged(human, { mergeCommit: "abc1234" });
ok(merged.status === "merged" && merged.steadyState.status === "active",
  "合併後轉常態");
ok(merged.steadyState.rotationReminder.cycleDays === 90
  && merged.steadyState.weeklyHealth.schedule.includes("每週一"),
  "常態每週健康＋90 天輪換");

// 稽核與快照：只記動作/雜湊/PR 號，無 payload/密鑰值
const audit = stageJ.auditLog();
ok(audit.length >= 8 && audit.every((a) => !("payload" in a)), "稽核不含 payload");
ok(audit.some((a) => a.action === "sync.manifest-denied"), "稽核記未過門拒絕");
ok(!JSON.stringify(audit).includes("API_KEY="), "稽核無密鑰值");
const snap = stageJ.snapshot();
ok(validateStageJSnapshot(snap).ok && snap.secretsTouched === false, "快照驗證通過");
throws(() => validateStageJSnapshot({ stage: "J",
  status: { syncStatus: "merged" }, audit: [{ secret: "x" }] }),
  /禁止欄位/, "快照禁止欄位拒絕");
throws(() => validateStageJSnapshot({ stage: "J",
  status: { syncStatus: "hacked" }, audit: [] }), /syncStatus 非法/,
  "快照非法狀態拒絕");

console.log(`test-personal-vault-stage-j PASS (${n} assertions)`);
