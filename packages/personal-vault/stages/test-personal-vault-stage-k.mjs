// 階段 K 測試：收尾 phase 機/單步執行/健康交叉比對/同步驅動/常態啟動；
// 現況不假造觸發；走通流程僅測試夾具模擬人類確認，非真實觸發、不開真 PR。
import assert from "node:assert/strict";
import { PersonalVaultAI } from "./personal-vault-ai.mjs";
import { PersonalVaultStageG } from "./personal-vault-stage-g.mjs";
import { PersonalVaultStageI } from "./personal-vault-stage-i.mjs";
import { PersonalVaultStageJ } from "./personal-vault-stage-j.mjs";
import { PersonalVaultStageK, validateStageKSnapshot } from "./personal-vault-stage-k.mjs";
import { runD1Intake, D1_SKIPPED } from "./personal-vault-d1-intake.mjs";
import { buildWeeklyReport } from "./personal-vault-health-schedule.mjs";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const throws = (fn, re, m) => { assert.throws(fn, re, m); n++; };
const human = { type: "human", id: "DingJun" };
const ai = { type: "ai", id: "muse" };
let clock = new Date("2026-12-17T03:37:00Z"); // 11:37 Taipei
const now = () => clock;
const { entries } = runD1Intake({ now });
const vault = new PersonalVaultAI({ entries: entries.map(({ id, ...e }) => e), now });
const g = new PersonalVaultStageG({ vaultAI: vault, now });
const stageI = new PersonalVaultStageI({ stageG: g, now });
const stageJ = new PersonalVaultStageJ({ stageI, now });
const k = new PersonalVaultStageK({ stageI, stageJ, now });

// 現況（2026-12-17 真實狀態）：waiting-triggers、六項 blocker、不執行不開 PR
const plan0 = k.runPlan({ entries,
  envPresence: { SCALEDOWN_API_KEY: false, GEMINI_API_KEY: false } });
ok(plan0.phase === "waiting-triggers" && plan0.doneCount === 0
  && plan0.blockerCount === 6, "現況等觸發六項 blocker");
ok(plan0.executableNow.length === 0 && plan0.triggered === false
  && plan0.proposalCreated === false && plan0.secretsTouched === false,
  "plan 不觸發不提案不碰密鑰");
ok(plan0.steadyState.status === "pending-closeout", "常態未提前啟動");
ok(k.ledger().length === 0, "plan 不寫帳本");
throws(() => k.execute(ai, "scaledown-key", "fire",
  { envVarName: "SCALEDOWN_API_KEY", createdAt: "2026-12-17" }),
  /人類|human/i, "AI 不得代觸發");
throws(() => k.execute(human, ["a", "b"], "approve", {}), /不准批次/, "批次拒絕");
throws(() => k.executeMany(), /不准批次/, "executeMany 明文拒絕");
throws(() => k.execute(human, "scaledown-key", "approve", { approvalHash: "x" }),
  /順序錯誤/, "未提案不可核准");
throws(() => k.healthFirstRun(ai, { entries: vault.list(ai), skipped: D1_SKIPPED }),
  /未到|順序/, "健康首次未到日拒預核對");
throws(() => k.healthFirstRun(ai, { expected: { total: 1, due: 0, pending: 0, repair: 0, token: "x" } }),
  /禁止欄位/, "expected 禁止欄位拒絕");
throws(() => k.requestSync(human), /未過 completionGate/, "未過門拒同步提案");
ok(vault.pendingProposals(ai).length === 0, "拒絕後仍無提案");

// 夾具走通（模擬人類確認，非真實觸發）：phase executing → ready-sync
const run = (itemId, payload) => {
  const f = k.execute(human, itemId, "fire", payload);
  ok(f.phase === "executing", `${itemId} 提案後 executing`);
  return k.execute(human, itemId, "approve", { approvalHash: f.proposalHash });
};
const runKey = (itemId, envVarName) => {
  run(itemId, { envVarName, createdAt: "2026-12-20" });
  const v = k.execute(ai, itemId, "verify-record",
    { result: "ok", method: "env-presence", checkedAt: "2026-12-20" });
  k.execute(human, itemId, "verify-approve", { approvalHash: v.verify.proposalHash });
};
run("document-designation", { name: "範例報告書", sourceRef: "Drive",
  documentType: "報告書", project: "ESG GO", storageRef: "Drive/範例" });
run("certificate-designation", { name: "護照", sourceRef: "正本",
  certificateType: "護照", validUntil: "2030-01-01", originalLocationRef: "家中" });
runKey("scaledown-key", "SCALEDOWN_API_KEY");
runKey("gemini-key", "GEMINI_API_KEY");
run("itchio-repair", { resolution: "github-only" });
ok(k.phase() === "executing" && !k.status().gate.repoSyncPrAllowed,
  "健康未核對前仍 executing 未過門");

// 健康首次 12-21：D2 彙總預期 vs 實際交叉比對一致 → ready-sync
clock = new Date("2026-12-21T00:05:00Z");
const d2 = buildWeeklyReport({ entries: vault.list(ai), skipped: D1_SKIPPED }, clock);
const expected = { total: d2.total, due: d2.due.length,
  pending: d2.pending.length, repair: d2.repair.length };
const health = k.healthFirstRun(ai,
  { entries: vault.list(ai), skipped: D1_SKIPPED, expected });
ok(health.crossCheck.consistent === true && health.crossCheck.diffs.length === 0,
  "健康交叉比對一致");
ok(health.phase === "ready-sync" && health.repoSyncPrAllowed, "六項完成 ready-sync");
ok(k.runPlan().doneCount === 6 && k.runPlan().blockerCount === 0, "六項全完成");

// 同步驅動：人類提案→核准→登記開 PR→登記合併→steady-state
const req = k.requestSync(human);
ok(req.status === "proposed" && req.phase === "sync-in-progress" && !req.prOpened,
  "同步提案未開 PR");
throws(() => k.approveSync(ai, req.manifestHash), /只准人類/, "AI 不得核准同步");
const auth = k.approveSync(human, req.manifestHash);
ok(auth.status === "authorized-to-open" && auth.prOpened === false, "授權≠已開");
const opened = k.recordSyncOpened(ai,
  { prNumber: 87, url: "https://github.com/DingJun1028/junaikey/pull/87" });
ok(opened.status === "opened" && opened.merged === false
  && k.phase() === "sync-in-progress", "登記已開未合併");
const merged = k.recordSyncMerged(human, { mergeCommit: "abc1234" });
ok(merged.status === "merged" && merged.phase === "steady-state"
  && merged.steadyStateActive, "合併後轉常態");
ok(k.runPlan().steadyState.status === "active"
  && k.runPlan().steadyState.rotationReminder.cycleDays === 90,
  "常態每週健康＋90 天輪換");
throws(() => k.execute(human, "itchio-repair", "fire", { resolution: "github-only" }),
  /常態/, "常態後收尾執行結束");

// 帳本與快照：只記動作/項目/步驟/phase，無 payload/密鑰值
const ledger = k.ledger();
ok(ledger.length >= 15 && ledger.every((a) => !("payload" in a)), "帳本不含 payload");
ok(!JSON.stringify(ledger).includes("API_KEY="), "帳本無密鑰值");
ok(ledger.some((a) => a.action === "health-cross-check"
  && a.result === "consistent"), "帳本記健康交叉比對");
const snap = k.snapshot();
ok(validateStageKSnapshot(snap).ok && snap.secretsTouched === false, "快照驗證通過");
throws(() => validateStageKSnapshot({ stage: "K",
  status: { phase: "steady-state" }, ledger: [{ secret: "x" }] }),
  /禁止欄位/, "快照禁止欄位拒絕");
throws(() => validateStageKSnapshot({ stage: "K",
  status: { phase: "hacked" }, ledger: [] }), /phase 非法/, "快照非法 phase 拒絕");

console.log(`test-personal-vault-stage-k PASS (${n} assertions)`);
