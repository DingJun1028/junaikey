# JunAiKey · Meta Model API 串接模組

Meta Model API **Chat Completions + Responses** 的 TypeScript client。端點 `https://api.meta.ai/v1`，OpenAI 相容；模型 `muse-spark-1.3`（另有 Muse Wonder / Muse Ember），皆為推理模型，永遠推理。

設計原則：原生 `fetch`（不綁 OpenAI SDK、可注入方便測試）、TypeBox AOT 驗證（不用 Zod）、不支援參數送出前明確 throw（不 silent fallback）、API key 只從參數或環境變數讀、永不 log。

## 安裝

```bash
npm install @sinclair/typebox
export MODEL_API_KEY="你的 key"   # 不要寫死在程式碼
```

Node ≥ 22（原生 fetch、型別剝離執行 TS）。

## 快速開始

### 單輪 chat

```ts
import { createMetaModelClient } from "./src/meta-model.ts";

const client = createMetaModelClient(); // key 讀 env MODEL_API_KEY

const res = await client.chat([
  { role: "developer", content: "繁體中文為主，精簡直接" },
  { role: "user", content: "TCP 與 UDP 三個差異？" },
]);
console.log(res.choices[0].message.content);
```

`developer` 是最高優先角色（persona／格式／邊界放這裡）；`system` 只是 OpenAI 相容同級，優先用 `developer`。API 無狀態，每輪送完整 `messages`。

### 串流（長生成必開）

非串流逾時回 HTTP 504，串流豁免。`chatStream` 是 async generator，逐 token 產出：

```ts
for await (const delta of client.chatStream([
  { role: "user", content: "寫一篇 ESG GO 介紹" },
])) {
  process.stdout.write(delta);
}
```

### 多輪對話

```ts
import { Conversation } from "./src/meta-model.ts";

const convo = new Conversation(client, {
  developer: "你是萬能代理 OmniAgent，繁體中文為主",
  maxMessages: 40,                       // 滑動視窗，developer 永遠保留
  summarize: async (trimmed) => null,    // 可選：回傳摘要字串保留脈絡
});

await convo.send("什麼是 5T 協議？");
for await (const d of convo.sendStream("再舉一個例子")) process.stdout.write(d);
```

修剪以 user/assistant 成對進行，保持對話結構合法（結構不合法 API 回 400；tool_calls 歷史必須與對應 tool 訊息成對重播）。

## 參數表

| 參數 | 型別 | 預設 | 說明 |
|---|---|---|---|
| `model` | string | `muse-spark-1.3` | client 層或單次呼叫皆可指定 |
| `temperature` | number 0–2 | 1.0 | 預設最佳；與 `top_p` 只調一個 |
| `top_p` | number (0,1] | 1.0 | `top_p: 0` 回 400 |
| `max_completion_tokens` | integer | 模型決定 | 與輸入共用 context 預算，勿設滿視窗 |
| `reasoning_effort` | minimal/low/medium/high/xhigh/max | Spark 為 high | `"none"` 不支援（永遠推理），守衛直接 throw |
| `seed` | integer | null | 已棄用，best-effort 確定性 |
| `prompt_cache_retention` | `in_memory` / `24h` | null | prompt cache 保留提示 |
| `safety_identifier` | string ≤64 | null | 終端使用者識別，先 hash 再送 |
| `prompt_cache_key` | string | null | 分組提升 cache 命中 |

**不支援（送出前 throw `UnsupportedParameterError`）**：`n > 1`、`stop`、`logprobs` / `top_logprobs`、`logit_bias`、`prediction`、`verbosity`、`web_search_options`、`modalities`、`audio`、`frequency_penalty`、`presence_penalty`、`max_output_tokens`（Responses 專用）、`text.format`（Responses 專用，結構化輸出用 `response_format`）。

## 錯誤處理

| 狀態 | 意義 | client 行為 |
|---|---|---|
| 400 | 參數／結構不合法、context 超限 | throw `MetaModelError`（含 body），修正後再送 |
| 429 | 限流 | 指數退避＋jitter 自動重試（預設 3 次，`maxRetries` 可調），耗盡才 throw |
| 504 | 非串流逾時 | throw，提示改用 `chatStream` |

回應格式不符 schema 時 throw 明確錯誤，不回傳半成品。

## 與 Genkit / Vertex 並列路由建議

Meta Model API 是 OpenAI 相容端點，在 JunAiKey 架構中定位為**多供應商路由的一員**，與 Google Genkit / Vertex AI 並列：

- **單輪問答、摘要、分類**：Chat Completions 足夠，成本與延遲可控。
- **備援／降級**：主供應商 429/504 時切換到 Meta（或反之）；本模組的 429 退避先吸收短暫限流，耗盡才交給路由層換供應商。
- **統一介面**：路由層以 `chat(messages, options)` 形狀對齊各供應商，developer 指令集中管理，確保 persona 與格式一致。
- **safety_identifier**：多租戶場景（ESG GO 企業客戶）送 hash 後的租戶 id，讓政策執行精準到租戶而非整個 app。

## Responses API（`src/responses.ts`）

agentic 多步工作走 Responses：推理跨輪延續（stateless encrypted replay）、`previous_response_id` 管理歷史、內建 `web_search` 工具做搜尋 grounding、`text.format` 結構化輸出、`max_output_tokens` 控生成上限。

> ⚠️ **schema 依 OpenAI 相容形狀，待以 Meta Responses 文件驗證**（見下方清單）。已確認事實僅：跨輪推理、`previous_response_id`、`web_search` 工具、`text.format` 屬 Responses、`max_output_tokens` 屬 Responses、base_url 與模型、`reasoning_effort: "none"` 回 400。

```ts
import {
  createResponsesClient, getOutputText, webSearchTool, jsonSchemaFormat,
} from "./src/responses.ts";

const client = createResponsesClient(); // key 讀 env MODEL_API_KEY

// 單次 + 續輪（歷史由 previous_response_id 管理，不必重送）
const first = await client.respond("什麼是 5T 協議？", { instructions: "繁體中文為主" });
console.log(getOutputText(first));
const next = await client.respond("再舉一個例子", { previous_response_id: first.id });

// 串流事件（逐事件 async generator）
for await (const event of client.respondStream("寫一篇 ESG GO 介紹")) {
  if (event.type === "response.output_text.delta") process.stdout.write(event.delta ?? "");
}

// agent 工具迴圈：function tools + 執行 callback，maxSteps 上限明確 throw
const result = await client.agentLoop("台北天氣？", {
  instructions: "繁體中文為主",
  maxSteps: 8,
  extraTools: [webSearchTool()],
  tools: [{
    definition: {
      type: "function", name: "get_weather", description: "查天氣",
      parameters: { type: "object", properties: { city: { type: "string" } }, required: ["city"] },
    },
    execute: async (args) => ({ city: args.city, condition: "晴" }),
  }],
});
console.log(result.outputText, result.steps);

// 結構化輸出
await client.respond("輸出 JSON", {
  text: jsonSchemaFormat("answer", {
    type: "object",
    properties: { summary: { type: "string" } },
    required: ["summary"], additionalProperties: false,
  }),
});
```

守衛同 Chat 版風格：Chat 專用參數（`messages`、`max_completion_tokens`、`response_format`）與不支援參數送出前 throw；`tool_choice` 指定的 function 不在 `tools` 內也 throw；agentLoop 未知工具、arguments 非 JSON、超過 `maxSteps` 皆明確 throw，不 silent fallback。429 退避重試、TypeBox 驗證回應同 Chat 版。

### Chat Completions vs Responses 分流表

| 情境 | 用哪個 | 理由 |
|---|---|---|
| 單輪問答、摘要、分類 | Chat Completions | 簡單、無狀態、成本可控 |
| 簡單多輪對話（自己管歷史） | Chat Completions + `Conversation` | 滑動視窗／摘要自控 |
| agentic 多步工具迴圈、coding assistant | **Responses** + `agentLoop` | 推理跨輪延續，`previous_response_id` 管歷史 |
| 搜尋 grounding | **Responses** + `webSearchTool()` | Chat 版 `web_search_options` 不支援 |
| 結構化 JSON 輸出 | 兩者皆可 | Chat 用 `response_format`；Responses 用 `text.format` |
| 檔案輸入 | **Responses** | Chat 文件指引改走 Responses |
| 長生成 | 兩者皆開串流 | 非串流逾時 504，串流豁免 |

### 待驗證清單（拿到 Meta Responses 文件後逐項核對）

- [ ] 端點路徑 `POST /v1/responses` 與 `object: "response"`
- [ ] `input` 形狀（字串／item 陣列）、`instructions` 欄位名
- [ ] `reasoning: { effort }` 形狀（本模組把 `reasoning_effort` 別名映射至此）
- [ ] `output` item 型別：`message`／`output_text`／`function_call`（`call_id`、`arguments` 為 JSON 字串）
- [ ] `function_call_output` item 形狀（`call_id`、`output`）
- [ ] `tools` function 定義形狀、`web_search` 工具型別字串與可選參數
- [ ] `tool_choice` 值域（`auto`/`none`/`required`/指定 function）
- [ ] `text.format` json_schema 欄位（`name`／`schema`／`strict`）
- [ ] 串流事件型別字串（`response.output_text.delta`、`response.completed` 等）與 `[DONE]` 結尾
- [ ] `usage` 欄位名（`input_tokens`／`output_tokens`／`total_tokens`）
- [ ] `safety_identifier`／`prompt_cache_key`／`prompt_cache_retention` 在 Responses 是否同名支援

## 測試

```bash
npm test          # node:test + mock fetch，19 項（Chat 10 + Responses 9）
npm run typecheck # tsc --noEmit
```

覆蓋：基本 chat、key 只進 header、參數守衛、SSE 串流解析、429 退避重試與耗盡、400 映射、回應驗證、多輪修剪與摘要 hook、串流歷史累積；Responses：基本 respond、`previous_response_id` 續輪、web_search／text.format 透傳、Chat 專用參數守衛、串流事件、agentLoop 兩輪工具迴圈／maxSteps 上限／未知工具與壞 JSON、429 與 malformed。不真的呼叫 API。
