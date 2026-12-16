import { test } from "node:test";
import assert from "node:assert/strict";
import { AGENT_TARGETS, applySync, junAiKeySource, planSync, sourceHash, validateSource } from "../src/agentsync.ts";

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
