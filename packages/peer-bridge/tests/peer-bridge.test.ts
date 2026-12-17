import { test } from "node:test";
import assert from "node:assert/strict";
import { createPeerBridge, peerBridgeTools } from "../src/peer-bridge.ts";

const agent = { id: "omni-agent", kind: "agent" as const };
const dingjun = { id: "dingjun", kind: "human" as const };

function seeded(now?: () => Date) {
  const b = createPeerBridge(now);
  b.registerPeer({ runtime: "agy", name: "ui-author", project: "junaikey", origin: "spawned", loginRef: "antigravity-login" });
  b.registerPeer({ runtime: "cc", name: "code-reviewer", project: "junaikey", origin: "spawned", loginRef: "claude-code-login" });
  b.registerPeer({ runtime: "codex", name: "perf-auditor", project: "junaikey", origin: "attached", loginRef: "codex-login" });
  return b;
}

test("peer 登記：專案隔離、同名不同專案不撞、密鑰值拒絕", () => {
  const b = seeded();
  b.registerPeer({ runtime: "cc", name: "code-reviewer", project: "omnicard", origin: "attached" });
  assert.equal(b.listPeers("junaikey").length, 3);
  assert.equal(b.listPeers("omnicard").length, 1);
  assert.throws(
    () => b.registerPeer({ runtime: "cc", name: "code-reviewer", project: "junaikey", origin: "spawned" }),
    /peer exists/,
  );
  assert.throws(
    () => b.registerPeer({ runtime: "cc", name: "x", project: "junaikey", origin: "spawned", loginRef: "sk-1234567890abcdefghij" }),
    /suspected secret/,
  );
});

test("cross-review 必須跨廠：同廠與自審提案拒絕", () => {
  const b = seeded();
  b.registerPeer({ runtime: "agy", name: "second", project: "junaikey", origin: "spawned" });
  assert.throws(
    () => b.propose({ kind: "cross-review", project: "junaikey", prompt: "build", proposedBy: agent, author: "agy:ui-author", reviewer: "agy:second" }),
    /cross vendors/,
  );
  assert.throws(
    () => b.propose({ kind: "cross-review", project: "junaikey", prompt: "build", proposedBy: agent, author: "agy:ui-author", reviewer: "agy:ui-author" }),
    /own work/,
  );
  const ok = b.propose({ kind: "cross-review", project: "junaikey", prompt: "build widget", proposedBy: agent, author: "agy:ui-author", reviewer: "cc:code-reviewer", rounds: 2 });
  assert.equal(ok.status, "pending");
});

test("核准逐項人類專屬：agent 自核與批次拒絕，未核准不得 dispatch", () => {
  const b = seeded();
  const p = b.propose({ kind: "delegate", project: "junaikey", prompt: "create src/widget.mjs", proposedBy: agent, author: "agy:ui-author", artifacts: ["src/widget.mjs"] });
  assert.throws(() => b.dispatchPlan(p.id), /requires human approval/);
  assert.throws(() => b.approve(p.id, { approver: agent }), /only a human/);
  assert.throws(() => b.approve([p.id] as unknown as string, { approver: dingjun }), /per-item/);
  b.approve(p.id, { approver: dingjun });
  const plan = b.dispatchPlan(p.id);
  assert.deepEqual(plan.argv.slice(0, 4), ["pbridge", "task", "delegate", "agy:ui-author"]);
  assert.ok(plan.argv.includes("--require-artifacts"));
  assert.match(plan.note, /nothing was spawned/);
  assert.throws(() => b.dispatchPlan(p.id), /requires human approval/, "核准單次消耗");
});

test("核准逾期失效", () => {
  let t = new Date("2026-12-18T00:00:00Z");
  const b = seeded(() => t);
  const p = b.propose({ kind: "delegate", project: "junaikey", prompt: "x", proposedBy: agent, author: "agy:ui-author" });
  b.approve(p.id, { approver: dingjun });
  t = new Date(t.getTime() + 61 * 60 * 1000);
  assert.throws(() => b.dispatchPlan(p.id), /expired/);
});

test("fanout 計畫與 loop guard", () => {
  const b = seeded();
  assert.throws(
    () => b.propose({ kind: "fanout", project: "junaikey", prompt: "audit", proposedBy: agent, workers: ["cc:code-reviewer", "codex:perf-auditor"], hops: 4, maxHops: 3 }),
    /loop guard/,
  );
  const p = b.propose({ kind: "fanout", project: "junaikey", prompt: "audit repo", proposedBy: agent, workers: ["cc:code-reviewer", "codex:perf-auditor"], joiner: "agy:ui-author" });
  b.approve(p.id, { approver: dingjun });
  const plan = b.dispatchPlan(p.id);
  assert.deepEqual(plan.argv.slice(0, 3), ["pbridge", "workflow", "fanout"]);
  assert.ok(plan.argv.includes("--join"));
});

test("裁決：只有指定 reviewer、作者自批拒絕、輪次上限", () => {
  const b = seeded();
  const p = b.propose({ kind: "cross-review", project: "junaikey", prompt: "build", proposedBy: agent, author: "agy:ui-author", reviewer: "cc:code-reviewer", rounds: 2 });
  assert.throws(() => b.recordVerdict({ proposalId: p.id, reviewer: "agy:ui-author", round: 1, verdict: "APPROVED" }), /own work/);
  assert.throws(() => b.recordVerdict({ proposalId: p.id, reviewer: "codex:perf-auditor", round: 1, verdict: "APPROVED" }), /designated reviewer/);
  assert.throws(() => b.recordVerdict({ proposalId: p.id, reviewer: "cc:code-reviewer", round: 3, verdict: "APPROVED" }), /round must/);
  b.recordVerdict({ proposalId: p.id, reviewer: "cc:code-reviewer", round: 1, verdict: "CHANGES_REQUESTED", note: "缺測試" });
  assert.equal(b.reviewOutcome(p.id).approved, false);
  b.recordVerdict({ proposalId: p.id, reviewer: "cc:code-reviewer", round: 2, verdict: "APPROVED" });
  assert.deepEqual(b.reviewOutcome(p.id), { approved: true, roundsUsed: 2 });
});

test("verifyArtifacts 與 prompt 密鑰拒絕", () => {
  const b = seeded();
  const p = b.propose({ kind: "delegate", project: "junaikey", prompt: "create files", proposedBy: agent, author: "agy:ui-author", artifacts: ["src/a.mjs", "tests/a.test.mjs"] });
  assert.deepEqual(b.verifyArtifacts(p.id, ["src/a.mjs"]), { ok: false, missing: ["tests/a.test.mjs"] });
  assert.equal(b.verifyArtifacts(p.id, ["src/a.mjs", "tests/a.test.mjs"]).ok, true);
  assert.throws(
    () => b.propose({ kind: "delegate", project: "junaikey", prompt: "use api_key=abcdef123456", proposedBy: agent, author: "agy:ui-author" }),
    /suspected secret/,
  );
});

test("installPlan 只呈現不執行；稽核雜湊鏈可驗；工具清單標 humanOnly", () => {
  const b = seeded();
  const plan = b.installPlan();
  assert.deepEqual(plan.argv, ["npm", "install", "-g", "peer-bridge", "--allow-scripts=peer-bridge"]);
  assert.match(plan.note, /human action/);
  const p = b.propose({ kind: "delegate", project: "junaikey", prompt: "x", proposedBy: agent, author: "agy:ui-author" });
  b.approve(p.id, { approver: dingjun });
  b.dispatchPlan(p.id);
  assert.equal(b.verifyAudit(), true);
  assert.equal(peerBridgeTools.find((t) => t.name === "peer_bridge_approve")?.humanOnly, true);
});
