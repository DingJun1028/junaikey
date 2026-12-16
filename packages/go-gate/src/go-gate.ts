/**
 * JunAiKey · GO gate（AOS 啟發，原生實作）
 *
 * 查證（2026-12-17）：hybridlabor-api/aos（AOS²，npm
 * @hybridlabor-api/aos）把同一套 skills 裝進九個 harness；
 * PreToolUse hook（Claude Code/Antigravity/Codex/OpenCode）
 * 擋 git push、npm publish、npm version、recursive rm
 * （新版另含 gh pr merge、gh release create、git reset --hard、
 * git clean -f），直到人類上一則訊息恰為字面「GO」。
 * 計畫/規格檔裡寫的指令不是核准；subagent 不繼承 GO；
 * 被擋指令不得無新 GO 重試；hook 是規則子集，沉默不是許可。
 * 安裝器有 --dry-run 先看會改什麼。官方：
 * https://github.com/hybridlabor-api/aos
 *
 * JunAiKey 原生版：不 vendoring 上游碼、不安裝 AOS。
 * - 受守指令需人類訊息恰為 GO（trim 後全字串相等，大小寫敏感）
 *   才放行；「GO 繼續」「go」「核准」都不算。
 * - GO 單次消耗：放行一條受守指令後即失效，下一條需新 GO。
 * - subagent / plan / tool-result 來源的 GO 一律不算（不繼承）。
 * - dry-run：只預覽判定與將執行指令，永不放行、永不消耗 GO。
 * - fail-closed：訊息缺失、來源不明、指令無法解析一律 deny。
 * - GO 不是逐項核准的替代：merge/send/delete/publish/pay/
 *   login/credential 仍須 DingJun 逐項核准（見 evidence-gate）。
 * TypeBox，不用 Zod。
 */
import { Type, type Static } from "@sinclair/typebox";

export const GO_TOKEN = "GO";

/** 受守指令類別（離開機器 / 難回復者）。 */
export const GUARDED_KINDS = [
  "git-push",
  "npm-publish",
  "npm-version",
  "gh-pr-merge",
  "gh-release-create",
  "git-reset-hard",
  "git-clean-force",
  "rm-recursive",
] as const;
export type GuardedKind = (typeof GUARDED_KINDS)[number];

const PATTERNS: { kind: GuardedKind; re: RegExp }[] = [
  { kind: "git-push", re: /(?:^|[;&|]\s*)git\s+push\b/i },
  { kind: "npm-publish", re: /(?:^|[;&|]\s*)npm\s+publish\b/i },
  { kind: "npm-version", re: /(?:^|[;&|]\s*)npm\s+version\b/i },
  { kind: "gh-pr-merge", re: /(?:^|[;&|]\s*)gh\s+pr\s+merge\b/i },
  { kind: "gh-release-create", re: /(?:^|[;&|]\s*)gh\s+release\s+create\b/i },
  { kind: "git-reset-hard", re: /(?:^|[;&|]\s*)git\s+reset\s+--hard\b/i },
  { kind: "git-clean-force", re: /(?:^|[;&|]\s*)git\s+clean\s+-\w*f/i },
  { kind: "rm-recursive", re: /(?:^|[;&|]\s*)rm\s+(-\w*[rR]\w*|--recursive)\b/i },
];

/** 分類指令；非受守回 null，空/非字串回 "unparseable"。 */
export function classifyCommand(command: unknown): GuardedKind | null | "unparseable" {
  if (typeof command !== "string" || command.trim() === "") return "unparseable";
  for (const { kind, re } of PATTERNS) if (re.test(command)) return kind;
  return null;
}

export const HumanMessageSchema = Type.Object({
  text: Type.String(),
  /** 只有人類本人訊息算數；subagent/plan/tool 不繼承 GO。 */
  source: Type.Union([
    Type.Literal("human"),
    Type.Literal("subagent"),
    Type.Literal("plan-file"),
    Type.Literal("tool-result"),
    Type.Literal("unknown"),
  ]),
});
export type HumanMessage = Static<typeof HumanMessageSchema>;

/** 恰為 GO：人類來源、trim 後全字串相等、大小寫敏感。 */
export function isGoMessage(msg: HumanMessage | null | undefined): boolean {
  return !!msg && msg.source === "human" && msg.text.trim() === GO_TOKEN;
}

export type GateDecision = {
  decision: "allow" | "deny" | "not-guarded";
  kind: GuardedKind | null;
  reason: string;
  dryRun: boolean;
  /** dry-run 預覽：將執行什麼、還缺什麼。 */
  preview?: string;
};

/**
 * 判定一條指令。lastHumanMessage 為人類上一則訊息；
 * dryRun=true 只預覽、永不 allow。
 */
export function evaluateGate(input: {
  command: unknown;
  lastHumanMessage?: HumanMessage | null;
  dryRun?: boolean;
}): GateDecision {
  const dryRun = input.dryRun === true;
  const kind = classifyCommand(input.command);
  if (kind === "unparseable") {
    return { decision: "deny", kind: null, reason: "unparseable_command_fail_closed", dryRun };
  }
  if (kind === null) {
    return { decision: "not-guarded", kind: null, reason: "not_a_guarded_command", dryRun };
  }
  const preview = `受守指令 ${kind}：${String(input.command).trim()}`;
  if (dryRun) {
    return {
      decision: "deny",
      kind,
      reason: isGoMessage(input.lastHumanMessage) ? "dry_run_preview_would_allow" : "dry_run_preview_needs_go",
      dryRun,
      preview,
    };
  }
  if (!input.lastHumanMessage) {
    return { decision: "deny", kind, reason: "no_human_message_fail_closed", dryRun, preview };
  }
  if (input.lastHumanMessage.source !== "human") {
    return { decision: "deny", kind, reason: "go_not_inherited_from_non_human", dryRun, preview };
  }
  if (!isGoMessage(input.lastHumanMessage)) {
    return { decision: "deny", kind, reason: "last_human_message_is_not_exactly_go", dryRun, preview };
  }
  return { decision: "allow", kind, reason: "human_message_exactly_go", dryRun, preview };
}

/**
 * 有狀態閘門：GO 單次消耗。收到人類恰為 GO 的訊息後，
 * 下一條受守指令放行並消耗；任何其他人類訊息關閉閘門。
 * dry-run 不消耗。被擋後無新 GO 不得重試（重試仍 deny）。
 */
export class GoGate {
  #open = false;
  #consumed = 0;
  #denied = 0;

  observe(msg: HumanMessage): void {
    if (msg.source !== "human") return; // 不繼承、不關閉
    this.#open = msg.text.trim() === GO_TOKEN;
  }

  get isOpen(): boolean {
    return this.#open;
  }
  get stats(): { consumed: number; denied: number } {
    return { consumed: this.#consumed, denied: this.#denied };
  }

  check(command: unknown, opts: { dryRun?: boolean } = {}): GateDecision {
    const kind = classifyCommand(command);
    const dryRun = opts.dryRun === true;
    if (kind === "unparseable") {
      if (!dryRun) this.#denied++;
      return { decision: "deny", kind: null, reason: "unparseable_command_fail_closed", dryRun };
    }
    if (kind === null) {
      return { decision: "not-guarded", kind: null, reason: "not_a_guarded_command", dryRun };
    }
    const preview = `受守指令 ${kind}：${String(command).trim()}`;
    if (dryRun) {
      return {
        decision: "deny",
        kind,
        reason: this.#open ? "dry_run_preview_would_allow" : "dry_run_preview_needs_go",
        dryRun,
        preview,
      };
    }
    if (!this.#open) {
      this.#denied++;
      return { decision: "deny", kind, reason: "gate_closed_needs_exactly_go", dryRun, preview };
    }
    this.#open = false; // 單次消耗
    this.#consumed++;
    return { decision: "allow", kind, reason: "human_message_exactly_go_consumed", dryRun, preview };
  }
}

/** dry-run 安裝/啟用預覽：列出將守護的指令，不改任何設定。 */
export function dryRunPreview(commands: string[]): GateDecision[] {
  return commands.map((command) => evaluateGate({ command, dryRun: true }));
}
