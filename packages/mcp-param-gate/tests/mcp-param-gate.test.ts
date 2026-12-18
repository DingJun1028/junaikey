import { test } from "node:test";
import assert from "node:assert/strict";
import { McpParamGate, parseRule, formatRule, dingjunSettings, CLAUDE_CODE_MCP_PARAM } from "../src/mcp-param-gate.ts";

const human = { id: "dingjun", kind: "human" as const };
const agent = { id: "agent-1", kind: "agent" as const };
const pr = (repo: string) => ({ tool: "mcp__github__create_pull_request", params: { repo, title: "x" } });

test("upstream facts pinned, undocumented marked", () => {
  assert.equal(CLAUDE_CODE_MCP_PARAM.version, "2.1.352");
  assert.ok(CLAUDE_CODE_MCP_PARAM.undocumented.length >= 3);
});

test("parse/format roundtrip", () => {
  const r = parseRule("mcp__github__create_pull_request(repo:acme*)", "ask");
  assert.equal(r.param, "repo");
  assert.equal(formatRule(r), "mcp__github__create_pull_request(repo:acme*)");
  assert.throws(() => parseRule("not a rule", "ask"), /invalid/);
});

test("deny > ask > allow on parameter match", () => {
  const g = new McpParamGate([
    parseRule("mcp__github__create_pull_request(repo:DingJun1028/*)", "ask"),
    parseRule("mcp__github__create_pull_request(repo:DingJun1028/secret*)", "deny"),
    parseRule("mcp__github__create_pull_request", "allow"),
  ]);
  assert.equal(g.evaluate(pr("DingJun1028/junaikey")).decision, "ask");
  assert.equal(g.evaluate(pr("DingJun1028/secret-x")).decision, "deny");
  assert.equal(g.evaluate(pr("other/repo")).decision, "allow");
});

test("write default ask, read default allow, high-risk always deny", () => {
  const g = new McpParamGate([parseRule("mcp__github__merge_pull_request", "allow")]);
  assert.equal(g.evaluate(pr("a/b")).decision, "ask");
  assert.equal(g.evaluate({ tool: "mcp__github__get_issue", params: {} }).decision, "allow");
  assert.equal(g.evaluate({ tool: "mcp__github__merge_pull_request", params: {} }).decision, "deny");
});

test("ask approval: human only, hash-bound, single-use", () => {
  const g = new McpParamGate();
  assert.throws(() => g.approve(pr("DingJun1028/junaikey"), agent), /only a human/);
  assert.equal(g.authorize(pr("DingJun1028/junaikey")), false);
  g.approve(pr("DingJun1028/junaikey"), human);
  assert.equal(g.authorize(pr("DingJun1028/other")), false);
  assert.equal(g.authorize(pr("DingJun1028/junaikey")), true);
  assert.equal(g.authorize(pr("DingJun1028/junaikey")), false);
});

test("secret-shaped param denied, audit hash only", () => {
  const g = new McpParamGate();
  const ev = g.evaluate({ tool: "mcp__github__create_issue", params: { body: "ghp_12345678901234567890abcd" } });
  assert.equal(ev.decision, "deny");
  assert.ok(!JSON.stringify(g.audit()).includes("ghp_"));
});

test("dingjun settings: own repo ask, merge deny", () => {
  const s = dingjunSettings();
  assert.ok(s.permissions.ask.some((r) => r.includes("repo:DingJun1028/*")));
  assert.ok(s.permissions.deny.includes("mcp__github__merge_pull_request"));
});
