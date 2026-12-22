---
name: cloudflare-agent-tracing
version: 1.0.0-junaikey.1
description: Cloudflare Agent tracing（JunAiKey 適配，metadata-only 安全子集）。Worker/Agent 以 otlp binding 收 session/model/tool trace；預設 content:false 只留 metadata，不記錄 prompt/response/tool payload；部署 production、開啟帳號層 agent tracing、調 sampling 逐項核准。
---

# Cloudflare Agent tracing（JunAiKey 適配）

2026-12-23 沙箱實測：`agents@0.38.0` + AI SDK mock model + `memoryExporter()`，
本機 workerd（wrangler 4.177.0 `--local`）未部署、未開帳號設定、未送任何內容出機。
`content:false` 全關五類 → 2 spans（invoke_agent + chat）1,498 B，prompt/system
標記字串不在 spans；對照 `content:true` → 1,882 B 且標記出現，證明開關有效。

## 安全子集（定版邊界）

- **metadata-only 為唯一預設**：`content:false` 且 `messages/systemInstructions/
  tools/toolCalls/errors` 全明寫 `false`（類別選項會覆蓋 `content`，只寫 content
  一行日後加欄易漏）。工具名、token 用量、時序、status 恆記錄——agentName/agentId/
  conversationId 不得含個資、使用者輸入或可識別個人之值。
- **內容全記是上游預設**：一旦設 `tracing`，messages、system instructions、tool
  定義、tool 參數/結果、errors（≤500 字）預設全記錄供 session replay。升級
  `agents` ≥0.37（Pi 由 metadata-only 反轉為全記）前先確認 content:false 已在。
- **逐項核准**：帳號層 Observability 開 agent tracing、部署含 otlp binding 的
  Worker、sampling 調整、外部 OTLP destination 匯出、任何 content 類別改 true。
- 本機 `wrangler dev --local` 不支援 otlp binding（wrangler 明示 not supported）；
  本機驗證用 `memoryExporter()`，不以 `remote:true` 連正式帳號試。
- trace 不是完整/無損紀錄，payload 有 span 大小上限會截斷；不作稽核證據。

## 接法（plain Worker + AI SDK）

```jsonc
// wrangler.jsonc（需 wrangler ≥4.172）
{ "otlp": { "binding": "OTLP" },
  "observability": { "enabled": true, "traces": { "enabled": true, "head_sampling_rate": 0.1 } } }
```

```ts
import { otlpTracing } from "agents/observability";
import { wrapAISDK } from "agents/observability/ai";

const tracing = otlpTracing({
  exporter: env.OTLP, agentName: "junaikey-agent",
  content: false, messages: false, systemInstructions: false,
  tools: false, toolCalls: false, errors: false,
});
const { generateText } = wrapAISDK(ai, { tracing });
// plain Worker 須自行 flush；串流等 finishReason 後再 flush
ctx.waitUntil(tracing.flush());
```

Think/AIChatAgent：class 上 `tracing = { exporter: this.env.OTLP, content: false, … }`
（`@cloudflare/think` ≥0.26、`agents` ≥0.37），框架自動 flush；同一 config 物件
參照共用，spans 才巢狀同 trace。Flue v3：`piHarness = { tracing: { exporter: env.OTLP, content: false } }`。
未設 tracing 不送 OTLP、SDK 不自動發現 binding；舊 Workers custom spans 不再進
Agents view。

## 成本（2026-12-23 查證）

Agent traces 計入 Cloudflare Observability 共用 ingestion/storage 額度、保留 7 天。
Free：0.5 GB/日 ingestion、7 天保留、超額停止 ingest 至 00:00 UTC（不扣款、
不可加購）；Paid：50 GB/週期 + 10 GB-month，超額 $0.25/GB、$0.10/GB-month。
預設每 run 全 trace（帳號層 sampling，trace ID 整條抽樣）；metadata-only 單 run
約 1.5 KB 量級，Free 額度綽綽有餘，風險在與 Workers logs/traces 共用同一池。
DingJun 帳號現況：Workers/DO US$1 硬上限 Free 不可用、預算警示 US$0.80/US$1.00
email-only——啟用前先確認帳號方案，Paid 帳號開全量前先設 sampling。

## 隱私評估

- content:false 後仍留：agent/session 識別、model、tool 名、token、時序、status、
  response id。conversationId 用隨機/雜湊值，不用 email/姓名/訂單號。
- errors:false 一併關：錯誤描述可能夾帶輸入片段。
- 匯出外部 destination 時 spans 含所記錄內容；metadata-only 下風險低，仍逐項核准。
- Workers traces 與 agent traces 分開存、獨立抽樣；message/tool 內容不進 Workers traces。

來源：developers.cloudflare.com/agents/runtime/observability/tracing（2026-12-17 更新）、
changelog 2026-12-17 agent-tracing、agents@0.37.0 release notes、Observability pricing。
