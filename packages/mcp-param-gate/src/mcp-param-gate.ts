/**
 * JunAiKey · MCP 參數級權限核准門
 *
 * 查證（2026-12-18）：Claude Code v2.1.352（2026-12-17）settings
 * 支援對單一 MCP 工具參數設 deny/ask，如
 * `mcp__github__create_pull_request(repo:acme*)`。
 * 上游未公開：多參數組合、萬用字元完整語法、--disallowedTools
 * 是否適用。本模組只借用「參數級收窄」模式，原生實作，不假造
 * 上游完整語意。
 *
 * JunAiKey 邊界：
 * - deny > ask > allow；無規則命中時，寫入類工具預設 ask，
 *   唯讀工具預設 allow（fail-closed 於寫入）。
 * - ask = 人類逐項核准：綁呼叫內容 SHA-256、單次消耗、1 小時
 *   逾期；agent 自核、批次核准一律拒絕。
 * - 合併/刪除/寄送/付款/登入/密鑰類工具永遠 deny（不可用
 *   allow 規則放行），與逐項核准紀律一致：這類動作不走 MCP
 *   自動路徑。
 * - 參數值含密鑰形狀時拒絕評估並遮蔽稽核（只記雜湊）。
 */
import { createHash } from "node:crypto";
import { Type, type Static } from "@sinclair/typebox";
import { TypeCompiler } from "@sinclair/typebox/compiler";

export const CLAUDE_CODE_MCP_PARAM = {
  version: "2.1.352",
  releasedAt: "2026-12-17",
  source: "https://github.com/anthropics/claude-code/releases/tag/v2.1.352",
  example: "mcp__github__create_pull_request(repo:acme*)",
  documented: ["settings deny/ask on one MCP tool parameter"],
  undocumented: ["multi-parameter combination", "full wildcard syntax", "--disallowedTools applicability"],
} as const;

export const ActorSchema = Type.Object({
  id: Type.String({ minLength: 1 }),
  kind: Type.Union([Type.Literal("agent"), Type.Literal("human")]),
});
export type Actor = Static<typeof ActorSchema>;

export const DecisionSchema = Type.Union([
  Type.Literal("allow"), Type.Literal("ask"), Type.Literal("deny"),
]);
export type Decision = Static<typeof DecisionSchema>;

export interface ParamRule {
  decision: Decision;
  /** mcp__<server>__<tool> */
  tool: string;
  /** 單一參數名；省略 = 整工具規則 */
  param?: string;
  /** 萬用字元 * 圖樣（僅支援 *，其餘字面比對） */
  pattern?: string;
}

const RULE_RE = /^(mcp__[a-z0-9-]+__[a-z0-9_]+)(?:\(([a-zA-Z_][a-zA-Z0-9_]*):([^)]*)\))?$/;

export function parseRule(text: string, decision: Decision): ParamRule {
  const m = RULE_RE.exec(text.trim());
  if (!m) throw new Error(`invalid MCP param rule: ${text}`);
  return { decision, tool: m[1], param: m[2], pattern: m[3] };
}

export function formatRule(rule: ParamRule): string {
  return rule.param ? `${rule.tool}(${rule.param}:${rule.pattern ?? "*"})` : rule.tool;
}

function globMatch(pattern: string, value: string): boolean {
  const esc = pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
  return new RegExp(`^${esc}$`).test(value);
}

const ALWAYS_DENY = /(merge|delete|remove|send|pay|charge|login|credential|secret|token)/i;
const WRITE_HINT = /(create|update|edit|write|push|comment|close|open|add|set|upload|publish)/i;
const SECRET_SHAPE = /(sk-[A-Za-z0-9]{16,}|ghp_[A-Za-z0-9]{20,}|pat_[A-Za-z0-9]{16,}|Bearer\s+[A-Za-z0-9._-]{16,})/;

export interface ToolCall {
  tool: string;
  params: Record<string, unknown>;
}

export interface Evaluation {
  decision: Decision;
  reason: string;
  matchedRule?: string;
  callHash: string;
}

function hashCall(call: ToolCall): string {
  const canonical = JSON.stringify(call, Object.keys(call).sort());
  const sortedParams = Object.fromEntries(Object.entries(call.params).sort(([a], [b]) => a.localeCompare(b)));
  return createHash("sha256").update(JSON.stringify({ tool: call.tool, params: sortedParams })).digest("hex");
}

export class McpParamGate {
  private rules: ParamRule[] = [];
  private approvals = new Map<string, { expiresAt: number; used: boolean }>();
  private auditLog: Array<{ tool: string; decision: Decision; callHash: string }> = [];

  constructor(rules: ParamRule[] = []) { this.rules = [...rules]; }

  addRule(rule: ParamRule): void { this.rules.push(rule); }

  evaluate(call: ToolCall): Evaluation {
    const callHash = hashCall(call);
    const paramText = JSON.stringify(call.params);
    let result: Evaluation;
    if (SECRET_SHAPE.test(paramText)) {
      result = { decision: "deny", reason: "secret-shaped parameter refused", callHash };
    } else if (ALWAYS_DENY.test(call.tool)) {
      result = { decision: "deny", reason: "high-risk tool class never auto-runs via MCP", callHash };
    } else {
      const matched = this.rules.filter((r) => {
        if (r.tool !== call.tool) return false;
        if (!r.param) return true;
        const v = call.params[r.param];
        return typeof v === "string" && globMatch(r.pattern ?? "*", v);
      });
      const pick = (d: Decision) => matched.find((r) => r.decision === d);
      const hit = pick("deny") ?? pick("ask") ?? pick("allow");
      if (hit) {
        result = { decision: hit.decision, reason: `matched ${hit.decision} rule`, matchedRule: formatRule(hit), callHash };
      } else if (WRITE_HINT.test(call.tool)) {
        result = { decision: "ask", reason: "write tool default: per-item human approval", callHash };
      } else {
        result = { decision: "allow", reason: "read tool default", callHash };
      }
    }
    this.auditLog.push({ tool: call.tool, decision: result.decision, callHash });
    return result;
  }

  /** ask 決策的人類逐項核准：綁雜湊、單次、1 小時。 */
  approve(call: ToolCall, actor: Actor): void {
    if (Array.isArray(call)) throw new Error("batch approval rejected");
    if (actor.kind !== "human") throw new Error("only a human can approve");
    const ev = this.evaluate(call);
    if (ev.decision !== "ask") throw new Error(`cannot approve decision=${ev.decision}`);
    this.approvals.set(ev.callHash, { expiresAt: Date.now() + 3600_000, used: false });
  }

  /** 執行前檢查：allow 直接過；ask 須有未用未逾期核准並消耗。 */
  authorize(call: ToolCall): boolean {
    const ev = this.evaluate(call);
    if (ev.decision === "allow") return true;
    if (ev.decision === "deny") return false;
    const a = this.approvals.get(ev.callHash);
    if (!a || a.used || Date.now() > a.expiresAt) return false;
    a.used = true;
    return true;
  }

  audit(): ReadonlyArray<{ tool: string; decision: Decision; callHash: string }> {
    return [...this.auditLog];
  }
}

/** DingJun 預設 settings 片段：自有 repo 開 PR 逐項 ask、他人 deny。 */
export function dingjunSettings(owner = "DingJun1028"): {
  permissions: { allow: string[]; ask: string[]; deny: string[] };
} {
  return {
    permissions: {
      allow: ["mcp__github__get_issue", "mcp__github__list_issues", "mcp__github__search_code"],
      ask: [
        `mcp__github__create_pull_request(repo:${owner}/*)`,
        `mcp__github__create_issue(repo:${owner}/*)`,
        "mcp__github__create_pull_request",
      ],
      deny: [
        "mcp__github__merge_pull_request",
        "mcp__github__delete_file",
      ],
    },
  };
}
