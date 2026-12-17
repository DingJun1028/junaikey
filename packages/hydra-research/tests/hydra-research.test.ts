import { test } from "node:test";
import assert from "node:assert/strict";
import { HydraResearchSession, HYDRA_FACTS } from "../src/hydra-research.ts";

const mk = (extra = {}) => new HydraResearchSession({ question: "Hydra 邊界?", ...extra });

test("verified facts + default 4 peers", () => {
  assert.equal(HYDRA_FACTS.paramsB, 321);
  assert.equal(HYDRA_FACTS.weightsLicense, "MIT");
  assert.equal(mk().peers.length, 4);
  assert.throws(() => mk({ peerCount: 0 }));
  assert.throws(() => mk({ peerCount: 17 }));
});

test("assign round-robin deterministic + claim prevents double work", () => {
  const s = mk();
  const a = s.assign(["a", "b", "c", "d", "e"]);
  assert.deepEqual(a["peer-1"], ["a", "e"]);
  assert.equal(s.claim("t1", "peer-1"), true);
  assert.equal(s.claim("t1", "peer-2"), false);
  assert.throws(() => s.claim("t2", "peer-99"));
});

test("board: finding needs https evidence, synthesis cites board evidence, dedupe", () => {
  const s = mk();
  assert.throws(() => s.post("peer-1", "finding", "x"));
  assert.throws(() => s.post("peer-1", "finding", "x", ["http://a.example"]));
  const m = s.post("peer-1", "finding", "321B MIT", ["https://huggingface.co/perplexity-ai/hydra-1-flash"]);
  assert.equal(s.post("peer-1", "finding", "321B MIT", m.citations).id, m.id);
  assert.throws(() => s.post("peer-2", "synthesis", "結論", ["https://other.example"]));
  s.post("peer-2", "synthesis", "結論", m.citations);
  assert.equal(s.board.length, 2);
});

test("secrets rejected from board and proposals", () => {
  const s = mk();
  assert.throws(() => s.post("peer-1", "plan", "api_key=abcd1234efgh"));
  assert.throws(() => s.proposeTool("peer-1", "web-search", { token: "x" }));
});

test("search/js: proposal -> human approval -> single-use execution", async () => {
  const s = mk();
  const p = s.proposeTool("peer-1", "web-search", { q: "hydra" });
  await assert.rejects(s.executeTool(p.id, { q: "hydra" }, async () => 1));
  assert.throws(() => s.approveTool(p.id, { approver: "peer-1", decision: "approve" }));
  s.approveTool(p.id, { approver: "human", decision: "approve" });
  await assert.rejects(s.executeTool(p.id, { q: "tampered" }, async () => 1));
  assert.equal(await s.executeTool(p.id, { q: "hydra" }, async (k) => k), "web-search");
  await assert.rejects(s.executeTool(p.id, { q: "hydra" }, async () => 1)); // consumed
});

test("shell default denied: session flag insufficient, needs approval + exact GO", async () => {
  const s = mk({ allowShell: true });
  const p = s.proposeTool("peer-1", "shell", { cmd: "ls" });
  await assert.rejects(s.executeTool(p.id, { cmd: "ls" }, async () => 1));
  assert.throws(() => s.approveTool(p.id, { approver: "human", decision: "approve" }));
  assert.throws(() => s.approveTool(p.id, { approver: "human", decision: "approve", go: "go" }));
  s.approveTool(p.id, { approver: "human", decision: "approve", go: "GO" });
  assert.equal(await s.executeTool(p.id, { cmd: "ls" }, async () => "ran-via-injected"), "ran-via-injected");
});

test("harness plan omits --allow-shell unless approved shell proposal", () => {
  const s = mk({ allowShell: true });
  assert.ok(!s.planHarnessCommand().includes("--allow-shell"));
  const p = s.proposeTool("peer-1", "shell", { cmd: "ls" });
  assert.throws(() => s.planHarnessCommand({ allowShellProposalId: p.id }));
  s.approveTool(p.id, { approver: "human", decision: "approve", go: "GO" });
  assert.ok(s.planHarnessCommand({ allowShellProposalId: p.id }).includes("--allow-shell"));
});

test("expiry + rejection fail-closed, audit hashes only", () => {
  let t = 0;
  const s = mk({ now: () => t });
  const p = s.proposeTool("peer-1", "js-sandbox", { code: "1+1" });
  t = 3600_001;
  assert.throws(() => s.approveTool(p.id, { approver: "human", decision: "approve" }));
  const p2 = s.proposeTool("peer-1", "js-sandbox", { code: "2+2" });
  s.approveTool(p2.id, { approver: "human", decision: "reject" });
  assert.equal(p2.status, "rejected");
  assert.ok(s.audit.every((a) => /^[0-9a-f]{64}$/.test(a.hash)));
  assert.ok(s.boundaryReport().junaikey.length >= 4);
});
