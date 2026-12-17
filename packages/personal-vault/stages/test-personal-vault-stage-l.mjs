// 階段 L 測試：啟動計畫/session 執行/啟動閘門/每週運轉/輪換清單；
// 現況不假造觸發；走通流程僅測試夾具模擬人類確認，非真實觸發、不開真 PR。
import assert from "node:assert/strict";
import { PersonalVaultAI } from "./personal-vault-ai.mjs";
import { PersonalVaultStageG } from "./personal-vault-stage-g.mjs";
import { PersonalVaultStageI } from "./personal-vault-stage-i.mjs";
import { PersonalVaultStageJ } from "./personal-vault-stage-j.mjs";
import { PersonalVaultStageK } from "./personal-vault-stage-k.mjs";
import { PersonalVaultStageL, validateStageLSnapshot, L_OPS }
  from "./personal-vault-stage-l.mjs";
import { runD1Intake, D1_SKIPPED } from "./personal-vault-d1-intake.mjs";
import { buildWeeklyReport } from "./personal-vault-health-schedule.mjs";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const throws = (fn, re, m) => { assert.throws(fn, re, m); n++; };
const human = { type: "human", id: "DingJun" };
const ai = { type: "ai", id: "muse" };
let clock = new Date("2026-12-17T03:38:00Z"); // 11:38 Taipei
const now = () => clock;
const { entries } = runD1Intake({ now });
const vault = new PersonalVaultAI({ entries: entries.map(({ id, ...e }) => e), now });
const g = new PersonalVaultStageG({ vaultAI: vault, now });
const stageI = new PersonalVaultStageI({ stageG: g, now });
const stageJ = new PersonalVaultStageJ({ stageI, now });
const stageK = new PersonalVaultStageK({ stageI, stageJ, now });
const l = new PersonalVaultStageL({ stageK, now });

// 現況（2026-12-17 真實狀態）：waiting-triggers、不可啟動、不運轉
const plan0 = l.activationPlan({ entries,
  envPresence: { SCALEDOWN_API_KEY: false, GEMINI_API_KEY: false } });
ok(plan0.phase === "waiting-triggers" && plan0.blockerCount === 6
  && plan0.canActivate === false && plan0.activated === false,
  "現況等觸發不可啟動");
ok(plan0.triggered === false && plan0.proposalCreated === false
  && plan0.secretsTouched === false && l.ledger().length === 0,
  "plan 不觸發不提案不寫帳本");
ok(L_OPS.length === 3 && L_OPS.every((o) => o.autoExecute === false),
  "常態運轉三項皆不自動執行");
throws(() => l.activateSteadyState(human), /未過門/, "未過門拒提前啟動");
throws(() => l.activateSteadyState(ai), /只准人類/, "AI 不得啟動常態");
throws(() => l.weeklyOpsRun(ai, { entries, skipped: D1_SKIPPED }),
  /未啟動/, "未啟動拒每週運轉");
throws(() => l.executeInSession(ai, "scaledown-key", "fire",
  { envVarName: "SCALEDOWN_API_KEY", createdAt: "2026-12-17" }),
  /人類|human/i, "AI 不得代觸發");
throws(() => l.executeInSession(human, ["a", "b"], "approve", {}),
  /不准批次/, "批次拒絕");
throws(() => l.executeMany(), /不准批次/, "executeMany 明文拒絕");
throws(() => l.healthFirstRun(ai, { entries: vault.list(ai), skipped: D1_SKIPPED }),
  /未到|順序/, "健康首次未到日拒預核對");
ok(vault.pendingProposals(ai).length === 0, "拒絕後仍無提案");

// 輪換清單唯讀可用（不需啟動）：D1 現況 30 天內到期 0、最小揭露
const rot0 = l.rotationPlan({ entries: vault.list(ai) });
ok(rot0.cycleDays === 90 && rot0.count === 0 && rot0.autoExecute === false,
  "輪換清單現況 0 筆不自動執行");

// 夾具走通（模擬人類確認，非真實觸發）：session 執行六項→同步→啟動
const run = (itemId, payload) => {
  const f = l.executeInSession(human, itemId, "fire", payload);
  ok(f.sessionId >= 1 && f.phase === "executing", `${itemId} session 執行中`);
  return l.executeInSession(human, itemId, "approve",
    { approvalHash: f.proposalHash });
};
const runKey = (itemId, envVarName) => {
  run(itemId, { envVarName, createdAt: "2026-12-20" });
  const v = l.executeInSession(ai, itemId, "verify-record",
    { result: "ok", method: "env-presence", checkedAt: "2026-12-20" });
  l.executeInSession(human, itemId, "verify-approve",
    { approvalHash: v.verify.proposalHash });
};
run("document-designation", { name: "範例報告書", sourceRef: "Drive",
  documentType: "報告書", project: "ESG GO", storageRef: "Drive/範例" });
run("certificate-designation", { name: "護照", sourceRef: "正本",
  certificateType: "護照", validUntil: "2030-01-01", originalLocationRef: "家中" });
runKey("scaledown-key", "SCALEDOWN_API_KEY");
runKey("gemini-key", "GEMINI_API_KEY");
run("itchio-repair", { resolution: "github-only" });
throws(() => l.activateSteadyState(human), /未過門/, "健康未核對前仍不可啟動");

clock = new Date("2026-12-21T00:05:00Z");
const d2 = buildWeeklyReport({ entries: vault.list(ai), skipped: D1_SKIPPED }, clock);
const health = l.healthFirstRun(ai, { entries: vault.list(ai), skipped: D1_SKIPPED,
  expected: { total: d2.total, due: d2.due.length,
    pending: d2.pending.length, repair: d2.repair.length } });
ok(health.phase === "ready-sync" && health.crossCheck.consistent === true,
  "健康首次交叉比對一致 ready-sync");
ok(l.activationPlan().canActivate === false, "同步未合併前不可啟動");

const req = stageK.requestSync(human);
stageK.approveSync(human, req.manifestHash);
stageK.recordSyncOpened(ai,
  { prNumber: 87, url: "https://github.com/DingJun1028/junaikey/pull/87" });
stageK.recordSyncMerged(human, { mergeCommit: "abc1234" });
ok(l.activationPlan().canActivate === true, "合併登記後可啟動");
const act = l.activateSteadyState(human);
ok(act.status === "active" && act.ops.length === 3 && act.nextWeeklyRun,
  "人類確認啟動常態");
const again = l.activateSteadyState(human);
ok(again.status === "already-active" && again.idempotent === true,
  "重複啟動冪等");
throws(() => l.executeInSession(human, "itchio-repair", "fire",
  { resolution: "github-only" }), /常態已啟動/, "啟動後 session 結束");

// 每週運轉：首次有發現提醒、同雜湊第二次安靜去重、異常只產草稿
const ops1 = l.weeklyOpsRun(ai, { entries: vault.list(ai), skipped: D1_SKIPPED });
ok(ops1.run === 1 && ops1.autoExecute === false
  && ops1.anomalyDrafts.every((d) => d.status === "draft-not-applied"),
  "每週運轉異常只產草稿不套用");
const ops2 = l.weeklyOpsRun(ai, { entries: vault.list(ai), skipped: D1_SKIPPED });
ok(ops2.run === 2 && (ops2.report.findingCount === 0
  ? ops2.notify === false : ops2.deduped === true && ops2.notify === false),
  "同雜湊安靜去重");
ok(ops2.nextWeeklyRun > ops2.at, "下次排程在未來");

// 帳本與快照：只記動作/項目/步驟/phase，無 payload/密鑰值
const ledger = l.ledger();
ok(ledger.length >= 15 && ledger.every((a) => !("payload" in a)), "帳本不含 payload");
ok(!JSON.stringify(ledger).includes("API_KEY="), "帳本無密鑰值");
ok(ledger.some((a) => a.action === "activate" && a.result === "active"),
  "帳本記啟動");
const snap = l.snapshot();
ok(validateStageLSnapshot(snap).ok && snap.secretsTouched === false, "快照驗證通過");
throws(() => validateStageLSnapshot({ stage: "L",
  status: { activated: true, phase: "waiting-triggers" }, ledger: [] }),
  /不一致/, "快照啟動/phase 不一致拒絕");
throws(() => validateStageLSnapshot({ stage: "L",
  status: { activated: false, phase: "waiting-triggers" },
  ledger: [{ secret: "x" }] }), /禁止欄位/, "快照禁止欄位拒絕");

console.log(`test-personal-vault-stage-l PASS (${n} assertions)`);
