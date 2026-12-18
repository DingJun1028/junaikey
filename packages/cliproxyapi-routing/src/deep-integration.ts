// CLIProxyAPI 深度集合（JunAiKey 安全子集，2026-12-18 最高實踐決）
// 只借模式：別名註冊表、配額水位決策、本機閘道設定範本、自我檢測。
// 不安裝本體、不給帳號、不碰 session/OAuth、多帳號池禁用；
// 真正模型呼叫走既有官方連接器（Gemini / Meta Model）。
import { createHash } from "node:crypto";

export const OFFICIAL_PROVIDERS = [
  "gemini",
  "meta-model",
  "openai-compatible-official",
  "anthropic-official",
] as const;
export type OfficialProvider = (typeof OFFICIAL_PROVIDERS)[number];

export interface AliasEntry {
  provider: OfficialProvider;
  protocol: "openai" | "anthropic" | "gemini";
  model: string;
  capabilities: readonly string[];
  costTier: "low" | "medium" | "high";
  fallback: readonly OfficialProvider[];
}

/** 別名正典：模型名使用前須經官方連接器查證，不假設全通。 */
export const ALIAS_REGISTRY: Readonly<Record<string, AliasEntry>> = Object.freeze({
  coding: {
    provider: "gemini",
    protocol: "openai",
    model: "gemini-flash-latest",
    capabilities: ["streaming", "tools", "multimodal"],
    costTier: "low",
    fallback: ["meta-model"],
  },
  reasoning: {
    provider: "meta-model",
    protocol: "openai",
    model: "official-model-name-required",
    capabilities: ["streaming", "tools"],
    costTier: "medium",
    fallback: ["gemini"],
  },
  classify: {
    provider: "gemini",
    protocol: "gemini",
    model: "gemini-flash-latest",
    capabilities: ["structured"],
    costTier: "low",
    fallback: [],
  },
});

const SECRET_RE =
  /(api[_-]?key\s*[:=]|token\s*[:=]|secret\s*[:=]|password|session\s*[:=]|sk-[A-Za-z0-9]|bearer\s+[A-Za-z0-9])/i;
const POOL_HINTS = [
  "account-pool",
  "multi-account",
  "round-robin",
  "auths/",
  "oauth-login",
  "帳號池",
] as const;

export function assertSafe(text: string): void {
  if (SECRET_RE.test(text)) {
    throw new Error("拒絕：內容疑似含密鑰/session，只登記 metadata");
  }
  const low = text.toLowerCase();
  if (POOL_HINTS.some((h) => low.includes(h))) {
    throw new Error("拒絕：多帳號池／訂閱 OAuth 包裝不在安全子集內");
  }
}

export type QuotaState = "50" | "80" | "90" | "429" | "exhausted";

export interface RouteDecision {
  alias: string;
  action:
    | "proceed_via_official_connector"
    | "proceed_with_warning"
    | "stop_new_work"
    | "hard_stop";
  provider: OfficialProvider;
  model?: string;
  protocol?: string;
  capabilities?: readonly string[];
  fallbackOffered?: readonly OfficialProvider[];
  fallbackRequiresApproval?: boolean;
  evasionByAccountSwitch: false;
  reason: string;
  audit: string;
  decisionSha256: string;
}

/**
 * 萬能分工水位決策：50 正常、80 警示、90 停新工、429 硬停。
 * fallback 只在已核准官方供應商之間且需逐項核准；不換帳號規避額度。
 */
export function decide(alias: string, quotaState: QuotaState = "50"): RouteDecision {
  assertSafe(alias);
  assertSafe(quotaState);
  const entry = ALIAS_REGISTRY[alias];
  if (!entry) throw new Error(`unknown alias: ${alias}; see ALIAS_REGISTRY`);
  const base = {
    alias,
    provider: entry.provider,
    evasionByAccountSwitch: false as const,
    audit: "log alias/provider/model/quota_state/decision only; never prompt or credentials",
  };
  let decision: Omit<RouteDecision, "decisionSha256">;
  if (quotaState === "429" || quotaState === "90" || quotaState === "exhausted") {
    decision = {
      ...base,
      action: quotaState === "429" ? "hard_stop" : "stop_new_work",
      fallbackOffered: entry.fallback,
      fallbackRequiresApproval: true,
      reason: `quota_state=${quotaState}`,
    };
  } else if (quotaState === "80") {
    decision = {
      ...base,
      action: "proceed_with_warning",
      model: entry.model,
      reason: "quota water level 80",
    };
  } else {
    decision = {
      ...base,
      action: "proceed_via_official_connector",
      model: entry.model,
      protocol: entry.protocol,
      capabilities: entry.capabilities,
      reason: "quota water level 50",
    };
  }
  const canonical = JSON.stringify(decision, Object.keys(decision).sort());
  return {
    ...decision,
    decisionSha256: createHash("sha256").update(canonical).digest("hex"),
  };
}

/** 本機閘道設定範本（未核准安裝前僅範本；無真金鑰、只綁 127.0.0.1）。 */
export function configTemplate(): Readonly<Record<string, unknown>> {
  return Object.freeze({
    bind: "127.0.0.1",
    port: "<choose-local>",
    managementApi: "/v8/management",
    clientKey: "<vault-injected>",
    managementKey: "<vault-injected-separate>",
    upstream: "official-api-key only",
    subscriptionOauth: false,
    accountPool: false,
    lanOrPublic: false,
    logPrompts: false,
    logCredentials: false,
    versionPin: "<pin+checksum before any approved install>",
    rollback: "disable gateway; use official connectors directly",
  });
}

export function selftest(): { selftest: "PASS" | "FAIL"; checks: number; bodyInstalled: false } {
  const checks: boolean[] = [];
  for (const bad of ["account-pool", "auths/"]) {
    try {
      assertSafe(bad);
      checks.push(false);
    } catch {
      checks.push(true);
    }
  }
  checks.push(
    Object.values(ALIAS_REGISTRY).every((v) =>
      (OFFICIAL_PROVIDERS as readonly string[]).includes(v.provider),
    ),
  );
  checks.push(decide("coding", "429").action === "hard_stop");
  checks.push(decide("coding", "50").evasionByAccountSwitch === false);
  return {
    selftest: checks.every(Boolean) ? "PASS" : "FAIL",
    checks: checks.length,
    bodyInstalled: false,
  };
}
