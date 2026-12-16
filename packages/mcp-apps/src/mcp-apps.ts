/**
 * JunAiKey · MCP Apps（原生實作）
 *
 * 查證（2026-12-17）：MCP Apps 為 MCP 擴充
 * io.modelcontextprotocol/ui（SEP-1865，stable 2026-01-26）：
 * server 宣告 ui:// HTML 資源（mime text/html;profile=mcp-app），
 * 工具以 _meta.ui.resourceUri 連結、_meta.ui.visibility
 * （model/app，預設兩者）控制誰可呼叫；host 以 resources/read
 * 取資源、在 sandboxed iframe 渲染，View 與 host 以 JSON-RPC
 * postMessage 通訊（ui/initialize、tool-input/tool-result 通知）。
 * 工具結果 content 為模型與純文字 host 讀、structuredContent
 * 為 View 讀；即使有 UI，content 仍須有意義（text fallback）。
 * 舊扁平鍵 _meta["ui/resourceUri"] 已 deprecated。
 * GitHub Copilot app 2026-12-16 開放 MCP Apps 公開預覽。
 *
 * JunAiKey 原生版：不 vendoring 上游碼、不安裝 SDK。
 * - UI 資源宣告驗證：ui:// scheme、mime、HTML5 文件、
 *   CSP 網域 allowlist（僅 https、禁 wildcard）。
 * - 工具-UI 連結：resourceUri 須與已宣告資源精確相符，
 *   deprecated 扁平鍵拒絕；visibility 呼叫者檢查。
 * - 工具結果：content 必有意義文字，structuredContent 分流；
 *   疑似密鑰欄位拒絕進 View。
 * - 核准表單承接：表單綁 action+params 的 SHA-256，
 *   送出須 id/hash 相符、決定明確、核准者為人類；
 *   表單不是核准本身，高風險仍逐項（見 evidence-gate）。
 * - fail-closed：host 不支援擴充一律 text-only fallback，
 *   宣告/連結/送出任何不符一律拒絕，不猜測。
 * TypeBox，不用 Zod。
 */
import { createHash } from "node:crypto";
import { Type, type Static } from "@sinclair/typebox";

export const MCP_APPS_EXTENSION = "io.modelcontextprotocol/ui";
export const UI_MIME = "text/html;profile=mcp-app";

export const VisibilitySchema = Type.Union([Type.Literal("model"), Type.Literal("app")]);
export type Visibility = Static<typeof VisibilitySchema>;

export interface UiResource {
  uri: string;
  name: string;
  mimeType: typeof UI_MIME;
  text: string;
  _meta: { ui: { csp: { connectDomains: string[]; resourceDomains: string[] } } };
}

function fail(msg: string): never { throw new Error(`mcp-apps: ${msg}`); }

/** 宣告 UI 資源；任何不符 fail-closed。 */
export function declareUiResource(input: {
  uri: unknown; name: unknown; html: unknown;
  connectDomains?: unknown; resourceDomains?: unknown;
}): UiResource {
  if (typeof input.uri !== "string" || !/^ui:\/\/[a-z0-9][a-z0-9\-._/]*$/i.test(input.uri))
    fail("uri must use ui:// scheme");
  if (typeof input.name !== "string" || input.name.trim() === "") fail("name required");
  if (typeof input.html !== "string" || !/<!doctype html>/i.test(input.html) || !/<html[\s>]/i.test(input.html))
    fail("html must be a valid HTML5 document");
  const domains = (v: unknown, field: string): string[] => {
    if (v === undefined) return [];
    if (!Array.isArray(v)) fail(`${field} must be an array`);
    for (const d of v) {
      if (typeof d !== "string" || !/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(d) || d.includes("*"))
        fail(`${field} entries must be exact https origins, no wildcard`);
    }
    return [...v] as string[];
  };
  return {
    uri: input.uri, name: input.name, mimeType: UI_MIME, text: input.html,
    _meta: { ui: { csp: {
      connectDomains: domains(input.connectDomains, "connectDomains"),
      resourceDomains: domains(input.resourceDomains, "resourceDomains"),
    } } },
  };
}

/** 工具 _meta.ui 連結宣告。 */
export function toolUiMeta(resourceUri: unknown, visibility: Visibility[] = ["model", "app"]) {
  if (typeof resourceUri !== "string" || !resourceUri.startsWith("ui://"))
    fail("resourceUri must use ui:// scheme");
  if (!Array.isArray(visibility) || visibility.length === 0 ||
      visibility.some((v) => v !== "model" && v !== "app") ||
      new Set(visibility).size !== visibility.length)
    fail("visibility must be non-empty subset of model/app");
  return { _meta: { ui: { resourceUri, visibility: [...visibility] } } };
}

/** 驗證工具-UI 連結與已宣告資源精確相符；deprecated 扁平鍵拒絕。 */
export function validateToolUiLink(
  tool: { _meta?: Record<string, unknown> },
  resources: UiResource[],
): { resourceUri: string; visibility: Visibility[] } {
  const meta = tool?._meta;
  if (!meta || typeof meta !== "object") fail("tool _meta required");
  if ("ui/resourceUri" in meta) fail('deprecated _meta["ui/resourceUri"], use _meta.ui.resourceUri');
  const ui = meta.ui as { resourceUri?: unknown; visibility?: unknown } | undefined;
  if (!ui || typeof ui.resourceUri !== "string") fail("_meta.ui.resourceUri required");
  if (!resources.some((r) => r.uri === ui.resourceUri))
    fail("resourceUri does not match any declared UI resource");
  const visibility = (ui.visibility ?? ["model", "app"]) as Visibility[];
  toolUiMeta(ui.resourceUri, visibility);
  return { resourceUri: ui.resourceUri, visibility };
}

/** visibility 呼叫者檢查；不明呼叫者 fail-closed。 */
export function canCall(visibility: Visibility[], caller: unknown): boolean {
  if (caller !== "model" && caller !== "app") return false;
  return visibility.includes(caller);
}

/** host 能力協商：不支援擴充一律 text-only fallback。 */
export function negotiateHost(hostCapabilities: unknown): { render: boolean; mode: "ui" | "text-only" } {
  const caps = hostCapabilities as { extensions?: Record<string, unknown> } | null;
  const supported = !!caps && typeof caps === "object" &&
    !!caps.extensions && typeof caps.extensions === "object" &&
    MCP_APPS_EXTENSION in caps.extensions;
  return supported ? { render: true, mode: "ui" } : { render: false, mode: "text-only" };
}

const SECRET_KEY = /(api[_-]?key|token|secret|password|credential|private[_-]?key)/i;
function scanSecrets(v: unknown, path = ""): void {
  if (Array.isArray(v)) return v.forEach((x, i) => scanSecrets(x, `${path}[${i}]`));
  if (v && typeof v === "object")
    for (const [k, x] of Object.entries(v)) {
      if (SECRET_KEY.test(k)) fail(`suspected secret field not allowed in view data: ${path}${k}`);
      scanSecrets(x, `${path}${k}.`);
    }
}

/** 工具結果：content 必有意義文字（fallback），structuredContent 給 View。 */
export function toolResult(input: { text: unknown; structured?: unknown }) {
  if (typeof input.text !== "string" || input.text.trim() === "")
    fail("content text required even when UI is available");
  if (input.structured !== undefined) scanSecrets(input.structured);
  return {
    content: [{ type: "text" as const, text: input.text }],
    ...(input.structured !== undefined ? { structuredContent: input.structured } : {}),
  };
}

function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(",")}]`;
  if (v && typeof v === "object")
    return `{${Object.keys(v as object).sort().map((k) =>
      `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`).join(",")}}`;
  return JSON.stringify(v) ?? "null";
}
export const actionHash = (action: unknown, params: unknown): string =>
  createHash("sha256").update(canonical({ action, params })).digest("hex");

export const HIGH_RISK = ["merge", "send", "delete", "publish", "pay", "login", "credential"] as const;

export interface ApprovalForm {
  id: string; action: string; summary: string; actionHash: string;
  fields: string[]; highRisk: boolean;
}

/** 建立核准表單（View 承接）；綁 action+params 雜湊，表單本身不是核准。 */
export function createApprovalForm(input: {
  id: unknown; action: unknown; params: unknown; summary: unknown; fields?: unknown;
}): ApprovalForm {
  if (typeof input.id !== "string" || input.id.trim() === "") fail("form id required");
  if (typeof input.action !== "string" || input.action.trim() === "") fail("action required");
  if (typeof input.summary !== "string" || input.summary.trim() === "") fail("summary required");
  scanSecrets(input.params);
  const fields = input.fields ?? [];
  if (!Array.isArray(fields) || fields.some((f) => typeof f !== "string" || f.trim() === ""))
    fail("fields must be non-empty strings");
  return {
    id: input.id, action: input.action, summary: input.summary,
    actionHash: actionHash(input.action, input.params),
    fields: [...fields] as string[],
    highRisk: (HIGH_RISK as readonly string[]).includes(input.action),
  };
}

/** 解析表單送出；id/hash 不符、決定不明、非人類、欄位不 exact 一律拒絕。 */
export function parseApprovalSubmission(form: ApprovalForm, submission: unknown):
  { decision: "approve" | "reject"; values: Record<string, unknown> } {
  const s = submission as Record<string, unknown> | null;
  if (!s || typeof s !== "object") fail("submission required");
  if (s.formId !== form.id) fail("formId mismatch");
  if (s.actionHash !== form.actionHash) fail("actionHash mismatch: action or params changed");
  if (s.approverKind !== "human") fail("approver must be human");
  if (s.decision !== "approve" && s.decision !== "reject") fail("decision must be approve or reject");
  const values = (s.values ?? {}) as Record<string, unknown>;
  if (typeof values !== "object" || Array.isArray(values)) fail("values must be an object");
  const keys = Object.keys(values).sort();
  if (JSON.stringify(keys) !== JSON.stringify([...form.fields].sort()))
    fail("values must exactly match form fields");
  scanSecrets(values);
  return { decision: s.decision, values };
}
