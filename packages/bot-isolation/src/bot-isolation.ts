/**
 * JunAiKey bot isolation — Klex Bots pattern, native implementation.
 *
 * 查證（2026-12-16）：stagewise-io/klex（Apache-2.0）Klex Bots 可自架、不限模型；
 * bot 程序只碰專屬隔離 data-directory，碰不到宿主其他地方；對外連線
 * （工具／機器／訊息）全走 MCP，接什麼工具才碰得到什麼，per-bot 權限。
 *
 * 本模組把邊界做進架構而非提示詞：
 * - 宿主檔案存取只准 dataDir 內（lexical + realpath 雙檢，擋 ../ 與 symlink 逃逸）
 * - 對外存取只准已宣告的 MCP server + tool，未宣告 fail-closed
 * - 設定只留 env 名稱 metadata，字面密鑰拒絕
 * - 邊界不是核准：高風險工具仍須人類逐項核准
 * 未 vendoring 上游碼、未安裝 Klex、未實跑 bot 程序。
 */
import { Type, type Static } from "@sinclair/typebox";
import { realpathSync } from "node:fs";
import { isAbsolute, relative, resolve, sep } from "node:path";

export const McpServerGrant = Type.Object({
  name: Type.String({ minLength: 1 }),
  tools: Type.Array(Type.String({ minLength: 1 }), { minItems: 1 }),
  /** env 名稱 metadata only，永不放值 */
  envNames: Type.Optional(Type.Array(Type.String({ pattern: "^[A-Z][A-Z0-9_]*$" }))),
  /** server 參數中宣告的路徑，必須落在 dataDir 內 */
  paths: Type.Optional(Type.Array(Type.String())),
});
export type McpServerGrant = Static<typeof McpServerGrant>;

export const BotBoundaryConfig = Type.Object({
  botId: Type.String({ minLength: 1 }),
  dataDir: Type.String({ minLength: 1 }),
  mcpServers: Type.Array(McpServerGrant),
});
export type BotBoundaryConfig = Static<typeof BotBoundaryConfig>;

const HIGH_RISK = /(merge|send|delete|pay|login|publish|upload|transfer|revoke)/i;
const SECRET_LITERAL = /(sk-[A-Za-z0-9]{16,}|ghp_[A-Za-z0-9]{20,}|-----BEGIN|Bearer\s+[A-Za-z0-9._-]{16,})/;
const BROAD_DIRS = new Set(["/", "/home", "/root", "/etc", "/usr", "/var", "C:\\", "C:\\Users"]);

export interface BoundaryAudit { ok: boolean; errors: string[]; warnings: string[] }

function insideDir(dir: string, target: string): boolean {
  const rel = relative(resolve(dir), resolve(target));
  return rel === "" || (!rel.startsWith(".." + sep) && rel !== ".." && !isAbsolute(rel));
}

export function auditBoundary(config: BotBoundaryConfig): BoundaryAudit {
  const errors: string[] = []; const warnings: string[] = [];
  if (!isAbsolute(config.dataDir)) errors.push("dataDir must be absolute");
  if (BROAD_DIRS.has(config.dataDir.replace(/\/+$/, "") || "/")) errors.push("dataDir too broad: dedicated directory required");
  const names = new Set<string>();
  for (const s of config.mcpServers) {
    if (names.has(s.name)) errors.push(`duplicate MCP server: ${s.name}`);
    names.add(s.name);
    if (s.tools.includes("*")) errors.push(`${s.name}: wildcard tool grant forbidden`);
    for (const p of s.paths ?? []) if (!insideDir(config.dataDir, p)) errors.push(`${s.name}: path outside dataDir: ${p}`);
    if (SECRET_LITERAL.test(JSON.stringify(s))) errors.push(`${s.name}: literal secret in config, env names only`);
  }
  if (config.mcpServers.length === 0) warnings.push("no MCP servers: bot can only touch its dataDir");
  return { ok: errors.length === 0, errors, warnings };
}

export class BotBoundary {
  readonly config: BotBoundaryConfig;
  constructor(config: BotBoundaryConfig) {
    const audit = auditBoundary(config);
    if (!audit.ok) throw new Error(`bot boundary invalid: ${audit.errors.join("; ")}`);
    this.config = { ...config, dataDir: resolve(config.dataDir) };
  }

  /** 宿主路徑：只准 dataDir 內；相對路徑以 dataDir 為根。 */
  resolveHostPath(p: string): string {
    const target = isAbsolute(p) ? resolve(p) : resolve(this.config.dataDir, p);
    if (!insideDir(this.config.dataDir, target)) throw new Error(`host access denied outside dataDir: ${p}`);
    return target;
  }

  /** 已存在路徑再驗 realpath，擋 symlink 逃逸。 */
  assertRealPathInside(p: string): string {
    const target = this.resolveHostPath(p);
    const real = realpathSync(target);
    const realDir = realpathSync(this.config.dataDir);
    if (!insideDir(realDir, real)) throw new Error(`symlink escape denied: ${p}`);
    return real;
  }

  authorizeHostAccess(p: string, _mode: "read" | "write"): { allowed: true; path: string } {
    return { allowed: true, path: this.resolveHostPath(p) };
  }

  /** 對外存取：只准已宣告 MCP server+tool；高風險另須人類核准，邊界本身不是核准。 */
  authorizeMcpCall(server: string, tool: string, opts: { humanApproved?: boolean } = {}): { allowed: true; server: string; tool: string } {
    const grant = this.config.mcpServers.find((s) => s.name === server);
    if (!grant) throw new Error(`MCP server not declared: ${server} (fail-closed)`);
    if (!grant.tools.includes(tool)) throw new Error(`tool not granted on ${server}: ${tool} (fail-closed)`);
    if (HIGH_RISK.test(tool) && !opts.humanApproved) throw new Error(`high-risk tool needs human approval: ${server}/${tool}`);
    return { allowed: true, server, tool };
  }

  /** 啟動計畫：cwd=dataDir、env 只列名稱、對外全走 MCP。 */
  planLaunch(): { botId: string; cwd: string; envNames: string[]; mcpServers: string[]; hostAccess: string; outsideAccess: string } {
    return {
      botId: this.config.botId,
      cwd: this.config.dataDir,
      envNames: [...new Set(this.config.mcpServers.flatMap((s) => s.envNames ?? []))],
      mcpServers: this.config.mcpServers.map((s) => s.name),
      hostAccess: "dataDir only",
      outsideAccess: "declared MCP servers only",
    };
  }
}

export function createBotBoundary(config: BotBoundaryConfig): BotBoundary { return new BotBoundary(config); }
