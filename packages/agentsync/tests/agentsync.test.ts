import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AGENT_TARGETS,
  applySync,
  junAiKeySource,
  planBidirectionalRecordSync,
  planSync,
  sourceHash,
  validateSource,
  type SyncRecord,
} from "../src/agentsync.ts";

const syncRecord = (overrides: Partial<SyncRecord> = {}): SyncRecord => ({
  id: "article-1",
  title: "System update",
  content: "Initial content",
  category: "system",
  tags: ["core"],
  updatedAt: "2027-01-02T00:00:00.000Z",
  source: "system",
  confidence: 0.9,
  ...overrides,
});

test("26 targets", () => assert.equal(AGENT_TARGETS.length, 26));
test("dry-run plan only installed + shared, skipped rest", () => {
  const p = planSync(junAiKeySource(), ["claude-code", "codex", "cursor"]);
  assert.equal(p.dryRun, true);
  assert.equal(p.actions.length, 3 * 3 + 1);
  assert.equal(p.skipped.length, 23);
  assert.ok(p.actions.every((a) => a.backupRequired));
});
test("mcp metadata only, no secret values", () => {
  const p = planSync({ agentsMd: "x", skills: [], mcpServers: [{ name: "s", envKeys: ["API_KEY"] }] }, ["codex"]);
  assert.deepEqual(p.mcpMetadata, [{ name: "s", envKeys: ["API_KEY"] }]);
  assert.ok(!JSON.stringify(p).includes("sk-"));
});
test("literal secret field rejected", () =>
  assert.throws(() => validateSource({ agentsMd: "x", skills: [], mcpServers: [{ name: "s", envKeys: [], apiKey: "sk-x" } as never] }), /metadata only/));
test("env value instead of name rejected", () =>
  assert.throws(() => validateSource({ agentsMd: "x", skills: [], mcpServers: [{ name: "s", envKeys: ["sk-live"] }] }), /NAME/));
test("duplicate skill/server rejected, empty AGENTS rejected", () => {
  assert.throws(() => validateSource({ agentsMd: " ", skills: [], mcpServers: [] }));
  assert.throws(() => validateSource({ agentsMd: "x", skills: ["a", "a"], mcpServers: [] }));
  assert.throws(() => validateSource({ agentsMd: "x", skills: [], mcpServers: [{ name: "s", envKeys: [] }, { name: "s", envKeys: [] }] }));
});
test("hash deterministic regardless of order", () => {
  const a = junAiKeySource();
  const b = { ...a, skills: [...a.skills].reverse() };
  assert.equal(sourceHash(a), sourceHash(b));
});
test("apply needs approval bound to hash", () => {
  const p = planSync(junAiKeySource(), ["codex"]);
  assert.throws(() => applySync(p, { approved: false }), /approval/);
  assert.throws(() => applySync(p, { approved: true, approvedHash: "deadbeef" }), /mismatch/);
  assert.equal(applySync(p, { approved: true, approvedHash: p.sourceHash }).applied, p.actions.length);
});
test("junAiKey source carries canon + check/rollback commands", () => {
  const p = planSync(junAiKeySource(), []);
  assert.match(junAiKeySource().agentsMd, /奉獻/);
  assert.equal(p.checkCommand, "agentsync --check");
  assert.equal(p.rollbackCommand, "agentsync --rollback latest");
  assert.equal(p.skipped.length, 26);
});

test("bidirectional sync plans one-sided local and remote additions without writing", () => {
  const localOnly = syncRecord();
  const remoteOnly = syncRecord({ id: "article-2", title: "Remote article" });
  const plan = planBidirectionalRecordSync([localOnly], [remoteOnly]);

  assert.equal(plan.dryRun, true);
  assert.deepEqual(plan.toRemote, [{ record: localOnly, expectedUpdatedAt: null }]);
  assert.deepEqual(plan.toLocal, [{ record: remoteOnly, expectedUpdatedAt: null }]);
  assert.deepEqual(plan.conflicts, []);
  assert.deepEqual(plan.nextBaseline.map((record) => record.id), ["article-1", "article-2"]);
});

test("bidirectional sync propagates a single-side edit with compare-and-set version", () => {
  const base = syncRecord();
  const localEdit = syncRecord({
    content: "Local edit",
    updatedAt: "2027-01-02T00:02:00.000Z",
  });
  const remote = syncRecord({ updatedAt: "2027-01-02T00:01:00.000Z" });
  const localPlan = planBidirectionalRecordSync([localEdit], [remote], [base]);
  assert.deepEqual(localPlan.toRemote, [{
    record: localEdit,
    expectedUpdatedAt: remote.updatedAt,
  }]);
  assert.deepEqual(localPlan.toLocal, []);
  assert.deepEqual(localPlan.conflicts, []);

  const remoteEdit = syncRecord({
    content: "Remote edit",
    updatedAt: "2027-01-02T00:03:00.000Z",
  });
  const remotePlan = planBidirectionalRecordSync([base], [remoteEdit], [base]);
  assert.deepEqual(remotePlan.toLocal, [{
    record: remoteEdit,
    expectedUpdatedAt: base.updatedAt,
  }]);
  assert.deepEqual(remotePlan.toRemote, []);
});

test("bidirectional sync fails closed on concurrent edits and unbased collisions", () => {
  const base = syncRecord();
  const plan = planBidirectionalRecordSync(
    [syncRecord({ content: "Local edit" })],
    [syncRecord({ content: "Remote edit" })],
    [base],
  );
  assert.deepEqual(plan.toLocal, []);
  assert.deepEqual(plan.toRemote, []);
  assert.deepEqual(plan.conflicts, [{ id: base.id, reason: "both-sides-changed" }]);

  const unbased = planBidirectionalRecordSync(
    [syncRecord({ content: "Local" })],
    [syncRecord({ content: "Remote" })],
  );
  assert.deepEqual(unbased.conflicts, [{
    id: base.id,
    reason: "diverged-without-baseline",
  }]);
});

test("missing baseline records are conflicts, never implicit deletions", () => {
  const base = syncRecord();
  const plan = planBidirectionalRecordSync([base], [], [base]);
  assert.deepEqual(plan.toLocal, []);
  assert.deepEqual(plan.toRemote, []);
  assert.deepEqual(plan.conflicts, [{ id: base.id, reason: "missing-with-baseline" }]);
});

test("bidirectional sync validates TypeBox records, duplicate IDs, and secret-shaped content", () => {
  assert.throws(
    () => planBidirectionalRecordSync([{ id: "bad" }], []),
    /local record is invalid/,
  );
  assert.throws(
    () => planBidirectionalRecordSync([syncRecord(), syncRecord()], []),
    /duplicate record IDs/,
  );
  assert.throws(
    () => planBidirectionalRecordSync(
      [syncRecord({ content: `credential ${"sk-" + "x".repeat(24)}` })],
      [],
    ),
    /secret-value guard/,
  );
});
