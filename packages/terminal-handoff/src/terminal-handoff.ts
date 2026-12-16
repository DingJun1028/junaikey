import { Type, type Static } from "@sinclair/typebox";
import { Value } from "@sinclair/typebox/value";

/**
 * JunAiKey 共用終端 handoff（Crush 1.0 pattern，原生實作，未 vendoring 上游碼、
 * 未全域安裝 @charmland/crush）。
 *
 * 邊界：
 * - 密碼 / 2FA / OTP / passphrase / token 提示出現時，鍵盤交回人類；agent 停手。
 * - 密鑰不經 agent：人類輸入不進 transcript、不進 audit、不回傳，只記 metadata。
 * - ctrl+t 隨時接手 / 交回；人類持有期間 agent 輸入 fail-closed 拒絕。
 * - 交回 agent 必須由人類明確釋放；逾時不自動交回（fail-closed）。
 * - handoff 不是核准：高風險動作仍走 evidence-gate + 逐項人類核准。
 */

export const OwnerSchema = Type.Union([Type.Literal("agent"), Type.Literal("human")]);
export type Owner = Static<typeof OwnerSchema>;

export const HandoffReasonSchema = Type.Union([
  Type.Literal("password"),
  Type.Literal("two_factor"),
  Type.Literal("otp"),
  Type.Literal("passphrase"),
  Type.Literal("token"),
  Type.Literal("manual_ctrl_t"),
]);
export type HandoffReason = Static<typeof HandoffReasonSchema>;

export interface AuditEntry {
  at: number;
  event: "handoff_to_human" | "return_to_agent" | "agent_input_blocked" | "handoff_timeout";
  reason: HandoffReason;
  owner: Owner;
  // metadata only：永不含人類輸入內容
}

const SECRET_PATTERNS: Array<{ reason: HandoffReason; re: RegExp }> = [
  { reason: "two_factor", re: /\b(2fa|two[- ]factor|authenticator|verification code)\b/i },
  { reason: "otp", re: /\b(otp|one[- ]time (code|password|pin))\b/i },
  { reason: "passphrase", re: /\bpassphrase\b/i },
  { reason: "password", re: /\b(password|passwd|pwd)\b\s*[:：]?/i },
  { reason: "token", re: /\b(api[_ -]?key|access token|auth token|secret key)\b\s*[:：]?/i },
  { reason: "password", re: /(密碼|驗證碼|一次性密碼)\s*[:：]?/ },
];

/** 偵測終端輸出是否為密鑰提示；是則回傳原因，否則 null。 */
export function detectSecretPrompt(output: string): HandoffReason | null {
  for (const { reason, re } of SECRET_PATTERNS) if (re.test(output)) return reason;
  return null;
}

/** 遮罩疑似密鑰片段，供 agent 可見 transcript 使用。 */
export function redactSecrets(text: string): string {
  return text
    .replace(/((?:password|passwd|passphrase|otp|token|api[_ -]?key|密碼|驗證碼)\s*[:：=]\s*)\S+/gi, "$1[REDACTED]")
    .replace(/\b\d{6}\b/g, "[REDACTED-6DIGIT]");
}

export class TerminalHandoff {
  #owner: Owner = "agent";
  #reason: HandoffReason | null = null;
  #since = 0;
  #audit: AuditEntry[] = [];
  #transcript: string[] = [];
  readonly #timeoutMs: number;
  readonly #now: () => number;

  constructor(opts: { timeoutMs?: number; now?: () => number } = {}) {
    this.#timeoutMs = opts.timeoutMs ?? 5 * 60_000;
    this.#now = opts.now ?? Date.now;
  }

  get owner(): Owner { return this.#owner; }
  get reason(): HandoffReason | null { return this.#reason; }
  get audit(): readonly AuditEntry[] { return [...this.#audit]; }
  get transcript(): readonly string[] { return [...this.#transcript]; }

  /** 終端輸出進來：密鑰提示自動交回人類；transcript 一律遮罩。 */
  observeOutput(output: string): { handoff: boolean; reason: HandoffReason | null } {
    this.#transcript.push(redactSecrets(output));
    const reason = detectSecretPrompt(output);
    if (reason && this.#owner === "agent") {
      this.#toHuman(reason);
      return { handoff: true, reason };
    }
    return { handoff: false, reason };
  }

  /** ctrl+t：人類隨時接手；已持有時再按 = 明確交回 agent。 */
  ctrlT(): Owner {
    if (this.#owner === "agent") this.#toHuman("manual_ctrl_t");
    else this.#toAgent();
    return this.#owner;
  }

  /** agent 想輸入：人類持有期間 fail-closed 拒絕。 */
  agentInput(text: string): { ok: boolean; error?: string } {
    if (this.#owner !== "agent") {
      this.#audit.push({ at: this.#now(), event: "agent_input_blocked", reason: this.#reason ?? "manual_ctrl_t", owner: this.#owner });
      return { ok: false, error: "keyboard held by human; agent input blocked" };
    }
    if (detectSecretPrompt(text)) return { ok: false, error: "agent must not type secrets; hand off to human" };
    this.#transcript.push(redactSecrets(text));
    return { ok: true };
  }

  /**
   * 人類輸入：直達終端，不經 agent——本函式不保存、不回傳內容，
   * 只回報「已送出」與長度級距（metadata）。
   */
  humanInput(_secret: string): { ok: boolean; error?: string } {
    if (this.#owner !== "human") return { ok: false, error: "keyboard not held by human" };
    return { ok: true };
  }

  /** 人類明確釋放才交回 agent；逾時只記 audit，不自動交回。 */
  releaseByHuman(): Owner {
    if (this.#owner === "human") this.#toAgent();
    return this.#owner;
  }

  checkTimeout(): boolean {
    if (this.#owner === "human" && this.#now() - this.#since > this.#timeoutMs) {
      this.#audit.push({ at: this.#now(), event: "handoff_timeout", reason: this.#reason ?? "manual_ctrl_t", owner: this.#owner });
      return true; // 仍由人類持有，fail-closed
    }
    return false;
  }

  #toHuman(reason: HandoffReason): void {
    this.#owner = "human";
    this.#reason = reason;
    this.#since = this.#now();
    this.#audit.push({ at: this.#since, event: "handoff_to_human", reason, owner: "human" });
  }

  #toAgent(): void {
    const reason = this.#reason ?? "manual_ctrl_t";
    this.#owner = "agent";
    this.#reason = null;
    this.#audit.push({ at: this.#now(), event: "return_to_agent", reason, owner: "agent" });
  }
}

export const HandoffConfigSchema = Type.Object({
  toggleKey: Type.Literal("ctrl+t"),
  secretPromptsToHuman: Type.Literal(true),
  agentMayTypeSecrets: Type.Literal(false),
  humanInputInTranscript: Type.Literal(false),
  timeoutReturnsToAgent: Type.Literal(false),
});
export type HandoffConfig = Static<typeof HandoffConfigSchema>;

export const JUNAIKEY_HANDOFF_CONFIG: HandoffConfig = {
  toggleKey: "ctrl+t",
  secretPromptsToHuman: true,
  agentMayTypeSecrets: false,
  humanInputInTranscript: false,
  timeoutReturnsToAgent: false,
};

export function assertHandoffConfig(cfg: unknown): HandoffConfig {
  if (!Value.Check(HandoffConfigSchema, cfg)) throw new Error("invalid handoff config: boundary weakened");
  return cfg as HandoffConfig;
}
