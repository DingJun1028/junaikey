// 階段 I 測試：執行編排（順序強制/逐項/帳本/完成門）；
// 現況 plan 不假造觸發；流程走通僅用測試夾具模擬人類確認，非真實觸發。
import assert from "node:assert/strict";
import { PersonalVaultAI } from "./personal-vault-ai.mjs";
import { PersonalVaultStageG } from "./personal-vault-stage-g.mjs";
import { PersonalVaultStageI, validateStageISnapshot } from "./personal-vault-stage-i.mjs";
import { runD1Intake, D1_SKIPPED } from "./personal-vault-d1-intake.mjs";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const throws = (fn, re, m) => { assert.throws(fn, re, m); n++; };
const human = { type: "human", id: "DingJun" };
const ai = { type: "ai", id: "muse" };
let clock = new Date("2026-12-17T03:35:00Z"); // 11:35 Taipei
const now = () => clock;
const { entries } = runD1Intake({ now });
const vault = new PersonalVaultAI({ entries: entries.map(({ id, ...e }) => e), now });
const g = new PersonalVaultStageG({ vaultAI: vault, now });
const stageI = new PersonalVaultStageI({ stageG: g, now });

// 現況 plan（2026-12-17 真實狀態）：全 waiting、健康排程中、不提案不觸發
const plan0 = stageI.plan({ entries,
  envPresence: { SCALEDOWN_API_KEY: false, GEMINI_API_KEY: false } });
ok(plan0.triggered === false && plan0.proposalCreated === false
  && plan0.secretsTouched === false, "plan 不觸發不提案不碰密鑰");
ok(plan0.waitingCount === 6, "六項全等待觸發/排程");
ok(plan0.items.every((i) => !i.executableNow), "現況無可立即執行步驟");
ok(plan0.items.find((i) => i.itemId === "weekly-health-first").nextStep === "waiting-schedule",
  "健康等待排程");
ok(plan0.items.find((i) => i.itemId === "gemini-key").nextStep === "fire"
  && plan0.items.find((i) => i.itemId === "gemini-key").needs.includes("人類確認"),
  "key 下一步待人類確認觸發");
ok(!plan0.gate.repoSyncPrAllowed && plan0.gate.blockers.length === 6, "完成門擋同步 PR");
ok(vault.pendingProposals(ai).length === 0, "plan 後仍無提案");
ok(stageI.ledger().length === 0, "plan 不寫帳本");

// 順序強制：未提案核准、未入櫃 verify、健康未到日、批次、未知步驟全拒
throws(() => stageI.executeStep(human, "gemini-key", "approve", { approvalHash: "x" }),
  /順序錯誤/, "未提案不可核准");
throws(() => stageI.executeStep(ai, "gemini-key", "verify-record",
  { result: "ok", method: "env-presence", checkedAt: "2026-12-17" }), /順序錯誤/, "未入櫃不可 verify");
throws(() => stageI.executeStep(ai, "weekly-health-first", "health-reconcile",
  { entries, skipped: D1_SKIPPED }), /順序錯誤/, "健康未到日不可核對");
throws(() => stageI.executeStep(human, ["gemini-key", "scaledown-key"], "fire", {}),
  /不准批次/, "批次執行拒絕");
throws(() => stageI.approveMany(human, []), /不准批次核准/, "批次核准拒絕");
throws(() => stageI.executeStep(human, "gemini-key", "skip", {}), /未知 I 步驟/, "未知步驟拒絕");
throws(() => stageI.executeStep(ai, "gemini-key", "fire",
  { envVarName: "GEMINI_API_KEY", createdAt: "2026-12-17" }), /只准人類/, "AI 不得代觸發");
ok(vault.pendingProposals(ai).length === 0, "拒絕後仍無提案");

// 夾具模擬：Gemini fire→approve→verify-record→verify-approve 逐步走通
const f1 = stageI.executeStep(human, "gemini-key", "fire",
  { envVarName: "GEMINI_API_KEY", createdAt: "2026-12-17" });
ok(f1.state === "proposed" && f1.nextStep === "approve", "fire 後下一步 approve");
throws(() => stageI.executeStep(human, "gemini-key", "verify-record",
  { result: "ok", method: "env-presence", checkedAt: "2026-12-17" }),
  /順序錯誤/, "提案待核准不可跳 verify");
const a1 = stageI.executeStep(human, "gemini-key", "approve", { approvalHash: f1.proposalHash });
ok(a1.state === "applied" && a1.nextStep === "verify-record", "核准入櫃後待 verify");
const v1 = stageI.executeStep(ai, "gemini-key", "verify-record",
  { result: "ok", method: "provider-ping", checkedAt: "2026-12-17" });
ok(v1.nextStep === "verify-approve" && v1.applied === false, "verify 只提案");
const v1a = stageI.executeStep(human, "gemini-key", "verify-approve",
  { approvalHash: v1.verify.proposalHash });
ok(v1a.state === "verified" && v1a.nextStep === "done", "verify 核准完成該項");
throws(() => stageI.executeStep(human, "gemini-key", "fire",
  { envVarName: "GEMINI_API_KEY", createdAt: "2026-12-18" }), /順序錯誤/, "完成項不可重跑");

// 其餘夾具走通至完成門（文件/證件/ScaleDown/itch＋健康到日）
const run = (itemId, payload) => {
  const f = stageI.executeStep(human, itemId, "fire", payload);
  return stageI.executeStep(human, itemId, "approve", { approvalHash: f.proposalHash });
};
ok(run("document-designation", { name: "範例報告書", sourceRef: "Drive",
  documentType: "報告書", project: "ESG GO", storageRef: "Drive/範例" }).nextStep === "done",
  "文件夾具完成");
ok(run("certificate-designation", { name: "護照", sourceRef: "正本",
  certificateType: "護照", validUntil: "2030-01-01", originalLocationRef: "家中" }).state === "applied",
  "證件夾具完成");
run("scaledown-key", { envVarName: "SCALEDOWN_API_KEY", createdAt: "2026-12-20" });
const sv = stageI.executeStep(ai, "scaledown-key", "verify-record",
  { result: "ok", method: "env-presence", checkedAt: "2026-12-20" });
stageI.executeStep(human, "scaledown-key", "verify-approve",
  { approvalHash: sv.verify.proposalHash });
ok(run("itchio-repair", { resolution: "github-only" }).state === "applied", "itch 夾具完成");
ok(!stageI.status().repoSyncPrAllowed, "健康未核對前完成門仍擋");
clock = new Date("2026-12-21T00:05:00Z");
ok(stageI.nextStepOf("weekly-health-first").step === "health-reconcile", "到日可核對");
const h1 = stageI.executeStep(ai, "weekly-health-first", "health-reconcile",
  { entries: vault.list(ai), skipped: D1_SKIPPED });
ok(h1.state === "applied" && h1.nextStep === "done", "健康核對完成");
const st = stageI.status();
ok(st.repoSyncPrAllowed && st.gate.blockers.length === 0, "六項完成准開同步 PR（合併仍逐項）");

// 帳本與快照：只記項目/步驟/結果/雜湊，無 payload/密鑰值
const ledger = stageI.ledger();
ok(ledger.length > 10 && ledger.every((l) => !("payload" in l)), "帳本不含 payload");
ok(ledger.some((l) => l.result === "denied-out-of-order"), "帳本記順序拒絕");
ok(!JSON.stringify(ledger).includes("GEMINI_API_KEY="), "帳本無密鑰值");
const snap = stageI.snapshot();
ok(validateStageISnapshot(snap).ok && snap.secretsTouched === false, "快照驗證通過");
throws(() => validateStageISnapshot({ stage: "I", status: { items: [] },
  ledger: [{ token: "x" }] }), /禁止欄位/, "快照禁止欄位拒絕");
throws(() => validateStageISnapshot({ stage: "I",
  status: { items: [{ itemId: "x", state: "hacked" }] }, ledger: [] }),
  /狀態非法/, "快照非法狀態拒絕");

console.log(`test-personal-vault-stage-i PASS (${n} assertions)`);
