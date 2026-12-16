import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  auditFilesystemConfig,
  assertFilesystemPin,
  buildFilesystemServerConfig,
  isDateVersion,
} from "../src/mcp-filesystem.ts";

const cfg = (args: string[]) => ({ command: "npx", args });

test("repo .mcp.json filesystem 釘選 2.4.3 + --read-only 通過", () => {
  const root = JSON.parse(readFileSync(new URL("../../../.mcp.json", import.meta.url), "utf8"));
  const audit = assertFilesystemPin(root.mcpServers.filesystem);
  assert.equal(audit.version, "2.4.3");
  assert.equal(audit.readOnly, true);
});

test("未釘選 / @latest 拒絕", () => {
  assert.equal(auditFilesystemConfig(cfg(["-y", "@modelcontextprotocol/server-filesystem", "--read-only", "."])).ok, false);
  assert.equal(auditFilesystemConfig(cfg(["-y", "@modelcontextprotocol/server-filesystem@latest", "--read-only", "."])).ok, false);
});

test("日期版號陷阱拒絕", () => {
  assert.equal(isDateVersion("2026.12.11"), true);
  const a = auditFilesystemConfig(cfg(["-y", "@modelcontextprotocol/server-filesystem@2025.12.18", "--read-only", "."]));
  assert.equal(a.ok, false);
  assert.match(a.problems.join(), /date version/);
});

test("<2.4.3 拒絕（rename race 未修補）", () => {
  const a = auditFilesystemConfig(cfg(["-y", "@modelcontextprotocol/server-filesystem@2.4.2", "--read-only", "."]));
  assert.equal(a.ok, false);
  assert.match(a.problems.join(), /GHSA-xchx-7969-4mm4/);
});

test("無唯讀防護拒絕", () => {
  const a = auditFilesystemConfig(cfg(["-y", "@modelcontextprotocol/server-filesystem@2.4.3", "."]));
  assert.equal(a.ok, false);
  assert.match(a.problems.join(), /read-only/);
});

test("--read-only-dir 局部唯讀通過", () => {
  const a = assertFilesystemPin(cfg(["-y", "@modelcontextprotocol/server-filesystem@2.4.3", "--read-only-dir", "/ref", "/work"]));
  assert.deepEqual(a.readOnlyDirs, ["/ref"]);
  assert.deepEqual(a.allowedDirs, ["/work"]);
});

test("build 預設全域唯讀、釘選版", () => {
  const c = buildFilesystemServerConfig(["."]);
  assert.ok(c.args.includes("@modelcontextprotocol/server-filesystem@2.4.3"));
  assert.ok(c.args.includes("--read-only"));
});

test("build 無目錄拒絕", () => {
  assert.throws(() => buildFilesystemServerConfig([]));
});

test(">2.4.3 semver 通過", () => {
  assert.equal(auditFilesystemConfig(cfg(["-y", "@modelcontextprotocol/server-filesystem@2.5.0", "--read-only", "."])).ok, true);
});
