# @junaikey/crewai — CrewAI AMP 串接模組

JunAiKey TypeScript client for the CrewAI AMP REST API。比照
`@junaikey/meta-model` 最佳實踐：原生 fetch、`@sinclair/typebox`（不用 Zod）、
guards 明確失敗、錯誤型別化、429 退避重試。

## API 要點（來源：docs.crewai.com 使用者提供文件）

- 每個 deployed crew 有獨立 base URL：`https://your-crew.crewai.com`
- Auth：`Authorization: Bearer <token>`；token 分 org-level / user-scoped，
  在 CrewAI AMP dashboard 該 crew 的 **Status tab** 取得
- `GET /inputs` — 查 crew 需要的參數
- `POST /kickoff` — 啟動執行，回 `kickoff_id`
- `GET /status/{kickoff_id}` — 輪詢狀態與結果
- 錯誤碼：200 / 400 / 401 / 404 / 422 / 500
- 文件搜尋 API：`https://docs.crewai.com/.well-known/search?q={query}`；
  索引 `https://docs.crewai.com/llms.txt`

## 環境變數（只載名稱，值永不入對話/repo）

| 名稱 | 用途 |
|---|---|
| `CREWAI_BASE_URL` | crew base URL，如 `https://your-crew.crewai.com` |
| `CREWAI_TOKEN` | Bearer token（Status tab） |

也可由 constructor options 傳入 `baseUrl` / `token`。base URL 非 https
（localhost 除外）直接 throw，拒絕明文送 token。

## 用法

```ts
import { CrewAIClient } from "@junaikey/crewai";

const client = new CrewAIClient(); // 讀 CREWAI_BASE_URL / CREWAI_TOKEN

const inputs = await client.getInputs();          // 先查參數
const { kickoff_id } = await client.kickoff({ topic: "ESG GO" });
const status = await client.getStatus(kickoff_id);

// 或一步到位：kickoff + 輪詢到終態（逾時/取消可控）
const done = await client.runAndWait(
  { topic: "ESG GO" },
  { pollIntervalMs: 2000, timeoutMs: 300_000, onPoll: (s) => console.log(s) },
);
console.log(done.result);
```

## 設計決策

- **重試**：429 一律退避重試（尊重 `Retry-After`）；GET 額外重試 5xx；
  `POST /kickoff` 非冪等，5xx **不**重試，避免重複執行。
- **錯誤型別**：`CrewAIError`（`kind`: bad_request / unauthorized /
  not_found / validation / rate_limited / server / http）、
  `CrewAIConfigError`（本地 guard）、`CrewAIResponseError`（schema 不符）、
  `CrewAIExecutionError`（終態失敗）、`CrewAIPollTimeoutError`
  （帶 `kickoffId`，可之後 `getStatus()` 續查）。
- **取消**：`AbortSignal` 只停本地輪詢，不取消 server 端 crew 執行
  （API 文件未提供 cancel endpoint）。
- **回應 schema 寬容**：未知欄位保留（`additionalProperties`），
  `state`/`status` 兩種狀態欄位名都接受。

## 測試

```bash
npm test        # mock fetch + flow-state，22 測試
npm run typecheck
npm run live-verify            # 需真 env，只讀 GET /inputs
node scripts/live-verify.mjs --kickoff   # 另跑 kickoff + status 一次
```

## 未驗證項（需真 token + crew URL 才能 live 驗證）

1. `GET /inputs` 回應確切形狀（目前假設 `{ inputs: [...] }`，寬容解析）。
2. `POST /kickoff` request body 是否為 `{ inputs: {...} }` 包裝
   （文件只說「with your inputs」）。
3. `GET /status` 狀態欄位名（`state` vs `status`）與終態字彙
   （completed/failed 等假設集合）、`result` 欄位形狀。
4. 429 是否存在、是否有 `Retry-After` header、rate limit 額度。
5. org token 與 user token 的權限差異實測。

live-verify 跑過後，依實際回應收緊 schema 並更新本節。

## Saved flow state 唯讀檢視與比較（CrewAI 1.15.52）

官方 changelog（2026-12-16 查證）：`crewai flow states` 列出已保存
flow 狀態、單一狀態唯讀檢視、persisted states 確定性比較——不必重跑
workflow。本模組 `src/flow-state.ts` 提供對應驗收/除錯工具，**唯讀、
不 kickoff、不改輸入**：

```ts
import {
  crewaiFlowStatesCommand, listSavedFlowStates,
  inspectSavedFlowState, compareSavedFlowStates,
} from "@junaikey/crewai";

crewaiFlowStatesCommand();            // ["crewai","flow","states"]
const states = listSavedFlowStates(payload);   // 確定性排序、deep-frozen
const one = inspectSavedFlowState(payload, "state-id"); // 唯讀檢視
const cmp = compareSavedFlowStates(before, after);
// cmp: { equal, beforeHash, afterHash, changes:[{path,kind,before?,after?}] }
// sorted-key canonical JSON + SHA-256，同輸入必同報告
```

接受 array / `{states:[...]}` / `{flows:[...]}` 與
`state_id`/`flow_id`/`saved_at` 別名。未實跑真 CrewAI flow 驗證 payload
形狀（需真 crew），形狀不符明確 throw `FlowStateError`，不猜測。
