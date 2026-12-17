/**
 * JunAiKey · Master Key 協調層（萬能元鑰模組互通串聯，2026-12-17）
 *
 * 串聯既有模組（main 6f27e3f 已合併者，API 逐一讀源確認）：
 * - hydra-research：HydraResearchSession.board / read() 的 finding、
 *   synthesis 訊息（kind/citations/hash）作為研究證據來源。
 * - evidence-gate：createRun(spec,args,now) / decide(run,spec,evidence,
 *   humanApproval,now) / verify(decision,tool,args,now)；ALLOW 綁
 *   tool+args SHA-256、TTL、fail-closed，人類核准綁同一 argsHash。
 * - go-gate：GoGate.observe({text,source}) / check(command)；人類訊息
 *   恰為「GO」、單次消耗、subagent/plan/tool 不繼承。
 * - personal-vault：PersonalVault.proposeCreate(actor,category,data)
 *   回 {id,hash}；只建 metadata 登記「提案」，套用仍須人類在聖櫃
 *   approveAndApply 逐項核准，本層不代核、不代套用。
 *
 * 依 repo 既有慣例（personal-vault D3 對齊先例）：套件獨立、不跨
 * 套件 import，以結構介面（port）注入真實模組實例/函式；README 附
 * 真實接線範例。skill-memory（#88，main 6f27e3f 已合併）同以
 * SkillMemoryPort 選配 adapter 注入（store.get(slug)+isTrusted(entry)）；
 * 未經人類 grantTrust 的記憶一律只作資料（data-only），永遠不能
 * 替代證據、逐項核准或 GO。
 *
 * 安全邊界（正典）：
 * - shell/merge/send/delete 預設拒絕：證據 ALLOW＋人類逐項核准
 *   （綁 argsHash）＋exact「GO」（單次消耗）三門全過才 authorized；
 *   本層本身不執行 shell、不合併、不寄送、不刪除，只回授權裁決，
 *   執行端仍須在動作前以同一 tool+params 呼叫 evidence-gate verify。
 * - 密鑰值拒絕進入任何提案/訊息/登記資料：遞迴掃描疑似密鑰樣式
 *   與禁止欄位，命中即拒（不靜默丟棄）；聖櫃只收 metadata 參照。
 * - 稽核只記動作/裁決/雜湊/時間，不記內容值。TypeBox，不用 Zod。
 */
import { createHash, randomUUID } from "node:crypto";
import { Type, type Static } from "@sinclair/typebox";
import { TypeCompiler } from "@sinclair/typebox/compiler";

// ------------------------------------------------------------- schemas

export const ActionKindSchema = Type.Union([
  Type.Literal("shell"),
  Type.Literal("merge"),
  Type.Literal("send"),
  Type.Literal("delete"),
  Type.Literal("other"),
]);
export type ActionKind = Static<typeof ActionKindSchema>;

/** 預設拒絕、須逐項核准＋exact GO 的高風險類別。 */
export const HIGH_RISK_KINDS: readonly ActionKind[] = [
  "shell",
  "merge",
  "send",
  "delete",
];

export const HydraMessageSchema = Type.Object({
  id: Type.String({ minLength: 1 }),
  kind: Type.Union([
    Type.Literal("plan"),
    Type.Literal("finding"),
    Type.Literal("challenge"),
    Type.Literal("synthesis"),
  ]),
  citations: Type.Array(Type.String({ minLength: 1 })),
  hash: Type.String({ minLength: 1 }),
});
export type HydraMessage = Static<typeof HydraMessageSchema>;

export const VaultEntryInputSchema = Type.Object({
  category: Type.Union([
    Type.Literal("document"),
    Type.Literal("certificate"),
    Type.Literal("program"),
    Type.Literal("api"),
    Type.Literal("password"),
  ]),
  name: Type.String({ minLength: 1 }),
  sourceRef: Type.String({ minLength: 1 }),
  status: Type.Optional(
    Type.Union([
      Type.Literal("使用中"),
      Type.Literal("待輪換"),
      Type.Literal("已封存"),
      Type.Literal("已撤銷"),
    ]),
  ),
  tags: Type.Optional(Type.Array(Type.String())),
});
export type VaultEntryInput = Static<typeof VaultEntryInputSchema> &
  Record<string, unknown>;

export const PrepareInputSchema = Type.Object({
  kind: ActionKindSchema,
  tool: Type.String({ minLength: 1 }),
  params: Type.Record(Type.String(), Type.Unknown()),
  hydraMessages: Type.Array(HydraMessageSchema, { minItems: 1 }),
  vaultEntry: Type.Optional(VaultEntryInputSchema),
  skillId: Type.Optional(Type.String({ minLength: 1 })),
});
export type PrepareInput = Static<typeof PrepareInputSchema>;

const prepareCheck = TypeCompiler.Compile(PrepareInputSchema);

// ------------------------------------------------- ports（結構對齊真實 API）

/** evidence-gate GuardrailSpec / EvidenceItem / HumanApproval 形狀。 */
export interface GuardrailSpec {
  id: string;
  revision: string;
  tool: string;
  category?: string;
  checks: {
    id: string;
    pass: string;
    block: string;
    unknown: string;
    evidenceFields: string[];
  }[];
  ttlSeconds?: number;
}
export interface EvidenceItem {
  checkId: string;
  verdict: "PASS" | "BLOCKED" | "UNKNOWN";
  evidence: Record<string, unknown>;
}
export interface HumanApproval {
  approver: string;
  approvedAt: string;
  argsHash: string;
}
export interface GateRunLike {
  runId: string;
  argsHash: string;
  expiresAt: string;
  requiresHumanApproval: boolean;
}
export interface GateDecisionLike {
  decision: "ALLOW" | "DENY";
  reasons: readonly string[];
  argsHash: string;
  expiresAt: string;
}
/** 對齊 evidence-gate 的 createRun/decide/verify 匯出函式。 */
export interface EvidenceGatePort {
  createRun(spec: GuardrailSpec, args: unknown, now?: Date): GateRunLike;
  decide(
    run: GateRunLike,
    spec: GuardrailSpec,
    evidence: EvidenceItem[],
    humanApproval?: HumanApproval,
    now?: Date,
  ): GateDecisionLike;
  verify(
    decision: GateDecisionLike,
    tool: string,
    args: unknown,
    now?: Date,
  ): { allowed: boolean; reasons: string[] };
}

/** 對齊 go-gate GoGate 實例（observe/check）。 */
export interface GoGatePort {
  observe(msg: { text: string; source: string }): void;
  check(
    command: unknown,
    opts?: { dryRun?: boolean },
  ): { decision: string; kind: string | null; reason: string };
}

/** 對齊 personal-vault PersonalVault.proposeCreate（只建提案）。 */
export interface VaultPort {
  proposeCreate(
    actor: { type: "human" | "ai"; id: string },
    category: VaultEntryInput["category"],
    data: Record<string, unknown>,
  ): { id: string; hash: string };
}

/**
 * skill-memory（#88）選配 adapter 介面：以真實 API
 * createSkillMemoryStore().get(slug) + isTrusted(entry) 實作，
 * level 可帶 entry.origin。信任結果只作資料註記；
 * approvedByHuman 非 true 時 treatedAs 恆為 "data-only"，
 * 不影響任何裁決門檻。
 */
export interface SkillMemoryPort {
  trust(
    skillId: string,
  ): Promise<{ level: string; approvedByHuman: boolean }> | {
    level: string;
    approvedByHuman: boolean;
  };
}

export interface MasterKeyDeps {
  evidenceGate: EvidenceGatePort;
  /** 高風險類別必填；缺席時高風險一律 fail-closed 拒絕。 */
  goGate?: GoGatePort;
  /** 有 vaultEntry 登記需求時必填；缺席則拒絕登記（不假造成功）。 */
  vault?: VaultPort;
  skillMemory?: SkillMemoryPort;
  now?: () => number;
}

// ------------------------------------------------------------- secret scan

const SECRET_RE =
  /(sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sb_secret_|sbp_[A-Za-z0-9]{16,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.|(?:api[_-]?key|password|secret|token)\s*[:=]\s*\S{8,})/i;
const FORBIDDEN_KEY =
  /^(api[_-]?key|password|passwd|secret|token|credential|private[_-]?key|id[_-]?number|card[_-]?number)$/i;

/** 密鑰值拒絕進入提案/訊息板/登記資料（遞迴，命中即拋）。 */
export function assertNoSecret(value: unknown, path = "$"): void {
  if (typeof value === "string") {
    if (SECRET_RE.test(value))
      throw new Error(`疑似密鑰值拒絕進入提案: ${path}`);
    return;
  }
  if (Array.isArray(value))
    return value.forEach((v, i) => assertNoSecret(v, `${path}[${i}]`));
  if (value && typeof value === "object")
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (FORBIDDEN_KEY.test(k))
        throw new Error(`禁止欄位拒絕（metadata only）: ${path}.${k}`);
      assertNoSecret(v, `${path}.${k}`);
    }
}

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

// ------------------------------------------------------------- coordinator

export interface PreparedCoordination {
  id: string;
  kind: ActionKind;
  tool: string;
  /** 人類逐項核准須綁定的 evidence-gate argsHash。 */
  argsHash: string;
  expiresAt: string;
  requiresHumanApproval: boolean;
  requiresGo: boolean;
  citations: string[];
  skillTrust?: { level: string; treatedAs: "data-only" | "human-approved" };
}

export interface CoordinationResult {
  status: "pending-human" | "denied" | "authorized";
  reasons: string[];
  argsHash: string;
  /** 聖櫃 metadata 登記提案（未套用；人類在聖櫃逐項核准才生效）。 */
  vaultProposal?: { id: string; hash: string };
  skillTrust?: PreparedCoordination["skillTrust"];
}

interface StoredPrepared {
  prepared: PreparedCoordination;
  input: PrepareInput;
  spec: GuardrailSpec;
  run: GateRunLike;
  evidence: EvidenceItem[];
  args: unknown;
  used: boolean;
}

export interface AuditEntry {
  action: string;
  decision: string;
  hash: string;
  at: number;
}

export class MasterKeyCoordinator {
  readonly audit: AuditEntry[] = [];
  #deps: MasterKeyDeps;
  #store = new Map<string, StoredPrepared>();
  #now: () => number;

  constructor(deps: MasterKeyDeps) {
    if (!deps?.evidenceGate) throw new Error("evidenceGate port 必填");
    this.#deps = deps;
    this.#now = deps.now ?? Date.now;
  }

  #log(action: string, decision: string, hash: string) {
    this.audit.push({ action, decision, hash, at: this.#now() });
  }

  /**
   * 第一階段：Hydra 證據 → evidence-gate Run（凍結 tool+args 雜湊）。
   * finding/synthesis 須附 https 引用；無證據即拒（evidence 先行）。
   * 回傳 argsHash 供人類逐項核准綁定；此階段不授權任何動作。
   */
  async prepare(input: PrepareInput): Promise<PreparedCoordination> {
    if (!prepareCheck.Check(input)) {
      const first = [...prepareCheck.Errors(input)][0];
      throw new TypeError(`invalid PrepareInput: ${first?.path} ${first?.message}`);
    }
    assertNoSecret(input.params, "$.params");
    if (input.vaultEntry) assertNoSecret(input.vaultEntry, "$.vaultEntry");

    const evidenceMsgs = input.hydraMessages.filter(
      (m) => m.kind === "finding" || m.kind === "synthesis",
    );
    const citations = [...new Set(evidenceMsgs.flatMap((m) => m.citations))].sort();
    if (evidenceMsgs.length === 0 || citations.length === 0)
      throw new Error("Hydra 證據缺失：finding/synthesis 須附引用（evidence 先行）");
    for (const c of citations)
      if (!/^https:\/\/\S+$/.test(c))
        throw new Error(`證據引用須 https URL: ${c}`);

    // skill-memory 信任只作註記，未人類核准恆 data-only，不改門檻。
    let skillTrust: PreparedCoordination["skillTrust"];
    if (input.skillId && this.#deps.skillMemory) {
      const t = await this.#deps.skillMemory.trust(input.skillId);
      assertNoSecret(t, "$.skillTrust");
      skillTrust = {
        level: String(t.level),
        treatedAs: t.approvedByHuman === true ? "human-approved" : "data-only",
      };
    } else if (input.skillId) {
      skillTrust = { level: "unavailable", treatedAs: "data-only" };
    }

    const highRisk = HIGH_RISK_KINDS.includes(input.kind);
    const spec: GuardrailSpec = {
      id: "master-key-coordination",
      revision: "1",
      tool: input.tool,
      // merge/send/delete 對齊 evidence-gate HumanGateCategories；
      // shell 不在該清單，改由本層強制人類核准＋GO（見 finalize）。
      category: input.kind === "other" ? undefined : input.kind,
      checks: [
        {
          id: "hydra-evidence",
          pass: "finding/synthesis 附 https 引用",
          block: "引用非 https 或證據互相矛盾",
          unknown: "無 finding/synthesis 證據",
          evidenceFields: ["citations", "messageHashes"],
        },
        {
          id: "secret-free",
          pass: "params/登記資料無疑似密鑰值與禁止欄位",
          block: "命中密鑰樣式",
          unknown: "未掃描",
          evidenceFields: ["scan"],
        },
        {
          id: "approval-scope",
          pass: "動作類別與核准範圍一致、高風險另須 GO",
          block: "以低風險核准冒充高風險動作",
          unknown: "類別不明",
          evidenceFields: ["kind"],
        },
      ],
      ttlSeconds: 3600,
    };
    const args = {
      kind: input.kind,
      params: input.params,
      citations,
      vaultEntryHash: input.vaultEntry
        ? sha256(JSON.stringify(input.vaultEntry))
        : null,
    };
    const run = this.#deps.evidenceGate.createRun(
      spec,
      args,
      new Date(this.#now()),
    );
    const evidence: EvidenceItem[] = [
      {
        checkId: "hydra-evidence",
        verdict: "PASS",
        evidence: {
          citations,
          messageHashes: evidenceMsgs.map((m) => m.hash),
        },
      },
      { checkId: "secret-free", verdict: "PASS", evidence: { scan: "clean" } },
      {
        checkId: "approval-scope",
        verdict: "PASS",
        evidence: { kind: input.kind },
      },
    ];
    const prepared: PreparedCoordination = {
      id: randomUUID(),
      kind: input.kind,
      tool: input.tool,
      argsHash: run.argsHash,
      expiresAt: run.expiresAt,
      requiresHumanApproval: highRisk || run.requiresHumanApproval,
      requiresGo: highRisk,
      citations,
      skillTrust,
    };
    this.#store.set(prepared.id, {
      prepared,
      input: structuredClone(input),
      spec,
      run,
      evidence,
      args,
      used: false,
    });
    this.#log("prepare", "pending-human", run.argsHash);
    return prepared;
  }

  /**
   * 第二階段：evidence-gate decide → verify →（高風險）exact GO
   * 單次消耗 → personal-vault metadata 登記提案。
   * 任一門未過即 denied/pending-human，fail-closed；單次消耗，
   * 重放同一 prepared id 一律拒絕。GO 只在證據 ALLOW 且人類核准
   * 綁定正確後才消耗，不浪費也不預支。
   */
  finalize(
    preparedId: string,
    opts: {
      humanApproval?: HumanApproval;
      goMessage?: { text: string; source: string };
    } = {},
  ): CoordinationResult {
    const stored = this.#store.get(preparedId);
    if (!stored) throw new Error("prepared 不存在");
    const { prepared, input } = stored;
    const deny = (status: CoordinationResult["status"], reasons: string[]) => {
      this.#log("finalize", status, prepared.argsHash);
      return {
        status,
        reasons,
        argsHash: prepared.argsHash,
        skillTrust: prepared.skillTrust,
      };
    };
    if (stored.used) return deny("denied", ["prepared 已消耗，禁止重放"]);
    if (prepared.requiresHumanApproval && !opts.humanApproval)
      // 未核准不消耗：人類核准後可對同一 prepared finalize（TTL 內）。
      return deny("pending-human", [
        `${prepared.kind} 預設拒絕：須人類逐項核准（綁 argsHash ${prepared.argsHash}）`,
      ]);
    stored.used = true;
    if (
      opts.humanApproval &&
      opts.humanApproval.approver !== "human"
    )
      return deny("denied", ["AI 自核拒絕：approver 須為 human"]);

    const now = new Date(this.#now());
    const decision = this.#deps.evidenceGate.decide(
      stored.run,
      stored.spec,
      stored.evidence,
      opts.humanApproval,
      now,
    );
    if (decision.decision !== "ALLOW")
      return deny("denied", [...decision.reasons]);
    const verified = this.#deps.evidenceGate.verify(
      decision,
      prepared.tool,
      stored.args,
      now,
    );
    if (!verified.allowed) return deny("denied", verified.reasons);

    if (prepared.requiresGo) {
      const go = opts.goMessage;
      if (!this.#deps.goGate)
        return deny("denied", ["goGate port 缺席，高風險 fail-closed"]);
      if (!go || go.source !== "human" || go.text.trim() !== "GO")
        return deny("denied", [
          "高風險須人類訊息恰為 exact GO（subagent/plan/tool 不繼承）",
        ]);
      const command = input.params.command;
      if (typeof command !== "string" || !command.trim())
        return deny("denied", ["高風險須 params.command 以綁定 GO 消耗範圍"]);
      this.#deps.goGate.observe(go);
      const gate = this.#deps.goGate.check(command);
      if (gate.decision === "deny")
        return deny("denied", [`GO gate 拒絕: ${gate.reason}`]);
      if (gate.decision === "not-guarded") {
        // send/delete 不在 go-gate 受守清單：本層已驗 exact GO，
        // 隨即關閉閘門確保單次消耗，不留可重用 GO。
        this.#deps.goGate.observe({ text: "", source: "human" });
      }
    }

    let vaultProposal: CoordinationResult["vaultProposal"];
    if (input.vaultEntry) {
      if (!this.#deps.vault)
        return deny("denied", ["vault port 缺席，拒絕假造登記成功"]);
      const { category, ...data } = input.vaultEntry;
      try {
        vaultProposal = this.#deps.vault.proposeCreate(
          { type: "ai", id: "master-key" },
          category,
          data,
        );
      } catch (e) {
        return deny("denied", [
          `聖櫃登記提案失敗（未套用）: ${e instanceof Error ? e.message : String(e)}`,
        ]);
      }
    }

    this.#log("finalize", "authorized", prepared.argsHash);
    return {
      status: "authorized",
      reasons: [
        "證據 ALLOW＋逐項核准" +
          (prepared.requiresGo ? "＋exact GO 已消耗" : "") +
          "；本層不執行，執行端須以同一 tool+params 再 verify",
      ],
      argsHash: prepared.argsHash,
      vaultProposal,
      skillTrust: prepared.skillTrust,
    };
  }

  /** 便利串聯：prepare 後若已附核准則 finalize，否則 pending-human。 */
  async coordinate(
    input: PrepareInput,
    opts: {
      humanApproval?: HumanApproval;
      goMessage?: { text: string; source: string };
    } = {},
  ): Promise<CoordinationResult & { prepared: PreparedCoordination }> {
    const prepared = await this.prepare(input);
    if (prepared.requiresHumanApproval && !opts.humanApproval)
      return {
        status: "pending-human",
        reasons: [`須人類逐項核准綁 argsHash ${prepared.argsHash}`],
        argsHash: prepared.argsHash,
        skillTrust: prepared.skillTrust,
        prepared,
      };
    return { ...this.finalize(prepared.id, opts), prepared };
  }
}
