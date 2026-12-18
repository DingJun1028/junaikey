import { test } from "node:test";
import assert from "node:assert/strict";
import { SKILL_REGISTRY, evaluateSkill, validateObsidianMarkdown, validateBase, validateCanvas, gateVaultWrite } from "../src/obsidian-skills.ts";

test("registry 七技能裁決齊全", () => {
  assert.equal(SKILL_REGISTRY.length, 7);
  assert.equal(evaluateSkill("obsidian-markdown").verdict, "adopt-format");
  assert.equal(evaluateSkill("obsidian-bases").verdict, "adopt-format");
  assert.equal(evaluateSkill("json-canvas").verdict, "adopt-format");
});
test("obsidian-cli 雲端不可用明標", () => {
  assert.equal(evaluateSkill("obsidian-cli").verdict, "cloud-unavailable");
});
test("headless 付費閘門、defuddle/knap 只借模式", () => {
  assert.equal(evaluateSkill("obsidian-headless").verdict, "paid-gated");
  assert.equal(evaluateSkill("defuddle").verdict, "pattern-only");
  assert.equal(evaluateSkill("knap").verdict, "pattern-only");
});
test("未知技能拒絕", () => assert.throws(() => evaluateSkill("nope")));
test("markdown 格式統計", () => {
  const r = validateObsidianMarkdown("---\ntags: [a]\ndate: 2026-12-18\n---\n# 標題\n[[MOC]] ![[圖.png]]\n> [!note] 提示\n#商情\n");
  assert.equal(r.ok, true);
  assert.equal(r.stats.properties, 2);
  assert.equal(r.stats.wikilinks, 1);
  assert.equal(r.stats.embeds, 1);
  assert.equal(r.stats.callouts, 1);
});
test("markdown 密鑰形狀拒絕", () => {
  assert.equal(validateObsidianMarkdown("key sk-1234567890abcdefghij").ok, false);
});
test("base 檢查", () => {
  assert.equal(validateBase("views:\n  - type: table\n    name: 全部\n").ok, true);
  assert.equal(validateBase("filters: []\n").ok, false);
  assert.equal(validateBase("views:\n  - type: bogus\n").ok, false);
});
test("canvas 檢查", () => {
  const good = { nodes: [{ id: "a", type: "text", x: 0, y: 0, width: 200, height: 100 }, { id: "b", type: "file", x: 300, y: 0, width: 200, height: 100 }], edges: [{ id: "e1", fromNode: "a", toNode: "b" }] };
  assert.equal(validateCanvas(good).ok, true);
  assert.equal(validateCanvas({ nodes: [{ id: "a", type: "text", x: 0, y: 0, width: 1, height: 1 }], edges: [{ id: "e", fromNode: "a", toNode: "zz" }] }).ok, false);
  assert.equal(validateCanvas({ nodes: "x" }).ok, false);
});
test("vault 寫入閘門需逐項核准", () => {
  const ok = validateObsidianMarkdown("[[MOC]]");
  assert.equal(gateVaultWrite(ok, false).allowed, false);
  assert.equal(gateVaultWrite(ok, true).allowed, true);
});
