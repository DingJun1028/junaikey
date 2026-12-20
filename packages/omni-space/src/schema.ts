/**
 * 萬能集成（空間）OmniSpace / OmniSlot — TypeBox schema（不用 Zod）。
 *
 * 來源：DingJun 2026-12-20 貼入之 Gemini 設計，依 JunAiKey 正典修正後落地。
 * 衝突修正（不要照單全收）：
 * 1. 5T 正典：真 Traceable、善 Transparent、美 Tangible、信 Trustworthy（不可篡改）、
 *    通 Trackable；4 可 1 不可。Gemini 版 traceable/trackable 都標「真」、
 *    以 tasteful 取代 tangible 皆為錯誤——本 schema 五欄用正典；
 *    tasteful 僅能放在 presentation（附加呈現偏好），不是 5T 本體。
 *    註：兩種 5T 用字（正典真善美信通與指南用字）並列待專家會議，為既有裁決，
 *    本模組不自行統一，僅以正典為 schema 欄位。
 * 2. 後端正典：Supabase SSOT、Blue 取代 Aitable（2026-12-18 六項裁決）。
 *    NoCodeBackend 單表只是 Gemini 假設；投影層做成可選 adapter
 *    （supabase 預設、single-table 可選，見 projection.ts），不默默採用單表限制。
 * 3. agentBindings 的 execute 走 JunAiKey 核准門：預設逐項核准；
 *    frozen 空間寫入全阻斷（見 canonical.ts guardWrite/assertAgentAction）。
 * 4. connector.endpointRef 只存參照（vault://、env://、connector://、mcp://），
 *    不存 secret 值；語意驗證會拒絕 secret-shape 字串。
 */
import { Type, FormatRegistry, type Static } from "@sinclair/typebox";
import { TypeCompiler } from "@sinclair/typebox/compiler";

// TypeBox 預設不註冊 format 檢查器；uuid/date-time 以 pattern 為準，此處註冊避免 Unknown format。
if (!FormatRegistry.Has("uuid")) FormatRegistry.Set("uuid", (v) => /^[0-9a-fA-F-]{36}$/.test(v));
if (!FormatRegistry.Has("date-time"))
  FormatRegistry.Set("date-time", (v) => !Number.isNaN(Date.parse(v)));

const strict = { additionalProperties: false } as const;

export const UuidSchema = Type.String({
  format: "uuid",
  pattern:
    "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$",
});
export const IsoDateTimeSchema = Type.String({
  format: "date-time",
  pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d+)?(Z|[+-]\\d{2}:\\d{2})$",
});
export const Sha256HexSchema = Type.String({ pattern: "^[0-9a-f]{64}$" });
export const SlugSchema = Type.String({ pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$", minLength: 1, maxLength: 96 });
/** 只存參照、不存 secret 值。 */
export const EndpointRefSchema = Type.String({
  pattern: "^(vault|env|connector|mcp)://[A-Za-z0-9._~!$&'()*+,;=:@%/-]+$",
  description: "參照（vault://、env://、connector://、mcp://），禁止放入 secret 值",
});

export const EvidenceEntrySchema = Type.Object(
  {
    uri: Type.String({ minLength: 1 }),
    kind: Type.Optional(Type.String({ minLength: 1 })),
    sha256: Type.Optional(Sha256HexSchema),
    capturedAt: Type.Optional(IsoDateTimeSchema),
    note: Type.Optional(Type.String()),
  },
  strict,
);

/** IComponentCore：readonly uuid/version/timestamp + evidence log + lock()（見 canonical.ts）。 */
export const ComponentCoreSchema = Type.Object(
  {
    uuid: UuidSchema,
    version: Type.String({ pattern: "^\\d+\\.\\d+\\.\\d+(?:[-+][0-9A-Za-z.-]+)?$" }),
    timestamp: IsoDateTimeSchema,
    evidence: Type.Array(EvidenceEntrySchema),
  },
  strict,
);

/**
 * 5T envelope（正典真善美信通，4 可 1 不可）。
 * tasteful 不在此處；呈現偏好請用 OmniSpace.presentation。
 */
export const Governance5TSchema = Type.Object(
  {
    /** 真 Traceable：可追溯來源與證據。 */
    traceable: Type.Object(
      {
        zh: Type.Literal("真"),
        statement: Type.String({ minLength: 1 }),
        evidenceUris: Type.Array(Type.String({ minLength: 1 })),
      },
      strict,
    ),
    /** 善 Transparent：可公開揭露範圍。 */
    transparent: Type.Object(
      {
        zh: Type.Literal("善"),
        disclosure: Type.String({ minLength: 1 }),
        publicFields: Type.Array(Type.String({ minLength: 1 })),
      },
      strict,
    ),
    /** 美 Tangible：可觸及／可量測的實體成果（不是 tasteful）。 */
    tangible: Type.Object(
      {
        zh: Type.Literal("美"),
        artifactUris: Type.Array(Type.String({ minLength: 1 })),
        measurableOutcomes: Type.Array(Type.String({ minLength: 1 })),
      },
      strict,
    ),
    /** 信 Trustworthy：不可篡改（1 不可）。canonicalHash/lockedAt/isFrozen 為 lock 後欄位。 */
    trustworthy: Type.Object(
      {
        zh: Type.Literal("信"),
        immutable: Type.Literal(true),
        canonicalHash: Type.Optional(Sha256HexSchema),
        lockedAt: Type.Optional(IsoDateTimeSchema),
        isFrozen: Type.Boolean(),
      },
      strict,
    ),
    /** 通 Trackable：可追蹤變更軌跡（標「通」，不是「真」）。 */
    trackable: Type.Object(
      {
        zh: Type.Literal("通"),
        auditTrailUri: Type.Optional(Type.String({ minLength: 1 })),
        changeLog: Type.Array(Type.String()),
      },
      strict,
    ),
  },
  strict,
);

/** 附加呈現偏好；tasteful 只能在這裡，不是 5T 本體。 */
export const PresentationSchema = Type.Object(
  {
    tasteful: Type.Optional(Type.Boolean()),
    note: Type.Optional(Type.String()),
  },
  strict,
);

export const LifecyclePhaseSchema = Type.Union([
  Type.Literal("ROOT"),
  Type.Literal("CORE"),
  Type.Literal("PEAK"),
  Type.Literal("ENTROPY"),
]);

export const LifecycleSchema = Type.Object(
  {
    phase: LifecyclePhaseSchema,
    enteredAt: IsoDateTimeSchema,
    note: Type.Optional(Type.String()),
  },
  strict,
);

/** Bento 12×12 layout；col+colSpan-1 ≤ 12、row+rowSpan-1 ≤ 12 由語意驗證把關。 */
export const BentoLayoutSchema = Type.Object(
  {
    col: Type.Integer({ minimum: 1, maximum: 12 }),
    row: Type.Integer({ minimum: 1, maximum: 12 }),
    colSpan: Type.Integer({ minimum: 1, maximum: 12 }),
    rowSpan: Type.Integer({ minimum: 1, maximum: 12 }),
  },
  strict,
);

export const SlotKindSchema = Type.Union([
  Type.Literal("knowledge"),
  Type.Literal("kanban"),
  Type.Literal("database"),
  Type.Literal("agent"),
  Type.Literal("rune_api"),
  Type.Literal("artifact"),
]);

export const ConnectorProtocolSchema = Type.Union([
  Type.Literal("mcp"),
  Type.Literal("graphql"),
  Type.Literal("rest"),
  Type.Literal("local-edge"),
]);

export const ConnectorSchema = Type.Object(
  {
    protocol: ConnectorProtocolSchema,
    /** 只存參照不存 secret 值。 */
    endpointRef: EndpointRefSchema,
    authRef: Type.Optional(EndpointRefSchema),
  },
  strict,
);

export const OmniSlotSchema = Type.Object(
  {
    id: SlugSchema,
    kind: SlotKindSchema,
    title: Type.String({ minLength: 1 }),
    layout: BentoLayoutSchema,
    connector: Type.Optional(ConnectorSchema),
    sharedContextUris: Type.Optional(Type.Array(Type.String({ minLength: 1 }))),
    tags: Type.Optional(Type.Array(Type.String({ minLength: 1 }))),
  },
  strict,
);

export const AgentCapabilitySchema = Type.Union([
  Type.Literal("read"),
  Type.Literal("propose"),
  Type.Literal("execute"),
]);

export const AgentBindingSchema = Type.Object(
  {
    agentId: Type.String({ minLength: 1 }),
    capabilities: Type.Array(AgentCapabilitySchema, { minItems: 1, uniqueItems: true }),
    /**
     * JunAiKey 核准門：含 execute 時必須為 "per-item"（逐項核准），
     * 由語意驗證強制；read/propose 可用 "none"。
     */
    approvalGate: Type.Union([Type.Literal("per-item"), Type.Literal("none")]),
    scope: Type.Optional(Type.String()),
  },
  strict,
);

/** 投影 adapter：supabase 為正典預設；single-table 僅為可選（Gemini 假設，非正典）。 */
export const StorageAdapterSchema = Type.Union([Type.Literal("supabase"), Type.Literal("single-table")]);

export const OmniSpaceSchema = Type.Object(
  {
    core: ComponentCoreSchema,
    slug: SlugSchema,
    name: Type.String({ minLength: 1 }),
    description: Type.String(),
    tags: Type.Array(Type.String({ minLength: 1 })),
    governance: Governance5TSchema,
    presentation: Type.Optional(PresentationSchema),
    lifecycle: LifecycleSchema,
    slots: Type.Array(OmniSlotSchema),
    sharedContextUris: Type.Array(Type.String({ minLength: 1 })),
    agentBindings: Type.Array(AgentBindingSchema),
    storage: Type.Optional(
      Type.Object({ adapter: StorageAdapterSchema, table: Type.Optional(Type.String({ minLength: 1 })) }, strict),
    ),
    updatedAt: IsoDateTimeSchema,
    deletedAt: Type.Optional(Type.Union([IsoDateTimeSchema, Type.Null()])),
  },
  strict,
);

export type OmniSpace = Static<typeof OmniSpaceSchema>;
export type OmniSlot = Static<typeof OmniSlotSchema>;
export type Governance5T = Static<typeof Governance5TSchema>;
export type AgentBinding = Static<typeof AgentBindingSchema>;

export const OmniSpaceValidator = TypeCompiler.Compile(OmniSpaceSchema);

const SECRET_SHAPE =
  /(sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|Bearer\s+[A-Za-z0-9._-]{16,})/;

/** 語意驗證（schema 之外）：layout 溢出、slot id 重複、execute 核准門、secret-shape。 */
export function semanticErrors(space: OmniSpace): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const slot of space.slots) {
    if (seen.has(slot.id)) errors.push(`duplicate slot id: ${slot.id}`);
    seen.add(slot.id);
    const { col, row, colSpan, rowSpan } = slot.layout;
    if (col + colSpan - 1 > 12) errors.push(`slot ${slot.id}: layout col overflow (12x12 Bento)`);
    if (row + rowSpan - 1 > 12) errors.push(`slot ${slot.id}: layout row overflow (12x12 Bento)`);
    for (const ref of [slot.connector?.endpointRef, slot.connector?.authRef]) {
      if (ref && SECRET_SHAPE.test(ref)) errors.push(`slot ${slot.id}: endpointRef/authRef 疑似 secret 值，只可存參照`);
    }
  }
  for (const binding of space.agentBindings) {
    if (binding.capabilities.includes("execute") && binding.approvalGate !== "per-item") {
      errors.push(`agent ${binding.agentId}: execute 必須走 JunAiKey 核准門（approvalGate="per-item"，逐項核准）`);
    }
  }
  if (SECRET_SHAPE.test(JSON.stringify(space))) errors.push("space 內容疑似含 secret 值，禁止寫入");
  return errors;
}

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

/** TypeCompiler validator + 語意驗證。 */
export function validateOmniSpace(value: unknown): ValidationResult {
  const errors: string[] = [];
  if (!OmniSpaceValidator.Check(value)) {
    for (const e of OmniSpaceValidator.Errors(value)) errors.push(`${e.path || "/"}: ${e.message}`);
    return { ok: false, errors };
  }
  errors.push(...semanticErrors(value as OmniSpace));
  return { ok: errors.length === 0, errors };
}

export function assertValidOmniSpace(value: unknown): asserts value is OmniSpace {
  const r = validateOmniSpace(value);
  if (!r.ok) throw new Error(`OmniSpace validation failed: ${r.errors.join("; ")}`);
}
