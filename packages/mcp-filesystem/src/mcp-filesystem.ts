/**
 * JunAiKey · MCP Filesystem 釘選（唯讀防護）
 *
 * 上游：modelcontextprotocol/servers v2.8.0，
 * @modelcontextprotocol/server-filesystem 2.4.3（npm 已發布）。
 * https://github.com/modelcontextprotocol/servers/releases/tag/v2.8.0
 *
 * 為何必須釘選：
 * - 2.4.3 完成 GHSA-xchx-7969-4mm4 修補：寫入工具以目錄 identity
 *   （非路徑字串）比對 --read-only-dir，拒絕 rename race 把寫入
 *   落進被改名換位的唯讀目錄。
 * - TypeScript servers 由日期版號（2025.x/2026.x）改 semver，
 *   套件管理器把 2.4.3 排在日期版號之下，自動升級永遠不會來；
 *   必須在設定中明確寫 @2.4.3（或更高 semver）。
 *
 * 原則：
 * - 未釘選、@latest、日期版號、<2.4.3 一律 fail-closed 拒絕。
 * - 必須帶唯讀防護：--read-only（全域）或至少一個 --read-only-dir。
 * - 本模組只驗證/產生設定，不全域安裝、不執行 server；
 *   npx 於 MCP client 啟動時才抓釘選版。
 * - 唯讀防護不是核准：寫入仍走 evidence-gate + 逐項核准。
 */
import { Type, type Static } from "@sinclair/typebox";

export const FILESYSTEM_PACKAGE = "@modelcontextprotocol/server-filesystem";
export const FILESYSTEM_PINNED_VERSION = "2.4.3";

export const McpServerConfigSchema = Type.Object({
  command: Type.String({ minLength: 1 }),
  args: Type.Array(Type.String()),
});
export type McpServerConfig = Static<typeof McpServerConfigSchema>;

export interface FilesystemAudit {
  ok: boolean;
  version: string | null;
  readOnly: boolean;
  readOnlyDirs: string[];
  allowedDirs: string[];
  problems: string[];
}

function parseSemver(v: string): [number, number, number] | null {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(v);
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

export function compareSemver(a: string, b: string): number {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) throw new Error(`not semver: ${a} vs ${b}`);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] - pb[i];
  return 0;
}

/** 日期版號（2025.x / 2026.x）陷阱：看似較新，實為未修補舊線。 */
export function isDateVersion(v: string): boolean {
  const p = parseSemver(v);
  return !!p && p[0] >= 2020;
}

export function auditFilesystemConfig(cfg: McpServerConfig): FilesystemAudit {
  const problems: string[] = [];
  const pkgArg = cfg.args.find((a) => a.startsWith(FILESYSTEM_PACKAGE));
  let version: string | null = null;
  if (!pkgArg) {
    problems.push("missing @modelcontextprotocol/server-filesystem arg");
  } else if (pkgArg === FILESYSTEM_PACKAGE) {
    problems.push("unpinned: must pin @2.4.3 explicitly (auto-upgrade will not come)");
  } else {
    version = pkgArg.slice(FILESYSTEM_PACKAGE.length + 1);
    if (version === "latest" || version === "") {
      problems.push("unpinned @latest: must pin @2.4.3 explicitly");
      version = null;
    } else if (isDateVersion(version)) {
      problems.push(`date version ${version}: pre-semver line, not offered 2.4.3; pin explicitly`);
    } else if (!parseSemver(version)) {
      problems.push(`unparseable version: ${version}`);
    } else if (compareSemver(version, FILESYSTEM_PINNED_VERSION) < 0) {
      problems.push(`version ${version} < 2.4.3: read-only-dir rename race unpatched (GHSA-xchx-7969-4mm4)`);
    }
  }
  const readOnly = cfg.args.includes("--read-only");
  const readOnlyDirs: string[] = [];
  const allowedDirs: string[] = [];
  for (let i = 0; i < cfg.args.length; i++) {
    const a = cfg.args[i];
    if (a === "--read-only-dir") {
      if (cfg.args[i + 1]) readOnlyDirs.push(cfg.args[++i]);
      else problems.push("--read-only-dir without path");
    } else if (a === "--read-only" || a === "-y" || a.startsWith(FILESYSTEM_PACKAGE)) {
      continue;
    } else if (!a.startsWith("-")) {
      allowedDirs.push(a);
    }
  }
  if (!readOnly && readOnlyDirs.length === 0) {
    problems.push("no read-only protection: add --read-only or --read-only-dir <path>");
  }
  if (allowedDirs.length === 0 && readOnlyDirs.length === 0) {
    problems.push("no allowed directory given");
  }
  return { ok: problems.length === 0, version, readOnly, readOnlyDirs, allowedDirs, problems };
}

export function assertFilesystemPin(cfg: McpServerConfig): FilesystemAudit {
  const audit = auditFilesystemConfig(cfg);
  if (!audit.ok) throw new Error(`mcp-filesystem pin rejected: ${audit.problems.join("; ")}`);
  return audit;
}

export function buildFilesystemServerConfig(
  allowedDirs: string[],
  readOnlyDirs: string[] = [],
): McpServerConfig {
  if (allowedDirs.length === 0 && readOnlyDirs.length === 0) {
    throw new Error("at least one allowed or read-only directory required");
  }
  const args = ["-y", `${FILESYSTEM_PACKAGE}@${FILESYSTEM_PINNED_VERSION}`];
  if (readOnlyDirs.length === 0) args.push("--read-only");
  for (const d of readOnlyDirs) args.push("--read-only-dir", d);
  args.push(...allowedDirs);
  const cfg = { command: "npx", args };
  assertFilesystemPin(cfg);
  return cfg;
}
