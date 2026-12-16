import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { auditBoundary, createBotBoundary } from "../src/bot-isolation.ts";

const root = mkdtempSync(join(tmpdir(), "jk-bot-"));
const dataDir = join(root, "bot-data"); mkdirSync(dataDir);
const cfg = { botId: "oa-1", dataDir, mcpServers: [
  { name: "github", tools: ["list_pull_requests", "merge_pull_request"], envNames: ["GITHUB_TOKEN"] },
  { name: "calendar", tools: ["list_events"] },
]};

test("dataDir 內宿主存取允許、相對路徑以 dataDir 為根", () => {
  const b = createBotBoundary(cfg);
  assert.equal(b.authorizeHostAccess("memory/notes.md", "write").path, join(dataDir, "memory/notes.md"));
});
test("dataDir 外與 ../ 逃逸拒絕", () => {
  const b = createBotBoundary(cfg);
  assert.throws(() => b.resolveHostPath("/etc/passwd"), /denied/);
  assert.throws(() => b.resolveHostPath("../secret"), /denied/);
  assert.throws(() => b.resolveHostPath(join(root, "other")), /denied/);
});
test("symlink 逃逸拒絕", () => {
  writeFileSync(join(root, "outside.txt"), "x");
  symlinkSync(join(root, "outside.txt"), join(dataDir, "link.txt"));
  assert.throws(() => createBotBoundary(cfg).assertRealPathInside("link.txt"), /symlink/);
});
test("已宣告 MCP tool 允許", () => {
  assert.equal(createBotBoundary(cfg).authorizeMcpCall("calendar", "list_events").allowed, true);
});
test("未宣告 server/tool fail-closed", () => {
  const b = createBotBoundary(cfg);
  assert.throws(() => b.authorizeMcpCall("slack", "post"), /not declared/);
  assert.throws(() => b.authorizeMcpCall("github", "delete_repo"), /not granted/);
});
test("高風險工具須人類核准，邊界不是核准", () => {
  const b = createBotBoundary(cfg);
  assert.throws(() => b.authorizeMcpCall("github", "merge_pull_request"), /human approval/);
  assert.equal(b.authorizeMcpCall("github", "merge_pull_request", { humanApproved: true }).allowed, true);
});
test("audit：過寬 dataDir、wildcard、重複 server 拒絕", () => {
  assert.equal(auditBoundary({ botId: "x", dataDir: "/", mcpServers: [] }).ok, false);
  assert.equal(auditBoundary({ botId: "x", dataDir, mcpServers: [{ name: "a", tools: ["*"] }] }).ok, false);
  assert.equal(auditBoundary({ botId: "x", dataDir, mcpServers: [{ name: "a", tools: ["t"] }, { name: "a", tools: ["t"] }] }).ok, false);
});
test("audit：server 路徑出 dataDir、字面密鑰拒絕", () => {
  assert.equal(auditBoundary({ botId: "x", dataDir, mcpServers: [{ name: "fs", tools: ["read"], paths: ["/etc"] }] }).ok, false);
  assert.equal(auditBoundary({ botId: "x", dataDir, mcpServers: [{ name: "a", tools: ["sk-1234567890abcdefghij"] }] }).ok, false);
});
test("planLaunch：cwd=dataDir、env 只列名稱、對外全走 MCP", () => {
  const plan = createBotBoundary(cfg).planLaunch();
  assert.equal(plan.cwd, dataDir);
  assert.deepEqual(plan.envNames, ["GITHUB_TOKEN"]);
  assert.equal(plan.outsideAccess, "declared MCP servers only");
});
