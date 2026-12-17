import { test } from "node:test";
import assert from "node:assert/strict";
import { ReliabilityGate, AGENT_RELIABILITY_CORE } from "../src/agent-reliability.ts";

const agent = { id: "agent-1", kind: "agent" as const };
const human = { id: "dingjun", kind: "human" as const };
const gate = () => new ReliabilityGate(["npm test", "python -m unittest"]);

test("upstream facts pinned", () => {
  assert.equal(AGENT_RELIABILITY_CORE.version, "0.8.2");
  assert.equal(AGENT_RELIABILITY_CORE.license, "MIT");
});

test("edit flow: propose -> human approve -> begin -> verify ok -> audit clean", () => {
  const g = gate();
  const p = g.proposeEdit({ path: "src/app.ts", purpose: "fix", beforeContent: "old" }, agent);
  assert.equal(p.status, "pending");
  assert.throws(() => g.begin(p.id), /not approved/);
  g.approveEdit(p.id, human);
  g.begin(p.id);
  assert.equal(g.audit().length, 1);
  const v = g.verify(p.id, { command: "npm test", exitCode: 0, afterContent: "new" });
  assert.equal(v.status, "verified");
  assert.equal(g.audit().length, 0);
});

test("failed verify keeps gate open until fixed (no silent success)", () => {
  const g = gate();
  const p = g.proposeEdit({ path: "a.py", purpose: "fix", beforeContent: "x=1" }, agent);
  g.approveEdit(p.id, human); g.begin(p.id);
  assert.equal(g.verify(p.id, { command: "python -m unittest", exitCode: 1, afterContent: "bad" }).status, "failed");
  assert.equal(g.audit().length, 1);
  assert.equal(g.verify(p.id, { command: "python -m unittest", exitCode: 0, afterContent: "good" }).status, "verified");
});

test("agent self-approval, batch, proposer-approve rejected", () => {
  const g = gate();
  const p = g.proposeEdit({ path: "a.ts", purpose: "x", beforeContent: "1" }, agent);
  assert.throws(() => g.approveEdit(p.id, agent), /only a human/);
  assert.throws(() => g.approveEdit([p.id] as never, human), /batch/);
  const p2 = g.proposeEdit({ path: "b.ts", purpose: "x", beforeContent: "1" }, human);
  assert.throws(() => g.approveEdit(p2.id, human), /own proposal/);
});

test("verify command allowlist fail-closed", () => {
  const g = new ReliabilityGate(); // empty allowlist
  const p = g.proposeEdit({ path: "a.ts", purpose: "x", beforeContent: "1" }, agent);
  g.approveEdit(p.id, human); g.begin(p.id);
  assert.throws(
    () => g.verify(p.id, { command: "npm test", exitCode: 0, afterContent: "2" }),
    /allowlist/,
  );
  assert.equal(g.audit().length, 1); // gate stays open
});

test("rollback needs human + exact GO, returns backup only", () => {
  const g = gate();
  const p = g.proposeEdit({ path: "a.ts", purpose: "x", beforeContent: "orig" }, agent);
  g.approveEdit(p.id, human); g.begin(p.id);
  assert.throws(() => g.rollback(p.id, human), /GO/);
  assert.throws(() => g.rollback(p.id, agent, { go: "GO" }), /only a human/);
  const r = g.rollback(p.id, human, { go: "GO" });
  assert.equal(r.restoredContent, "orig");
  assert.equal(g.audit().length, 0);
});

test("secret-shaped content and unsafe paths rejected", () => {
  const g = gate();
  assert.throws(
    () => g.proposeEdit({ path: "a.ts", purpose: "x", beforeContent: "api_key=abcd1234efgh" }, agent),
    /secret/,
  );
  assert.throws(
    () => g.proposeEdit({ path: "../etc/passwd", purpose: "x", beforeContent: "1" }, agent),
    /unsafe path/,
  );
});

test("IntegrityGuard snapshot detects tamper/missing/added", () => {
  const g = gate();
  g.snapshot([
    { path: "AGENTS.md", content: "rules v1" },
    { path: "memory/MEMORY.md", content: "mem v1" },
  ]);
  assert.equal(g.guardVerify([
    { path: "AGENTS.md", content: "rules v1" },
    { path: "memory/MEMORY.md", content: "mem v1" },
  ]).ok, true);
  const r = g.guardVerify([
    { path: "AGENTS.md", content: "rules TAMPERED" },
    { path: "memory/extra.md", content: "new" },
  ]);
  assert.equal(r.ok, false);
  assert.deepEqual(r.tampered, ["AGENTS.md"]);
  assert.deepEqual(r.missing, ["memory/MEMORY.md"]);
  assert.deepEqual(r.added, ["memory/extra.md"]);
});

test("hash-chained history verify + restore needs human GO", () => {
  const g = gate();
  g.historySave([{ path: "AGENTS.md", content: "v1" }], "baseline");
  g.historySave([{ path: "AGENTS.md", content: "v2" }], "after edit");
  assert.deepEqual(g.historyVerify(), { ok: true, count: 2 });
  assert.throws(() => g.historyRestore(0, human), /GO/);
  const r = g.historyRestore(0, human, { go: "GO" });
  assert.equal(r.files[0].content, "v1");
  assert.equal(g.installPlan().executed, false);
});
