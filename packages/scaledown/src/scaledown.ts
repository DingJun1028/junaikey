/**
 * JunAiKey · ScaleDown 路由模組
 *
 * 查證（2026-12-16）：ScaleDown 五款單一任務 Constrained Decoding Models
 * Classify / Extract / Toolcall / Summarize / Compress，經自家 API
 * https://api.scaledown.ai 免費無限至 2026-12-31（官方公告；時區未明示，
 * 本模組以 UTC 年末為界），之後 $0.05/1M input tokens、output 免費。
 * 官方文件：https://docs.scaledown.ai/introduction（需 API key，dashboard 自助建立）
 *
 * 端點（皆官方文件記載，不捏造）：
 * - Classify：POST /classify {text, labels:[{name,rubric}], ...}
 * - Extract/Summarize/Toolcall：POST /v1/chat/completions（OpenAI 相容，model 欄選）
 * - Compress：POST /compress/raw/ {context, prompt, scaledown:{rate}}
 * - GET /v1/models
 * 認證：x-api-key header（Bearer 亦可）。金鑰只讀 options / env SCALEDOWN_API_KEY，永不記錄。
 *
 * 路由原則：例行單一任務分流 ScaleDown；複雜推理留前沿模型。
 * 無金鑰、或免費窗口結束且未核准付費 → 降級 frontier（明示 reason，不靜默假裝）。
 */
export const SCALEDOWN_BASE_URL = "https://api.scaledown.ai";
export const SCALEDOWN_FREE_UNTIL = "2026-12-31T23:59:59.999Z";
export const SCALEDOWN_MODELS = ["classify", "extract", "toolcall", "summarize", "compress"] as const;
export type ScaleDownModel = (typeof SCALEDOWN_MODELS)[number];
export type RoutineTask = ScaleDownModel;
export type TaskKind = RoutineTask | "reasoning" | "code" | "creative" | "other";

export function isFreeWindow(now: Date = new Date()): boolean {
  return now.getTime() <= Date.parse(SCALEDOWN_FREE_UNTIL);
}

export interface RouteDecision {
  target: "scaledown" | "frontier";
  model?: ScaleDownModel;
  free: boolean;
  reason: "routine_free_window" | "routine_paid_approved" | "missing_api_key" | "free_window_ended" | "not_routine";
}

/** 例行呼叫分流決策（純函數，可測）。allowPaid 預設 false：窗口後不自動花錢。 */
export function routeTask(
  kind: TaskKind,
  opts: { hasApiKey: boolean; now?: Date; allowPaid?: boolean },
): RouteDecision {
  const free = isFreeWindow(opts.now);
  if (!(SCALEDOWN_MODELS as readonly string[]).includes(kind)) {
    return { target: "frontier", free, reason: "not_routine" };
  }
  const model = kind as ScaleDownModel;
  if (!opts.hasApiKey) return { target: "frontier", model, free, reason: "missing_api_key" };
  if (free) return { target: "scaledown", model, free, reason: "routine_free_window" };
  if (opts.allowPaid) return { target: "scaledown", model, free, reason: "routine_paid_approved" };
  return { target: "frontier", model, free, reason: "free_window_ended" };
}

export class ScaleDownConfigError extends Error {}
export class ScaleDownError extends Error {
  readonly status: number;
  readonly body: unknown;
  constructor(status: number, body?: unknown) {
    super(`ScaleDown ${status}${status === 401 ? ": missing/invalid x-api-key (SCALEDOWN_API_KEY)" : status === 429 ? ": rate limited" : ""}`);
    this.name = "ScaleDownError";
    this.status = status;
    this.body = body;
  }
}

export interface ScaleDownOptions {
  apiKey?: string;
  baseUrl?: string;
  fetch?: typeof fetch;
}

export class ScaleDownClient {
  readonly hasApiKey: boolean;
  private readonly apiKey?: string;
  private readonly baseUrl: string;
  private readonly fetchFn: typeof fetch;

  constructor(opts: ScaleDownOptions = {}) {
    this.apiKey = opts.apiKey ?? process.env.SCALEDOWN_API_KEY;
    this.hasApiKey = Boolean(this.apiKey);
    this.baseUrl = (opts.baseUrl ?? SCALEDOWN_BASE_URL).replace(/\/$/, "");
    if (!this.baseUrl.startsWith("https://") && !this.baseUrl.startsWith("http://localhost")) {
      throw new ScaleDownConfigError(`baseUrl must be https: ${this.baseUrl}`);
    }
    this.fetchFn = opts.fetch ?? fetch;
  }

  route(kind: TaskKind, opts: { now?: Date; allowPaid?: boolean } = {}): RouteDecision {
    return routeTask(kind, { hasApiKey: this.hasApiKey, ...opts });
  }

  private async post(path: string, body: unknown): Promise<any> {
    if (!this.apiKey) {
      throw new ScaleDownConfigError(
        "SCALEDOWN_API_KEY 未設定：請至 scaledown.ai dashboard 建立金鑰後以環境變數注入；無金鑰時請走 route() 降級 frontier",
      );
    }
    const res = await this.fetchFn(`${this.baseUrl}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": this.apiKey },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => undefined);
    if (!res.ok) throw new ScaleDownError(res.status, data);
    return data;
  }

  /** POST /classify — labels 每項 {name, rubric(yes/no 問句)} */
  classify(text: string, labels: { name: string; rubric: string }[], extra: Record<string, unknown> = {}) {
    if (!labels.length) throw new ScaleDownConfigError("classify labels 不可為空（官方 422）");
    return this.post("/classify", { text, labels, ...extra });
  }

  private chat(model: string, messages: unknown[], extra: Record<string, unknown> = {}) {
    return this.post("/v1/chat/completions", { model, messages, ...extra });
  }

  /** Extract：response_format JSON schema 定義欄位 */
  extract(text: string, schema: Record<string, unknown>) {
    return this.chat("extract", [{ role: "user", content: text }], {
      response_format: { type: "json_schema", json_schema: { name: "extract", schema } },
    });
  }

  summarize(text: string, instructions?: string, maxTokens?: number) {
    const messages = [
      ...(instructions ? [{ role: "system", content: instructions }] : []),
      { role: "user", content: text },
    ];
    return this.chat("summarize", messages, maxTokens ? { max_tokens: Math.min(maxTokens, 4000) } : {});
  }

  /** Toolcall：tools 為 OpenAI tool 定義；回傳 tool_calls 格式 */
  toolcall(messages: unknown[], tools: unknown[]) {
    if (!tools.length) throw new ScaleDownConfigError("toolcall tools 不可為空");
    return this.chat("toolcall", messages, { tools });
  }

  /** POST /compress/raw/ — rate "auto" 或 0–1（移除比例） */
  compress(context: string, prompt: string, rate: "auto" | number = "auto") {
    if (typeof rate === "number" && (rate < 0 || rate > 1)) {
      throw new ScaleDownConfigError("compress rate 須為 \"auto\" 或 0–1");
    }
    return this.post("/compress/raw/", { context, prompt, scaledown: { rate } });
  }

  async listModels(): Promise<any> {
    if (!this.apiKey) throw new ScaleDownConfigError("SCALEDOWN_API_KEY 未設定");
    const res = await this.fetchFn(`${this.baseUrl}/v1/models`, {
      headers: { "x-api-key": this.apiKey },
    });
    const data = await res.json().catch(() => undefined);
    if (!res.ok) throw new ScaleDownError(res.status, data);
    return data;
  }
}
