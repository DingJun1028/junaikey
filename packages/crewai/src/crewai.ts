/**
 * JunAiKey · CrewAI AMP API client
 *
 * Each deployed crew has its own base URL: https://your-crew.crewai.com
 * Auth: Bearer token (organization-level or user-scoped), from the crew's
 * Status tab in the CrewAI AMP dashboard.
 *
 * Flow: GET /inputs -> POST /kickoff (returns kickoff_id)
 *       -> GET /status/{kickoff_id} until terminal state.
 *
 * Design rules (per JunAiKey preferences, mirroring @junaikey/meta-model):
 * - Native fetch, no SDK dependency; fetch is injectable for tests.
 * - Explicit failure: missing/invalid config throws before any request,
 *   never silently defaulted.
 * - Token comes from options or env CREWAI_TOKEN only; base URL from
 *   options or env CREWAI_BASE_URL only. Token is never logged.
 * - Responses validated with TypeBox AOT (no Zod). Unknown extra fields
 *   are preserved (additionalProperties) — the live payload shapes are
 *   not yet verified against a real crew (see README 未驗證項).
 */
import { Type, type Static } from "@sinclair/typebox";
import { TypeCompiler } from "@sinclair/typebox/compiler";
import { Value } from "@sinclair/typebox/value";

// ---------------------------------------------------------------- schemas

/** GET /inputs — exact field shape unverified; keep permissive. */
export const InputsResponseSchema = Type.Object(
  {
    inputs: Type.Optional(Type.Array(Type.Unknown())),
  },
  { additionalProperties: true },
);
export type InputsResponse = Static<typeof InputsResponseSchema>;

/** POST /kickoff request body. */
export const KickoffRequestSchema = Type.Object({
  inputs: Type.Record(Type.String(), Type.Unknown()),
});
export type KickoffRequest = Static<typeof KickoffRequestSchema>;

/** POST /kickoff response. */
export const KickoffResponseSchema = Type.Object(
  {
    kickoff_id: Type.String({ minLength: 1 }),
  },
  { additionalProperties: true },
);
export type KickoffResponse = Static<typeof KickoffResponseSchema>;

/**
 * GET /status/{kickoff_id} response. The docs do not pin the state field
 * name; accept `state` or `status`, preserve everything else.
 */
export const StatusResponseSchema = Type.Object(
  {
    state: Type.Optional(Type.String()),
    status: Type.Optional(Type.String()),
    result: Type.Optional(Type.Unknown()),
  },
  { additionalProperties: true },
);
export type StatusResponse = Static<typeof StatusResponseSchema>;

const validateInputs = TypeCompiler.Compile(InputsResponseSchema);
const validateKickoffRequest = TypeCompiler.Compile(KickoffRequestSchema);
const validateKickoffResponse = TypeCompiler.Compile(KickoffResponseSchema);
const validateStatus = TypeCompiler.Compile(StatusResponseSchema);

// ---------------------------------------------------------------- errors

export type CrewAIErrorKind =
  | "bad_request" // 400
  | "unauthorized" // 401
  | "not_found" // 404
  | "validation" // 422
  | "rate_limited" // 429
  | "server" // 5xx
  | "http"; // anything else

function kindForStatus(status: number): CrewAIErrorKind {
  switch (status) {
    case 400:
      return "bad_request";
    case 401:
      return "unauthorized";
    case 404:
      return "not_found";
    case 422:
      return "validation";
    case 429:
      return "rate_limited";
    default:
      return status >= 500 ? "server" : "http";
  }
}

const HINTS: Partial<Record<CrewAIErrorKind, string>> = {
  bad_request: "invalid input format; fix the request before retrying",
  unauthorized: "invalid bearer token; check CREWAI_TOKEN (Status tab)",
  not_found: "crew URL or kickoff_id not found; check CREWAI_BASE_URL",
  validation: "missing required inputs; compare with GET /inputs",
  rate_limited: "rate limited; retries exhausted",
  server: "CrewAI server error",
};

/** HTTP-level failure from the CrewAI AMP API. */
export class CrewAIError extends Error {
  readonly status: number;
  readonly kind: CrewAIErrorKind;
  readonly body: unknown;
  constructor(status: number, body?: unknown) {
    const kind = kindForStatus(status);
    const hint = HINTS[kind];
    super(`CrewAI AMP ${status} (${kind})${hint ? `: ${hint}` : ""}`);
    this.name = "CrewAIError";
    this.status = status;
    this.kind = kind;
    this.body = body;
  }
}

/** Thrown locally, before any request, for missing/invalid configuration. */
export class CrewAIConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CrewAIConfigError";
  }
}

/** Response payload did not match the expected schema. */
export class CrewAIResponseError extends Error {
  readonly body: unknown;
  constructor(what: string, body: unknown, detail: string) {
    super(`CrewAI AMP ${what} response failed validation: ${detail}`);
    this.name = "CrewAIResponseError";
    this.body = body;
  }
}

/** Crew execution reached a terminal failure state. */
export class CrewAIExecutionError extends Error {
  readonly kickoffId: string;
  readonly state: string;
  readonly statusBody: StatusResponse;
  constructor(kickoffId: string, state: string, statusBody: StatusResponse) {
    super(`CrewAI execution ${kickoffId} ended in state "${state}"`);
    this.name = "CrewAIExecutionError";
    this.kickoffId = kickoffId;
    this.state = state;
    this.statusBody = statusBody;
  }
}

/** Polling exceeded the caller's timeout; execution may still be running. */
export class CrewAIPollTimeoutError extends Error {
  readonly kickoffId: string;
  readonly lastState: string | undefined;
  constructor(kickoffId: string, timeoutMs: number, lastState: string | undefined) {
    super(
      `CrewAI execution ${kickoffId} not terminal after ${timeoutMs}ms` +
        (lastState ? ` (last state "${lastState}")` : "") +
        "; it may still be running — poll getStatus() to resume",
    );
    this.name = "CrewAIPollTimeoutError";
    this.kickoffId = kickoffId;
    this.lastState = lastState;
  }
}

// ---------------------------------------------------------------- client

export interface CrewAIClientOptions {
  /** e.g. https://your-crew.crewai.com — or env CREWAI_BASE_URL. */
  baseUrl?: string;
  /** Bearer token — or env CREWAI_TOKEN. Never logged. */
  token?: string;
  /** Injectable fetch for tests. Default: global fetch. */
  fetch?: typeof fetch;
  /** Retries on 429 (and 5xx for idempotent GETs). Default 3. */
  maxRetries?: number;
  /** Base backoff ms; doubles per attempt + jitter. Default 500. */
  retryBaseMs?: number;
  /** Per-request timeout ms. Default 30_000. */
  requestTimeoutMs?: number;
  /** Injectable sleep for tests. */
  sleep?: (ms: number) => Promise<void>;
}

export interface RunAndWaitOptions {
  /** Poll interval ms. Default 2_000. */
  pollIntervalMs?: number;
  /** Overall wait budget ms. Default 300_000 (5 min). */
  timeoutMs?: number;
  /** AbortSignal to cancel polling (does not cancel the crew server-side). */
  signal?: AbortSignal;
  /** Called after each status poll. */
  onPoll?: (status: StatusResponse) => void;
}

const SUCCESS_STATES = new Set(["completed", "complete", "success", "succeeded", "done"]);
const FAILURE_STATES = new Set(["failed", "failure", "error", "cancelled", "canceled"]);

export function stateOf(status: StatusResponse): string | undefined {
  const raw = status.state ?? status.status;
  return typeof raw === "string" ? raw.toLowerCase() : undefined;
}

function env(name: string): string | undefined {
  const v = globalThis.process?.env?.[name];
  return v && v.trim() !== "" ? v : undefined;
}

function resolveBaseUrl(options: CrewAIClientOptions): string {
  const raw = options.baseUrl ?? env("CREWAI_BASE_URL");
  if (!raw) {
    throw new CrewAIConfigError(
      "missing crew base URL: pass baseUrl or set env CREWAI_BASE_URL " +
        "(https://your-crew.crewai.com)",
    );
  }
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new CrewAIConfigError(`invalid crew base URL: ${raw}`);
  }
  const isLocalhost = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (url.protocol !== "https:" && !isLocalhost) {
    throw new CrewAIConfigError(
      `crew base URL must be https (got ${url.protocol}//${url.host}); ` +
        "refusing to send a bearer token over plaintext",
    );
  }
  return raw.replace(/\/+$/, "");
}

function resolveToken(options: CrewAIClientOptions): string {
  const token = options.token ?? env("CREWAI_TOKEN");
  if (!token || token.trim() === "") {
    throw new CrewAIConfigError(
      "missing bearer token: pass token or set env CREWAI_TOKEN " +
        "(from the crew's Status tab in the CrewAI AMP dashboard)",
    );
  }
  return token;
}

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export class CrewAIClient {
  readonly #baseUrl: string;
  readonly #token: string;
  readonly #fetch: typeof fetch;
  readonly #maxRetries: number;
  readonly #retryBaseMs: number;
  readonly #requestTimeoutMs: number;
  readonly #sleep: (ms: number) => Promise<void>;

  constructor(options: CrewAIClientOptions = {}) {
    this.#baseUrl = resolveBaseUrl(options);
    this.#token = resolveToken(options);
    this.#fetch = options.fetch ?? globalThis.fetch;
    if (typeof this.#fetch !== "function") {
      throw new CrewAIConfigError("no fetch available; pass options.fetch");
    }
    this.#maxRetries = options.maxRetries ?? 3;
    this.#retryBaseMs = options.retryBaseMs ?? 500;
    this.#requestTimeoutMs = options.requestTimeoutMs ?? 30_000;
    this.#sleep = options.sleep ?? defaultSleep;
  }

  /** GET /inputs — parameters this crew expects. */
  async getInputs(signal?: AbortSignal): Promise<InputsResponse> {
    const body = await this.#request("GET", "/inputs", undefined, signal);
    if (!validateInputs.Check(body)) {
      throw new CrewAIResponseError("inputs", body, firstError(validateInputs, body));
    }
    return body;
  }

  /** POST /kickoff — start an execution, returns kickoff_id. */
  async kickoff(
    inputs: Record<string, unknown>,
    signal?: AbortSignal,
  ): Promise<KickoffResponse> {
    const payload: KickoffRequest = { inputs };
    if (!validateKickoffRequest.Check(payload)) {
      throw new CrewAIConfigError(
        `kickoff inputs must be a plain object: ${firstError(validateKickoffRequest, payload)}`,
      );
    }
    const body = await this.#request("POST", "/kickoff", payload, signal);
    if (!validateKickoffResponse.Check(body)) {
      throw new CrewAIResponseError("kickoff", body, firstError(validateKickoffResponse, body));
    }
    return body;
  }

  /** GET /status/{kickoff_id} — one status poll. */
  async getStatus(kickoffId: string, signal?: AbortSignal): Promise<StatusResponse> {
    if (!kickoffId || kickoffId.trim() === "") {
      throw new CrewAIConfigError("kickoffId must be a non-empty string");
    }
    const body = await this.#request(
      "GET",
      `/status/${encodeURIComponent(kickoffId)}`,
      undefined,
      signal,
    );
    if (!validateStatus.Check(body)) {
      throw new CrewAIResponseError("status", body, firstError(validateStatus, body));
    }
    return body;
  }

  /**
   * kickoff + poll until terminal state.
   * Resolves with the final status body on success; throws
   * CrewAIExecutionError on failure state, CrewAIPollTimeoutError when the
   * wait budget runs out (execution may still be running server-side).
   * Aborting `signal` stops polling only — it does not cancel the crew.
   */
  async runAndWait(
    inputs: Record<string, unknown>,
    options: RunAndWaitOptions = {},
  ): Promise<StatusResponse> {
    const pollIntervalMs = options.pollIntervalMs ?? 2_000;
    const timeoutMs = options.timeoutMs ?? 300_000;
    const { kickoff_id } = await this.kickoff(inputs, options.signal);
    const deadline = Date.now() + timeoutMs;
    let lastState: string | undefined;

    for (;;) {
      if (options.signal?.aborted) throw abortError(options.signal);
      const status = await this.getStatus(kickoff_id, options.signal);
      options.onPoll?.(status);
      lastState = stateOf(status);
      if (lastState && SUCCESS_STATES.has(lastState)) return status;
      if (lastState && FAILURE_STATES.has(lastState)) {
        throw new CrewAIExecutionError(kickoff_id, lastState, status);
      }
      // Unknown / non-terminal state: keep polling until the budget ends.
      if (Date.now() + pollIntervalMs > deadline) {
        throw new CrewAIPollTimeoutError(kickoff_id, timeoutMs, lastState);
      }
      await this.#sleep(pollIntervalMs);
    }
  }

  async #request(
    method: "GET" | "POST",
    path: string,
    payload: unknown,
    signal?: AbortSignal,
  ): Promise<unknown> {
    // POST /kickoff is not idempotent: retry only 429 (request rejected
    // before execution). GETs also retry 5xx.
    const retryable = (status: number) =>
      status === 429 || (method === "GET" && status >= 500);

    for (let attempt = 0; ; attempt++) {
      const timeout = AbortSignal.timeout(this.#requestTimeoutMs);
      const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
      const res = await this.#fetch(`${this.#baseUrl}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${this.#token}`,
          ...(payload !== undefined ? { "Content-Type": "application/json" } : {}),
        },
        body: payload !== undefined ? JSON.stringify(payload) : undefined,
        signal: combined,
      });

      if (res.ok) return parseBody(res);
      if (!retryable(res.status) || attempt >= this.#maxRetries) {
        throw new CrewAIError(res.status, await parseBody(res).catch(() => undefined));
      }
      const retryAfter = Number(res.headers.get("retry-after"));
      const backoff =
        Number.isFinite(retryAfter) && retryAfter > 0
          ? retryAfter * 1000
          : this.#retryBaseMs * 2 ** attempt + Math.random() * this.#retryBaseMs;
      await this.#sleep(backoff);
      if (signal?.aborted) throw abortError(signal);
    }
  }
}

async function parseBody(res: Response): Promise<unknown> {
  const text = await res.text();
  if (text === "") return {};
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function firstError(
  validator: { Errors: (v: unknown) => Iterable<{ path: string; message: string }> },
  value: unknown,
): string {
  for (const e of validator.Errors(value)) return `${e.path} ${e.message}`;
  return "unknown validation error";
}

function abortError(signal: AbortSignal): unknown {
  return signal.reason ?? new DOMException("Aborted", "AbortError");
}

// Re-export for callers that want raw validation/cleaning.
export { Value };

// CrewAI 1.15.52 saved flow state: read-only inspection & deterministic compare.
export * from "./flow-state.ts";
