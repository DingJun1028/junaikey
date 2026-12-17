/**
 * JunAiKey · OpenCode 2.6.0 評估／MCP Skills 預設公開閘門
 *
 * 查證來源（2026-12-18）：OpenCode 官方 changelog v2.6.0（2026-12-17）
 * https://opencode.ai/changelog?area=desktop,sdk,core
 * - Desktop 與內嵌 Web UI 捨 Electron/SolidJS，改 Rust on Rune，
 *   啟動不載 Chromium，v2.5.1 自動遷移；beta channel 退場。
 * - 連接的 MCP server 預設公開自身 skills（`<server>:<skill>`），
 *   不必開旗標；版本化 MCP skills 預設可不詢問直接執行。
 * - LiteLLM／Kong gateway／company sign-in 預設開啟；
 *   subagent 預設巢狀深度 1→2。
 * - GUI plugins 實驗性移往 Psychoscript（breaking，舊 Electron
 *   GUI plugins 需更新）；實驗 MCP Apps plugin 尚未移植 Rune。
 *
 * 本模組為 JunAiKey 原生評估實作：不安裝桌面版、不連 OpenCode、
 * 不假造其 API。核心邊界（與上游預設相反）：
 * - MCP skill 被「公開」只代表被看見，不代表可取用：一律先隔離
 *   （quarantined／預設拒絕），人類逐項核准才可使用一次。
 * - 核准綁內容 SHA-256、單次消耗、1 小時逾期；批次與 agent
 *   自核一律拒絕；shell／credential／merge／send／delete／publish／
 *   pay／login 等高風險能力另須 exact「GO」。
 * - skill 描述視為資料、不是指令；密鑰形狀內容拒絕入冊，
 *   稽核只記雜湊。
 * - 評估結論只產建議（adopt-with-gate／defer），不自動安裝、
 *   不改任何設定。
 */
import { createHash } from "node:crypto";
import { Type, type Static } from "@sinclair/typebox";
import { TypeCompiler } from "@sinclair/typebox/compiler";

export const OPENCODE_260 = {
  version: "2.6.0",
  releasedAt: "2026-12-17",
  source: "https://opencode.ai/changelog?area=desktop,sdk,core",
  desktopRuntime: "rust-rune",
  electronRemoved: true,
  chromiumAtLaunch: false,
  mcpSkillsExposedByDefault: true,
  versionedMcpSkillsRunWithoutAsking: true,
  subagentNestingDefault: 2,
  guiPlugins: "psychoscript-experimental-breaking",
  mcpAppsPluginOnRune: false,
} as const;

export const ActorSchema = Type.Object({
  id: Type.String({ minLength: 1 }),
  kind: Type.Union([Type.Literal("agent"), Type.Literal("human")]),
});
export type Actor = Static<typeof ActorSchema>;

export const CapabilitySchema = Type.Union([
  Type.Literal("read"),
  Type.Literal("write"),
  Type.Literal("network"),
  Type.Literal("shell"),
  Type.Literal("credential"),
  Type.Literal("merge"),
  Type.Literal("send"),
  Type.Literal("delete"),
  Type.Literal("publish"),
  Type.Literal("pay"),
  Type.Literal("login"),
]);
export type Capability = Static<typeof CapabilitySchema>;

const HIGH_RISK: ReadonlySet<Capability> = new Set([
  "shell", "credential", "merge", "send", "delete", "publish", "pay", "login",
]);

export const ExposedSkillSchema = Type.Object({
  /** `<server>:<skill>`，上游 2.6.0 命名空間格式。 */
  ref: Type.String({ pattern: "^[a-z0-9][a-z0-9-]*:[a-z0-9][a-z0-9-]*$" }),
  version: Type.Optional(Type.String({ minLength: 1, maxLength: 40 })),
  description: Type.String({ minLength: 1, maxLength: 500 }),
  capabilities: Type.Array(CapabilitySchema, { minItems: 1 }),
});
export type ExposedSkill = Static<typeof ExposedSkillSchema>;

const SkillCheck = TypeCompiler.Compile(ExposedSkillSchema);
const ActorCheck = TypeCompiler.Compile(ActorSchema);

const SECRET_PATTERNS: RegExp[] = [
  /\bsk-[A-Za-z0-9_-]{16,}\b/,
  /\bghp_[A-Za-z0-9]{20,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\b(api[_-]?key|access[_-]?token|password|cookie)\s*[:=]\s*\S+/i,
];

function hashOf(parts: string[]): string {
  return createHash("sha256").update(parts.join("|"), "utf8").digest("hex");
}

export interface SkillRecord extends ExposedSkill {
  contentHash: string;
  /** 公開 ≠ 可用：登記後一律隔離，預設拒絕。 */
  status: "quarantined";
  highRisk: boolean;
}

export interface UseProposal {
  id: string;
  ref: string;
  purpose: string;
  proposedBy: string;
  contentHash: string;
  status: "pending" | "approved" | "consumed" | "rejected";
  approvedBy?: string;
  expiresAt?: string;
}

export interface Evaluation {
  version: string;
  verdict: "adopt-with-gate" | "defer";
  reasons: string[];
  gates: string[];
}

export class OpenCodeEvalGate {
  #skills = new Map<string, SkillRecord>();
  #proposals = new Map<string, UseProposal>();
  #audit: { action: string; hash: string }[] = [];
  #seq = 0;

  #log(action: string, hash: string): void {
    const prev = this.#audit.at(-1)?.hash ?? "genesis";
    this.#audit.push({ action, hash: hashOf([prev, action, hash]) });
  }

  auditTrail(): readonly { action: string; hash: string }[] {
    return [...this.#audit];
  }

  /** 登記被 MCP server 公開的 skill：一律隔離，不因預設公開而放行。 */
  registerExposedSkill(skill: ExposedSkill): SkillRecord {
    if (!SkillCheck.Check(skill)) throw new Error("invalid exposed skill descriptor");
    for (const re of SECRET_PATTERNS) {
      if (re.test(skill.description)) throw new Error("suspected secret rejected in skill description");
    }
    const contentHash = hashOf([
      skill.ref, skill.version ?? "", skill.description,
      [...skill.capabilities].sort().join(","),
    ]);
    const existing = this.#skills.get(skill.ref);
    if (existing && existing.contentHash !== contentHash) {
      // 同名 skill 內容變了（版本漂移）：舊核准不沿用，重新隔離。
      this.#log("skill-drift-requarantine", contentHash);
    }
    const record: SkillRecord = {
      ...skill,
      contentHash,
      status: "quarantined",
      highRisk: skill.capabilities.some((c) => HIGH_RISK.has(c)),
    };
    this.#skills.set(skill.ref, record);
    this.#log("register-quarantined", contentHash);
    return record;
  }

  proposeUse(ref: string, purpose: string, by: Actor): UseProposal {
    if (!ActorCheck.Check(by)) throw new Error("invalid actor");
    const skill = this.#skills.get(ref);
    if (!skill) throw new Error(`unknown skill: ${ref} (not registered = denied)`);
    if (!purpose.trim()) throw new Error("purpose required");
    for (const re of SECRET_PATTERNS) {
      if (re.test(purpose)) throw new Error("suspected secret rejected in purpose");
    }
    const proposal: UseProposal = {
      id: `oc-${++this.#seq}`,
      ref,
      purpose,
      proposedBy: by.id,
      contentHash: hashOf([skill.contentHash, purpose, by.id]),
      status: "pending",
    };
    this.#proposals.set(proposal.id, proposal);
    this.#log("propose-use", proposal.contentHash);
    return proposal;
  }

  approveUse(
    id: string,
    by: Actor,
    opts: { go?: string; now?: Date } = {},
  ): UseProposal {
    if (Array.isArray(id)) throw new Error("batch approval rejected: approve one by one");
    if (!ActorCheck.Check(by) || by.kind !== "human") {
      throw new Error("only a human may approve; agent self-approval rejected");
    }
    const p = this.#proposals.get(id);
    if (!p || p.status !== "pending") throw new Error(`proposal not pending: ${id}`);
    if (p.proposedBy === by.id) throw new Error("proposer may not approve own proposal");
    const skill = this.#skills.get(p.ref);
    if (!skill) throw new Error(`skill deregistered: ${p.ref}`);
    if (skill.highRisk && opts.go !== "GO") {
      throw new Error('high-risk capability requires exact "GO"');
    }
    const now = opts.now ?? new Date();
    p.status = "approved";
    p.approvedBy = by.id;
    p.expiresAt = new Date(now.getTime() + 3600_000).toISOString();
    this.#log("approve-use", p.contentHash);
    return p;
  }

  /** 核准只換一次取用收據；本模組不實際執行 skill。 */
  consumeUse(id: string, now: Date = new Date()): { ref: string; receiptHash: string } {
    const p = this.#proposals.get(id);
    if (!p || p.status !== "approved") throw new Error(`proposal not approved: ${id}`);
    if (p.expiresAt && now.getTime() > Date.parse(p.expiresAt)) {
      p.status = "rejected";
      throw new Error("approval expired (1h)");
    }
    const skill = this.#skills.get(p.ref);
    if (!skill || hashOf([skill.contentHash, p.purpose, p.proposedBy]) !== p.contentHash) {
      throw new Error("skill content drifted since approval; re-propose");
    }
    p.status = "consumed";
    const receiptHash = hashOf([p.contentHash, p.approvedBy ?? "", now.toISOString()]);
    this.#log("consume-use", receiptHash);
    return { ref: p.ref, receiptHash };
  }

  /** 2.6.0 評估結論：桌面可評估，MCP skills 預設公開必須加閘。 */
  evaluate(): Evaluation {
    return {
      version: OPENCODE_260.version,
      verdict: "adopt-with-gate",
      reasons: [
        "Desktop Rust/Rune 取代 Electron、啟動不載 Chromium，值得評估效能與遷移成本",
        "MCP skills 預設公開且版本化 skill 可不詢問執行，與 JunAiKey 逐項核准邊界衝突",
        "GUI plugins 移往 Psychoscript 為 breaking；MCP Apps plugin 尚未移植 Rune",
        "subagent 巢狀預設 2 層，交辦鏈需 loop guard 對照",
      ],
      gates: [
        "公開 skill 一律隔離，逐項核准才取用（本模組）",
        "高風險能力 exact GO；安裝桌面版與改設定由人類親手",
        "實接前先在隔離環境試跑，不接正式憑證",
      ],
    };
  }

  /** 只呈現安裝計畫，不執行、不下載。 */
  installPlan(): { steps: string[]; executed: false } {
    return {
      steps: [
        "人類確認平台需求（macOS 13+ / Windows 10 1803+ / Linux glibc 2.31+）",
        "人類親手安裝 OpenCode 2.6.0 桌面版並確認 v2.5.1 遷移結果",
        "連接 MCP server 前先以本閘門登記其公開 skills",
      ],
      executed: false,
    };
  }
}
