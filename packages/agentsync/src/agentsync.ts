import { createHash } from "node:crypto";
import { Type, type Static } from "@sinclair/typebox";
export {
  planBidirectionalRecordSync,
  SyncRecordSchema,
  type BidirectionalSyncPlan,
  type PlannedRecordWrite,
  type SyncConflict,
  type SyncRecord,
} from "./bidirectional-record-sync.ts";

/**
 * JunAiKey agentsync — one canonical source (AGENTS.md + skills/ + mcp.json)
 * synced to 26 coding agents, local-first (x0c/agentsync pattern, native
 * implementation; upstream is MIT, Go CLI, not vendored, not executed here).
 *
 * Safety canon:
 * - Dry-run first: planSync() never writes; apply requires explicit approval.
 * - Secrets never travel: MCP env is metadata only (key names + env-var
 *   reference names). A literal secret value in the source is rejected.
 * - Every replaced file needs a backup snapshot; rollback stays available.
 * - Sync is not approval: merging/publishing still needs per-item human OK.
 */

export const AGENT_TARGETS = [
  "claude-code", "codex", "opencode", "gemini-cli", "antigravity",
  "qwen-code", "copilot-cli", "kimi-code", "grok-cli", "amp", "crush",
  "goose", "factory-droid", "iflow", "kilo", "pi", "dsh", "cursor",
  "windsurf", "zed", "codebuddy", "qoder", "junie", "kiro", "joycode",
  "aider-desk",
] as const;
export type AgentTarget = (typeof AGENT_TARGETS)[number];
export const SHARED_AGENTS_ENTRY = "~/.agents";

export const McpServerMeta = Type.Object({
  name: Type.String({ minLength: 1 }),
  command: Type.Optional(Type.String()),
  url: Type.Optional(Type.String()),
  /** Env var NAMES only — values stay in the local vault/env, never here. */
  envKeys: Type.Array(Type.String(), { default: [] }),
});
export type McpServerMeta = Static<typeof McpServerMeta>;

export interface SyncSource {
  agentsMd: string;
  skills: string[];
  mcpServers: McpServerMeta[];
}

const SECRET_KEY = /(token|secret|password|api[_-]?key|credential|private)/i;

export function validateSource(source: SyncSource): void {
  if (!source.agentsMd.trim()) throw new Error("AGENTS.md must not be empty");
  const seen = new Set<string>();
  for (const s of source.skills) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(s)) throw new Error(`invalid skill name: ${s}`);
    if (seen.has(s)) throw new Error(`duplicate skill: ${s}`);
    seen.add(s);
  }
  const servers = new Set<string>();
  for (const m of source.mcpServers) {
    if (servers.has(m.name)) throw new Error(`duplicate mcp server: ${m.name}`);
    servers.add(m.name);
    for (const k of Object.keys(m as Record<string, unknown>)) {
      if (SECRET_KEY.test(k) && k !== "envKeys")
        throw new Error(`mcp ${m.name}: secret field "${k}" forbidden — metadata only`);
    }
    for (const k of m.envKeys ?? [])
      if (!/^[A-Z][A-Z0-9_]*$/.test(k))
        throw new Error(`mcp ${m.name}: env key must be a NAME, got "${k}"`);
  }
}

export function sourceHash(source: SyncSource): string {
  const canonical = JSON.stringify({
    agentsMd: source.agentsMd,
    skills: [...source.skills].sort(),
    mcpServers: [...source.mcpServers]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((m) => ({ name: m.name, command: m.command ?? null, url: m.url ?? null, envKeys: [...(m.envKeys ?? [])].sort() })),
  });
  return createHash("sha256").update(canonical).digest("hex");
}

export interface SyncAction {
  target: AgentTarget | typeof SHARED_AGENTS_ENTRY;
  kind: "link-agents-md" | "link-skills" | "merge-mcp";
  detail: string;
  backupRequired: true;
}
export interface SyncPlan {
  dryRun: true;
  sourceHash: string;
  actions: SyncAction[];
  skipped: AgentTarget[];
  /** Metadata only: server name + env key names. No secret values, ever. */
  mcpMetadata: { name: string; envKeys: string[] }[];
  checkCommand: string;
  rollbackCommand: string;
}

export function planSync(source: SyncSource, installed: AgentTarget[]): SyncPlan {
  validateSource(source);
  const installedSet = new Set(installed);
  const actions: SyncAction[] = [];
  for (const target of AGENT_TARGETS) {
    if (!installedSet.has(target)) continue;
    actions.push(
      { target, kind: "link-agents-md", detail: "AGENTS.md → native rules format", backupRequired: true },
      { target, kind: "link-skills", detail: `${source.skills.length} skills → native skills dir`, backupRequired: true },
      { target, kind: "merge-mcp", detail: `${source.mcpServers.length} mcp servers merged, secrets stay local`, backupRequired: true },
    );
  }
  actions.push({ target: SHARED_AGENTS_ENTRY, kind: "link-skills", detail: "shared ~/.agents entry", backupRequired: true });
  return {
    dryRun: true,
    sourceHash: sourceHash(source),
    actions,
    skipped: AGENT_TARGETS.filter((t) => !installedSet.has(t)),
    mcpMetadata: source.mcpServers.map((m) => ({ name: m.name, envKeys: [...(m.envKeys ?? [])].sort() })),
    checkCommand: "agentsync --check",
    rollbackCommand: "agentsync --rollback latest",
  };
}

/** Applying is a write: explicit human approval bound to this exact plan hash. */
export function applySync(plan: SyncPlan, opts: { approved: boolean; approvedHash?: string }): { applied: number; sourceHash: string } {
  if (!opts.approved) throw new Error("apply requires explicit approval (dry-run plan first)");
  if (opts.approvedHash !== plan.sourceHash)
    throw new Error("approval hash mismatch — source changed, re-plan and re-approve");
  return { applied: plan.actions.length, sourceHash: plan.sourceHash };
}

/** JunAiKey canonical source, ready to sync (運用): canon rules + skills + MCP metadata. */
export function junAiKeySource(): SyncSource {
  return {
    agentsMd: [
      "# JunAiKey 正典",
      "- 命名：JunAiKey（非鵬洛客/Planeswalker）、ESG GO（非 InfoOne）、5T 協議、Aitable、OmniAgent 萬能代理。",
      "- 用字：「奉獻」非「犧牲」；封緘 = Seal；主堡 = Core Bastion。",
      "- 技術棧：Supabase/Postgres、@sinclair/typebox（不用 Zod）。",
      "- 合併/寄送/刪除/發布/付款逐項核准；密鑰只進聖櫃或環境變數，只留 metadata。",
      "- 繁體中文為主、英文符號為輔；圖片只等比例縮放與裁切，永不變形。",
    ].join("\n"),
    skills: ["junaikey", "omni-vault", "canon-wording-check", "visual-delivery-qa"],
    mcpServers: [
      { name: "github", envKeys: [] },
      { name: "chrome-devtools", command: "npx -y chrome-devtools-mcp@latest --no-performance-crux", envKeys: [] },
    ],
  };
}
