/**
 * JunAiKey · Meta Model API Responses client
 *
 * Endpoint: POST https://api.meta.ai/v1/responses (OpenAI-compatible).
 * Use for agentic multi-step work: reasoning carries across turns
 * (stateless encrypted replay), previous_response_id manages history,
 * built-in web_search tool for search grounding, text.format for
 * structured output, max_output_tokens caps generation.
 *
 * ⚠️ Schema provenance: the facts above come from Meta's Chat Completions
 * docs. The exact request/response schema below follows the generic
 * OpenAI Responses API shape and is NOT yet verified against Meta's
 * Responses docs — see README「待驗證清單」before relying on field names.
 *
 * Design rules match meta-model.ts: native fetch (injectable), TypeBox
 * AOT validation (no Zod), unsupported parameters throw before sending
 * (never silently dropped), API key from options/env MODEL_API_KEY only,
 * never logged.
 */
import { Type, type Static } from "@sinclair/typebox";
import { TypeCompiler } from "@sinclair/typebox/compiler";
import {
  DEFAULT_MODEL,
  MetaModelError,
  ReasoningEffortSchema,
  UnsupportedParameterError,
  type ClientOptions,
  type ReasoningEffort,
} from "./meta-model.ts";

export type { ReasoningEffort };

// ---------------------------------------------------------------- schemas

/** One input item: a message, a tool result, or a replayed prior item. */
export const InputItemSchema = Type.Object(
  {
    type: Type.Optional(Type.String()),
    role: Type.Optional(
      Type.Union([
        Type.Literal("developer"),
        Type.Literal("system"),
        Type.Literal("user"),
        Type.Literal("assistant"),
      ]),
    ),
    content: Type.Optional(
      Type.Union([
        Type.String(),
        Type.Array(
          Type.Object({ type: Type.String() }, { additionalProperties: true }),
        ),
      ]),
    ),
    call_id: Type.Optional(Type.String()),
    output: Type.Optional(Type.String()),
  },
  { additionalProperties: true },
);
export type InputItem = Static<typeof InputItemSchema>;

export type ResponsesInput = string | InputItem[];

export interface FunctionTool {
  type: "function";
  name: string;
  description?: string;
  /** JSON Schema for the arguments object. */
  parameters?: Record<string, unknown>;
  strict?: boolean;
  [key: string]: unknown;
}

/** Built-in search grounding tool (Responses only). */
export interface WebSearchTool {
  type: "web_search";
  [key: string]: unknown;
}

export type ResponsesTool = FunctionTool | WebSearchTool | { type: string; [key: string]: unknown };

/** Shortcut for the built-in web_search tool. */
export function webSearchTool(extra: Record<string, unknown> = {}): WebSearchTool {
  return { type: "web_search", ...extra };
}

export interface JsonSchemaFormat {
  type: "json_schema";
  name: string;
  schema: Record<string, unknown>;
  strict?: boolean;
}

/** Build a text.format structured-output spec. */
export function jsonSchemaFormat(
  name: string,
  schema: Record<string, unknown>,
  strict = true,
): { format: JsonSchemaFormat } {
  if (!name) throw new Error("jsonSchemaFormat: name must be non-empty");
  return { format: { type: "json_schema", name, schema, strict } };
}

export const ResponsesRequestSchema = Type.Object(
  {
    model: Type.String(),
    input: Type.Union([Type.String(), Type.Array(InputItemSchema, { minItems: 1 })]),
    instructions: Type.Optional(Type.String()),
    previous_response_id: Type.Optional(Type.String()),
    tools: Type.Optional(Type.Array(Type.Object({ type: Type.String() }, { additionalProperties: true }))),
    tool_choice: Type.Optional(
      Type.Union([
        Type.Literal("auto"),
        Type.Literal("none"),
        Type.Literal("required"),
        Type.Object(
          { type: Type.Literal("function"), name: Type.String() },
          { additionalProperties: true },
        ),
      ]),
    ),
    max_output_tokens: Type.Optional(Type.Integer({ minimum: 1 })),
    temperature: Type.Optional(Type.Number({ minimum: 0, maximum: 2 })),
    top_p: Type.Optional(Type.Number({ exclusiveMinimum: 0, maximum: 1 })),
    reasoning: Type.Optional(
      Type.Object({ effort: ReasoningEffortSchema }, { additionalProperties: true }),
    ),
    text: Type.Optional(
      Type.Object(
        {
          format: Type.Object(
            {
              type: Type.Union([Type.Literal("text"), Type.Literal("json_schema")]),
              name: Type.Optional(Type.String()),
              schema: Type.Optional(Type.Record(Type.String(), Type.Unknown())),
              strict: Type.Optional(Type.Boolean()),
            },
            { additionalProperties: true },
          ),
        },
        { additionalProperties: true },
      ),
    ),
    stream: Type.Optional(Type.Boolean()),
    safety_identifier: Type.Optional(Type.String({ maxLength: 64 })),
    prompt_cache_key: Type.Optional(Type.String()),
    prompt_cache_retention: Type.Optional(
      Type.Union([Type.Literal("in_memory"), Type.Literal("24h")]),
    ),
  },
  { additionalProperties: false },
);
export type ResponsesRequest = Static<typeof ResponsesRequestSchema>;

export const OutputItemSchema = Type.Object(
  {
    type: Type.String(),
    id: Type.Optional(Type.String()),
    role: Type.Optional(Type.String()),
    status: Type.Optional(Type.String()),
    content: Type.Optional(
      Type.Array(
        Type.Object(
          {
            type: Type.String(),
            text: Type.Optional(Type.String()),
          },
          { additionalProperties: true },
        ),
      ),
    ),
    // function_call items
    call_id: Type.Optional(Type.String()),
    name: Type.Optional(Type.String()),
    arguments: Type.Optional(Type.String()),
  },
  { additionalProperties: true },
);
export type OutputItem = Static<typeof OutputItemSchema>;

export const ResponsesResponseSchema = Type.Object(
  {
    id: Type.String(),
    object: Type.Literal("response"),
    created_at: Type.Optional(Type.Number()),
    model: Type.String(),
    status: Type.Optional(Type.String()),
    output: Type.Array(OutputItemSchema),
    usage: Type.Optional(
      Type.Object(
        {
          input_tokens: Type.Integer(),
          output_tokens: Type.Integer(),
          total_tokens: Type.Integer(),
        },
        { additionalProperties: true },
      ),
    ),
  },
  { additionalProperties: true },
);
export type ResponsesResponse = Static<typeof ResponsesResponseSchema>;

/** One streamed SSE event; `type` discriminates (e.g. response.output_text.delta). */
export interface ResponsesStreamEvent {
  type: string;
  delta?: string;
  response?: ResponsesResponse;
  [key: string]: unknown;
}

const validateRequest = TypeCompiler.Compile(ResponsesRequestSchema);
const validateResponse = TypeCompiler.Compile(ResponsesResponseSchema);

// ---------------------------------------------------------------- helpers

/** Concatenate all output_text parts from message items. */
export function getOutputText(response: ResponsesResponse): string {
  let text = "";
  for (const item of response.output) {
    if (item.type !== "message" || !item.content) continue;
    for (const part of item.content) {
      if (part.type === "output_text" && typeof part.text === "string") text += part.text;
    }
  }
  return text;
}

export interface FunctionCall {
  call_id: string;
  name: string;
  /** Raw JSON string as returned by the model; parse before use. */
  arguments: string;
}

/** Extract function_call items; malformed calls throw explicitly. */
export function getFunctionCalls(response: ResponsesResponse): FunctionCall[] {
  const calls: FunctionCall[] = [];
  for (const item of response.output) {
    if (item.type !== "function_call") continue;
    if (!item.call_id || !item.name || typeof item.arguments !== "string") {
      throw new MetaModelError(0, "Malformed function_call output item", item);
    }
    calls.push({ call_id: item.call_id, name: item.name, arguments: item.arguments });
  }
  return calls;
}

// ---------------------------------------------------------------- options

export interface RespondOptions {
  model?: string;
  /** Standing instructions (developer-level), sent every turn. */
  instructions?: string;
  /** Continue from a prior response; server replays reasoning + history. */
  previous_response_id?: string;
  tools?: ResponsesTool[];
  tool_choice?: "auto" | "none" | "required" | { type: "function"; name: string };
  /** Responses-side output cap (Chat Completions uses max_completion_tokens). */
  max_output_tokens?: number;
  temperature?: number;
  top_p?: number;
  /** Convenience alias, sent as reasoning: { effort }. "none" throws (always reasons). */
  reasoning_effort?: ReasoningEffort | "none";
  reasoning?: { effort: ReasoningEffort | "none"; [key: string]: unknown };
  /** Structured output, e.g. jsonSchemaFormat("answer", schema). */
  text?: { format: JsonSchemaFormat | { type: "text" } };
  safety_identifier?: string;
  prompt_cache_key?: string;
  prompt_cache_retention?: "in_memory" | "24h";
  /** Escape hatch checked by the guard: anything unsupported throws. */
  [key: string]: unknown;
}

/** Chat-Completions-only or documented-unsupported parameters. */
const UNSUPPORTED: Record<string, string> = {
  messages: "Chat Completions parameter; use input",
  max_completion_tokens: "Chat Completions parameter; use max_output_tokens",
  max_tokens: "Chat Completions parameter; use max_output_tokens",
  response_format: "Chat Completions parameter; use text.format",
  stop: "not supported on reasoning models",
  logprobs: "not supported on reasoning models",
  top_logprobs: "requires logprobs, which is not supported",
  logit_bias: "unsupported on reasoning models",
  prediction: "unsupported on reasoning models",
  verbosity: "not implementable without model retraining",
  web_search_options: "use the web_search tool in tools instead",
  modalities: "not supported",
  audio: "no audio output",
  frequency_penalty: "not supported",
  presence_penalty: "not supported",
};

function guardOptions(options: RespondOptions): void {
  for (const key of Object.keys(options)) {
    if (options[key] === undefined) continue;
    if (key in UNSUPPORTED) throw new UnsupportedParameterError(key, UNSUPPORTED[key]);
  }
  if (options.n !== undefined && options.n !== 1) {
    throw new UnsupportedParameterError("n", "only n=1 is supported");
  }
  if (options.reasoning_effort === "none" || options.reasoning?.effort === "none") {
    throw new UnsupportedParameterError(
      "reasoning_effort",
      'reasoning models always reason; "none" returns HTTP 400',
    );
  }
  if (options.temperature !== undefined && options.top_p !== undefined) {
    throw new UnsupportedParameterError(
      "temperature+top_p",
      "adjust only one; defaults (1.0) perform best",
    );
  }
  if (options.top_p !== undefined && (options.top_p <= 0 || options.top_p > 1)) {
    throw new UnsupportedParameterError("top_p", "must satisfy 0 < top_p <= 1");
  }
  if (options.safety_identifier !== undefined && options.safety_identifier.length > 64) {
    throw new UnsupportedParameterError("safety_identifier", "max 64 characters; hash it first");
  }
  const choice = options.tool_choice;
  if (choice && typeof choice === "object") {
    const known = (options.tools ?? []).some(
      (t) => t.type === "function" && (t as FunctionTool).name === choice.name,
    );
    if (!known) {
      throw new UnsupportedParameterError(
        "tool_choice",
        `function "${choice.name}" is not in tools`,
      );
    }
  }
  const format = options.text?.format;
  if (format?.type === "json_schema" && (!format.name || !format.schema)) {
    throw new UnsupportedParameterError("text.format", "json_schema requires name and schema");
  }
}

// ---------------------------------------------------------------- agent loop

export interface AgentTool {
  definition: FunctionTool;
  execute: (args: Record<string, unknown>) => unknown | Promise<unknown>;
}

export interface AgentLoopOptions extends Omit<RespondOptions, "tools"> {
  tools: AgentTool[];
  /** Extra server-side tools passed through (e.g. webSearchTool()). */
  extraTools?: ResponsesTool[];
  /** Hard cap on model turns. Default 8; exceeding throws. */
  maxSteps?: number;
}

export interface AgentLoopResult {
  response: ResponsesResponse;
  outputText: string;
  /** Model turns actually used. */
  steps: number;
}

export class AgentLoopExceededError extends Error {
  readonly maxSteps: number;
  constructor(maxSteps: number) {
    super(`Agent loop exceeded maxSteps=${maxSteps} without a final answer`);
    this.name = "AgentLoopExceededError";
    this.maxSteps = maxSteps;
  }
}

// ---------------------------------------------------------------- client

export interface ResponsesClient {
  respond(input: ResponsesInput, options?: RespondOptions): Promise<ResponsesResponse>;
  respondStream(
    input: ResponsesInput,
    options?: RespondOptions,
  ): AsyncGenerator<ResponsesStreamEvent, void, unknown>;
  agentLoop(input: ResponsesInput, options: AgentLoopOptions): Promise<AgentLoopResult>;
}

const DEFAULT_BASE_URL = "https://api.meta.ai/v1";

export function createResponsesClient(clientOptions: ClientOptions = {}): ResponsesClient {
  const apiKey = clientOptions.apiKey ?? process.env.MODEL_API_KEY;
  if (!apiKey) {
    throw new Error("Meta Model API key missing: pass apiKey or set env MODEL_API_KEY");
  }
  const baseUrl = (clientOptions.baseUrl ?? DEFAULT_BASE_URL).replace(/\/$/, "");
  const defaultModel = clientOptions.model ?? DEFAULT_MODEL;
  const doFetch = clientOptions.fetch ?? fetch;
  const maxRetries = clientOptions.maxRetries ?? 3;
  const retryBaseMs = clientOptions.retryBaseMs ?? 500;
  const sleep =
    clientOptions.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));

  function buildRequest(
    input: ResponsesInput,
    options: RespondOptions,
    stream: boolean,
  ): ResponsesRequest {
    guardOptions(options);
    if (
      (typeof input === "string" && input.length === 0) ||
      (Array.isArray(input) && input.length === 0)
    ) {
      throw new Error("input must be a non-empty string or array");
    }
    const { n: _n, reasoning_effort, reasoning, ...rest } = options;
    const effort = reasoning?.effort ?? reasoning_effort;
    const request = {
      ...rest,
      model: options.model ?? defaultModel,
      input,
      ...(effort !== undefined
        ? { reasoning: { ...reasoning, effort: effort as ReasoningEffort } }
        : {}),
      stream,
    } as ResponsesRequest;
    if (!validateRequest.Check(request)) {
      const first = [...validateRequest.Errors(request)][0];
      throw new Error(`Invalid responses request: ${first?.path} ${first?.message}`);
    }
    return request;
  }

  async function send(request: ResponsesRequest): Promise<Response> {
    let attempt = 0;
    for (;;) {
      const res = await doFetch(`${baseUrl}/responses`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(request),
      });
      if (res.status !== 429 || attempt >= maxRetries) return res;
      const backoff = retryBaseMs * 2 ** attempt + Math.random() * retryBaseMs;
      attempt += 1;
      await sleep(backoff);
    }
  }

  async function throwForStatus(res: Response): Promise<never> {
    let body: unknown;
    try {
      body = await res.json();
    } catch {
      body = await res.text().catch(() => undefined);
    }
    const hint =
      res.status === 400
        ? "invalid parameter or malformed input structure; fix before retrying"
        : res.status === 429
          ? "rate limit exceeded after retries"
          : res.status === 504
            ? "gateway timeout; use respondStream for long generations"
            : "request failed";
    throw new MetaModelError(res.status, `Meta Model API ${res.status}: ${hint}`, body);
  }

  const client: ResponsesClient = {
    async respond(input, options = {}) {
      const res = await send(buildRequest(input, options, false));
      if (!res.ok) await throwForStatus(res);
      const data: unknown = await res.json();
      if (!validateResponse.Check(data)) {
        const first = [...validateResponse.Errors(data)][0];
        throw new MetaModelError(
          0,
          `Malformed responses response: ${first?.path} ${first?.message}`,
          data,
        );
      }
      return data as ResponsesResponse;
    },

    async *respondStream(input, options = {}) {
      const res = await send(buildRequest(input, options, true));
      if (!res.ok) await throwForStatus(res);
      if (!res.body) throw new MetaModelError(0, "Streaming response has no body");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let idx: number;
        while ((idx = buffer.indexOf("\n")) >= 0) {
          const line = buffer.slice(0, idx).trim();
          buffer = buffer.slice(idx + 1);
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (payload === "[DONE]") return;
          const event = JSON.parse(payload) as ResponsesStreamEvent;
          if (typeof event.type !== "string") {
            throw new MetaModelError(0, "Malformed stream event: missing type", event);
          }
          yield event;
        }
      }
    },

    async agentLoop(input, options) {
      const { tools, extraTools = [], maxSteps = 8, ...respondOptions } = options;
      if (!Number.isInteger(maxSteps) || maxSteps < 1) {
        throw new Error("maxSteps must be a positive integer");
      }
      const byName = new Map(tools.map((t) => [t.definition.name, t]));
      if (byName.size !== tools.length) throw new Error("duplicate agent tool name");
      const definitions: ResponsesTool[] = [...tools.map((t) => t.definition), ...extraTools];

      let currentInput: ResponsesInput = input;
      let previousId: string | undefined = respondOptions.previous_response_id as
        | string
        | undefined;
      for (let step = 1; step <= maxSteps; step += 1) {
        const response = await client.respond(currentInput, {
          ...respondOptions,
          tools: definitions,
          previous_response_id: previousId,
        });
        const calls = getFunctionCalls(response);
        if (calls.length === 0) {
          return { response, outputText: getOutputText(response), steps: step };
        }
        if (step === maxSteps) break;
        const outputs: InputItem[] = [];
        for (const call of calls) {
          const tool = byName.get(call.name);
          if (!tool) throw new Error(`Model called unknown tool "${call.name}"`);
          let args: Record<string, unknown>;
          try {
            args = JSON.parse(call.arguments) as Record<string, unknown>;
          } catch {
            throw new Error(
              `Tool "${call.name}" arguments are not valid JSON: ${call.arguments}`,
            );
          }
          const result = await tool.execute(args);
          outputs.push({
            type: "function_call_output",
            call_id: call.call_id,
            output: typeof result === "string" ? result : JSON.stringify(result),
          });
        }
        currentInput = outputs;
        previousId = response.id;
      }
      throw new AgentLoopExceededError(maxSteps);
    },
  };
  return client;
}
