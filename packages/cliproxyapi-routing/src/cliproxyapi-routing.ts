/**
 * CLIProxyAPI 路由模式（JunAiKey 安全子集適配）
 *
 * 上游 router-for-me/CLIProxyAPI（MIT，Go，查證 2026-12-18 main 4bcc50d）
 * 把 CLI／訂閱帳號包裝成 OpenAI／Gemini／Claude／Codex 相容 API，含
 * 多帳號 round-robin 池。本模組只借模式、原生實作：
 * - 統一協定層＋模型別名路由提案（綁 SHA-256 供逐項核准）
 * - 只用官方 API 金鑰上游；訂閱 OAuth／多帳號池一律拒絕
 * - 配額感知：429 硬停，不以換帳號規避額度
 * - 本機閘道邊界檢查清單（127.0.0.1、client/management key 分離）
 * 不安裝本體、不給帳號、不碰 session／OAuth 憑證、不連網、不呼叫模型。
 * 真正模型呼叫走既有官方連接器（Gemini／Meta Model）。
 */
import { createHash } from "node:crypto";

/** 官方 API 通道白名單；訂閱 CLI 通道不在內。 */
export const OFFICIAL_PROVIDERS = [
  "gemini",
  "meta-model",
  "openai-compatible-official",
  "anthropic-official",
] as const;
export type OfficialProvider = (typeof OFFICIAL_PROVIDERS)[number];

export const PROTOCOLS = ["openai", "anthropic", "gemini"] as const;
export type Protocol = (typeof PROTOCOLS)[number];

/** Management API 以 /v8 為準；/v0 預告 2027-01-01 UTC 退役。 */
export const MANAGEMENT_API = "/v8/management" as const;
export const MANAGEMENT_API_V0_RETIREMENT = "2027-01-01" as const;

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

export class UnsafeRouteError extends Error {}

/** 內容疑似含密鑰／session／帳號池字樣直接拒絕（只登記 metadata）。 */
export function assertSafeText(text: string): void {
  if (SECRET_RE.test(text)) {
    throw new UnsafeRouteError("拒絕：內容疑似含密鑰/session，請移除後重試（只登記 metadata）");
  }
  const low = text.toLowerCase();
  if (POOL_HINTS.some((h) => low.includes(h))) {
    throw new UnsafeRouteError("拒絕：多帳號池／訂閱 OAuth 包裝不在安全子集內");
  }
}

export interface RouteProposalInput {
  alias: string;
  provider: string;
  protocol: string;
  model: string;
}

export interface RouteProposal {
  kind: "cliproxyapi-route-proposal";
  alias: string;
  provider: OfficialProvider;
  protocol: Protocol;
  model: string;
  upstream: string;
  accountPool: false;
  subscriptionOauth: false;
  bind: string;
  quotaRule: string;
  managementApi: string;
  approval: string;
  status: string;
  proposalSha256: string;
}

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
      a.localeCompare(b),
    );
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/**
 * 產路由提案（不呼叫模型、不改設定），綁 SHA-256 供逐項核准。
 * provider 限官方 API 白名單；未知供應商／協定／不安全內容一律拒絕。
 */
export function buildRouteProposal(input: RouteProposalInput): RouteProposal {
  for (const value of [input.alias, input.provider, input.protocol, input.model]) {
    assertSafeText(value);
  }
  if (!(OFFICIAL_PROVIDERS as readonly string[]).includes(input.provider)) {
    throw new UnsafeRouteError(`provider 須為官方 API 通道 ${OFFICIAL_PROVIDERS.join("/")} 之一`);
  }
  if (!(PROTOCOLS as readonly string[]).includes(input.protocol)) {
    throw new UnsafeRouteError(`protocol 須為 ${PROTOCOLS.join("/")} 之一`);
  }
  const base = {
    kind: "cliproxyapi-route-proposal" as const,
    alias: input.alias,
    provider: input.provider as OfficialProvider,
    protocol: input.protocol as Protocol,
    model: input.model,
    upstream: "official-api-key only (vault/env injection, metadata only)",
    accountPool: false as const,
    subscriptionOauth: false as const,
    bind: "127.0.0.1 only if body ever approved",
    quotaRule: "429 = hard stop for that provider this round; no account switching to evade",
    managementApi: `${MANAGEMENT_API} (v0 retires ${MANAGEMENT_API_V0_RETIREMENT} UTC)`,
    approval: "per-item, hash-bound, single-use",
    status: "proposal-only, body not installed, no model call made",
  };
  const proposalSha256 = createHash("sha256").update(canonicalJson(base)).digest("hex");
  return { ...base, proposalSha256 };
}

/** 429 為硬停止：該供應商本輪停用並回報，不以換帳號規避。 */
export function quotaDecision(httpStatus: number): "hard-stop" | "proceed" {
  return httpStatus === 429 ? "hard-stop" : "proceed";
}

/** 安裝本體前檢查清單（逐項核准、DingJun 親手；未核准僅模式適配）。 */
export const INSTALL_CHECKLIST: readonly string[] = [
  "安裝本體需 DingJun 逐項核准並親手完成（未核准僅模式適配）",
  "審 release 簽名/checksum 並釘版本，不跑未審二進位/Docker",
  "只接官方 API 金鑰上游；訂閱 OAuth 與多帳號池維持禁用",
  "只綁 127.0.0.1，不開 LAN/公開端點，不共用或轉售額度",
  "client API key 與 management key 分離，management 不對外",
  "金鑰走 Secure Vault/環境注入，設定檔不含真金鑰、不進版控",
  "log 不記錄 prompt/憑證；429 硬停，不換帳號規避額度",
  "Management API 以 /v8/management 為準（/v0 於 2027-01-01 退役）",
  "可一鍵停用並回退既有官方連接器（Gemini/Meta Model）",
  "不點贊助商中繼連結、不註冊、不付費",
];

export function status(): Record<string, unknown> {
  return {
    module: "@junaikey/cliproxyapi-routing",
    upstream: "router-for-me/CLIProxyAPI (MIT, audited 2026-12-18, main 4bcc50d)",
    bodyInstalled: false,
    accountGiven: false,
    sessionTouched: false,
    accountPool: false,
    mode: "proposal/checklist only; model calls via existing official connectors",
  };
}
