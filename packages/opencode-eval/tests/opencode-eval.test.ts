import { test } from "node:test";
import assert from "node:assert/strict";
import { OpenCodeEvalGate, OPENCODE_260 } from "../src/opencode-eval.ts";

const human = { id: "dingjun", kind: "human" as const };
const agent = { id: "muse", kind: "agent" as const };

test("2.6.0 查證事實固定", () => {
  assert.equal(OPENCODE_260.desktopRuntime, "rust-rune");
  assert.equal(OPENCODE_260.mcpSkillsExposedByDefault, true);
  assert.equal(OPENCODE_260.chromiumAtLaunch, false);
});

test("公開 skill 登記後隔離，預設拒絕", () => {
  const g = new OpenCodeEvalGate();
  const r = g.registerExposedSkill({ ref: "fs:read-file", description: "read", capabilities: ["read"] });
  assert.equal(r.status, "quarantined");
  assert.throws(() => g.consumeUse("oc-1"));
  assert.throws(() => g.proposeUse("unknown:skill", "x", agent));
});

test("逐項核准後單次取用", () => {
  const g = new OpenCodeEvalGate();
  g.registerExposedSkill({ ref: "fs:read-file", description: "read", capabilities: ["read"] });
  const p = g.proposeUse("fs:read-file", "讀 README", agent);
  g.approveUse(p.id, human);
  assert.equal(g.consumeUse(p.id).ref, "fs:read-file");
  assert.throws(() => g.consumeUse(p.id));
});

test("agent 自核與批次拒絕", () => {
  const g = new OpenCodeEvalGate();
  g.registerExposedSkill({ ref: "fs:read-file", description: "read", capabilities: ["read"] });
  const p = g.proposeUse("fs:read-file", "x", agent);
  assert.throws(() => g.approveUse(p.id, agent));
  assert.throws(() => g.approveUse([p.id] as never, human));
});

test("高風險能力須 exact GO", () => {
  const g = new OpenCodeEvalGate();
  const r = g.registerExposedSkill({ ref: "sh:run", description: "shell", capabilities: ["shell"] });
  assert.equal(r.highRisk, true);
  const p = g.proposeUse("sh:run", "跑測試", agent);
  assert.throws(() => g.approveUse(p.id, human));
  assert.throws(() => g.approveUse(p.id, human, { go: "go" }));
  g.approveUse(p.id, human, { go: "GO" });
});

test("逾期核准失效", () => {
  const g = new OpenCodeEvalGate();
  g.registerExposedSkill({ ref: "fs:read-file", description: "read", capabilities: ["read"] });
  const p = g.proposeUse("fs:read-file", "x", agent);
  const t0 = new Date("2026-12-18T00:00:00Z");
  g.approveUse(p.id, human, { now: t0 });
  assert.throws(() => g.consumeUse(p.id, new Date(t0.getTime() + 3601_000)));
});

test("skill 內容漂移使舊核准失效", () => {
  const g = new OpenCodeEvalGate();
  g.registerExposedSkill({ ref: "fs:read-file", version: "1", description: "read", capabilities: ["read"] });
  const p = g.proposeUse("fs:read-file", "x", agent);
  g.approveUse(p.id, human);
  g.registerExposedSkill({ ref: "fs:read-file", version: "2", description: "read+write", capabilities: ["read", "write"] });
  assert.throws(() => g.consumeUse(p.id));
});

test("密鑰形狀拒絕、評估結論、安裝計畫不執行", () => {
  const g = new OpenCodeEvalGate();
  assert.throws(() => g.registerExposedSkill({
    ref: "x:y", description: "api_key=abc123456", capabilities: ["read"],
  }));
  assert.equal(g.evaluate().verdict, "adopt-with-gate");
  assert.equal(g.installPlan().executed, false);
  assert.ok(g.auditTrail().length >= 0);
});
