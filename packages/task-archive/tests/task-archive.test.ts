import { test } from "node:test";
import assert from "node:assert/strict";
import { createTask, checkpoint, addEvidence, resume, archivePaths, renderIndex, doctor, serialize, deserialize } from "../src/task-archive.ts";

const t0 = "2026-12-16T14:00:00.000Z";
function make() { return createTask({ title: "Auth Refresh", goal: "修 refresh", constraints: ["不改 API"], steps: ["查因", "修復", "驗證"], refs: ["src/auth.ts"], sessionId: "s1", now: t0 }); }

test("create id/layout", () => { const t = make(); assert.equal(t.id, "20261216_auth-refresh"); const p = archivePaths(t); assert.ok(p[".agent-archive/tasks/20261216_auth-refresh/TASK.md"].includes("不改 API")); assert.ok(p[".agent-archive/tasks/20261216_auth-refresh/meta.json"]); });
test("checkpoint rejected path preserved", () => { const t = checkpoint(make(), "方案 A 會破壞相容", { kind: "rejected", doneSteps: [0], now: t0 }); assert.equal(t.steps[0].done, true); assert.equal(t.revisions.at(-1)?.kind, "rejected"); });
test("evidence hash", () => { const t = addEvidence(make(), "report.txt", "report", "PASS", t0); assert.equal(t.evidence[0].bytes, 4); assert.equal(t.evidence[0].sha256.length, 64); });
test("resume supersedes old session + summary", () => { const { task, summary } = resume(checkpoint(make(), "x", { kind: "rejected", now: t0 }), "s2", t0); assert.equal(task.sessions[0].state, "superseded"); assert.ok(summary.includes("已排除")); assert.ok(summary.includes("不是核准")); });
test("secret refused", () => { assert.throws(() => checkpoint(make(), "api_key=abc123")); });
test("index open count", () => { assert.ok(renderIndex([make()]).includes("Open 1 / total 1")); });
test("doctor stale/missing/temp/closed-active", () => {
  const stale = { ...make(), refs: ["/tmp/x.log", "src/gone.ts"] };
  const issues = doctor([stale], { now: "2026-12-30T00:00:00.000Z", existingRefs: new Set(["src/auth.ts"]) });
  assert.ok(issues.some((i) => i.issue.includes("stale"))); assert.ok(issues.some((i) => i.issue.includes("temp"))); assert.ok(issues.some((i) => i.issue.includes("missing")));
  assert.ok(doctor([{ ...make(), status: "done" as const }], { now: t0 }).some((i) => i.issue.includes("active session")));
});
test("serialize roundtrip + invalid rejected", () => { assert.deepEqual(deserialize(serialize([make()])), [make()]); assert.throws(() => deserialize('[{"id":1}]')); });
test("done status checkpoint", () => { assert.equal(checkpoint(make(), "完成", { status: "done", now: t0 }).status, "done"); });
