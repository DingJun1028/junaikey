import assert from "node:assert/strict";
import { test } from "node:test";
import { ParallelDispatch, hashDiff, HARNESS_COMMANDS } from "../src/parallel-dispatch.ts";

const task = (id: string, extra: object = {}) => ({
  id, title: `task ${id}`, harness: "claude" as const,
  repo: "DingJun1028/junaikey", branch: `feat/${id}`, dependsOn: [], ...extra,
});
const signedIn = new Set(["claude", "codex"] as const);

test("harness commands cover wisp agents", () => {
  assert.equal(HARNESS_COMMANDS.cursor, "cursor-agent");
  assert.equal(HARNESS_COMMANDS.antigravity, "agy");
});

test("enqueue isolates worktree and rejects duplicate id/branch", () => {
  const d = new ParallelDispatch();
  const r = d.enqueue(task("a"));
  assert.match(r.worktree, /junaikey-a$/);
  assert.throws(() => d.enqueue(task("a")), /duplicate task id/);
  assert.throws(() => d.enqueue(task("b", { branch: "feat/a" })), /branch already in use/);
  assert.throws(() => d.enqueue(task("c", { dependsOn: ["nope"] })), /unknown dependency/);
});

test("parallel limit and dependency gating", () => {
  const d = new ParallelDispatch(2);
  d.enqueue(task("a")); d.enqueue(task("b")); d.enqueue(task("c"));
  d.enqueue(task("d", { dependsOn: ["a"] }));
  assert.deepEqual(d.planDispatch(signedIn).map((t) => t.id), ["a", "b"]);
  d.start("a"); d.start("b");
  assert.throws(() => d.start("c"), /parallel limit/);
  assert.deepEqual(d.planDispatch(signedIn), []);
});

test("unsigned harness is blocked, not dispatched", () => {
  const d = new ParallelDispatch();
  d.enqueue(task("a", { harness: "cursor" }));
  assert.deepEqual(d.planDispatch(signedIn), []);
  assert.equal(d.status().blocked, 1);
});

test("ship requires human approval bound to diff hash", () => {
  const d = new ParallelDispatch();
  d.enqueue(task("a")); d.start("a");
  const done = d.complete("a", "diff-v1");
  assert.equal(done.status, "awaiting_approval");
  assert.deepEqual(d.approvalQueue().map((t) => t.id), ["a"]);
  const base = { taskId: "a", diffHash: hashDiff("diff-v1"), approver: "DingJun", at: 1 };
  assert.throws(() => d.ship("a", { ...base, approverKind: "agent" }), /must come from a human/);
  assert.throws(() => d.ship("a", { ...base, approverKind: "human", diffHash: hashDiff("diff-v2") }), /re-approval/);
  const plan = d.ship("a", { ...base, approverKind: "human" });
  assert.equal(plan.action, "push_and_open_pr");
  assert.equal(d.status().shipped, 1);
});

test("merge is never delegated", () => {
  const d = new ParallelDispatch();
  d.enqueue(task("a"));
  assert.throws(() => d.merge("a"), /never delegated/);
});

test("429 pauses dispatch until human resumes", () => {
  const d = new ParallelDispatch();
  d.enqueue(task("a")); d.enqueue(task("b", { harness: "codex" }));
  d.reportRateLimit();
  assert.equal(d.rateLimited, true);
  assert.deepEqual(d.planDispatch(signedIn), []);
  assert.throws(() => d.start("a"), /rate limited/);
  assert.throws(() => d.resumeAfterRateLimit("agent"), /human/);
  d.resumeAfterRateLimit("human");
  assert.deepEqual(d.planDispatch(signedIn).map((t) => t.id), ["a", "b"]);
});

test("dependent task unblocks after dependency shipped", () => {
  const d = new ParallelDispatch();
  d.enqueue(task("a")); d.enqueue(task("b", { dependsOn: ["a"] }));
  assert.deepEqual(d.planDispatch(signedIn).map((t) => t.id), ["a"]);
  d.start("a"); d.complete("a", "x");
  d.ship("a", { taskId: "a", diffHash: hashDiff("x"), approver: "DingJun", approverKind: "human", at: 1 });
  assert.deepEqual(d.planDispatch(signedIn).map((t) => t.id), ["b"]);
});

test("invalid task schema rejected (TypeBox, no Zod)", () => {
  const d = new ParallelDispatch();
  assert.throws(() => d.enqueue(task("a", { harness: "unknown-agent" })), /invalid task/);
});
