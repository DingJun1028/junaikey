# @junaikey/harness — Sakana Code 對照模組

DingJun「加入」：原生實作，**未 vendoring 上游碼**。

## 查證（2026-12-16）
- Sakana Code 核心引擎＋CLI：GitHub Apache-2.0；CLI macOS/Linux，Windows 未支援。
- 控制迴圈／工具／middleware／UI 可換外掛；自訂 middleware 以 WebAssembly 撰寫，介面在 `wit/tool`、`wit/middleware`、`wit/engine`。
- system prompt 為內建 middleware 模板，可讀可改寫；另有 AGENTS.md／skills。
- 邊界：Fugu Max v2 為 hosted API（需登入/API key），非開源權重；Apache-2.0 只涵蓋核心+CLI，不必然含桌面 app/模型/外掛。隱私政策預設可能以 API 輸入輸出訓練——JunAiKey 不接其 API、不送資料。

## 對照
| Sakana Code | JunAiKey harness |
|---|---|
| 可換 middleware（WASM） | `use()` 同名取代、順序執行、deny 停鏈 fail-closed（TS 介面，未做 WASM 沙箱） |
| system prompt 模板可讀改寫 | `readSystemPrompt/rewriteSystemPrompt` 修訂+SHA-256 綁定，`renderSystemPrompt` 缺變數拋錯 |
| 權限檢查 | 證據閘門掛載點 `mountGate()`：高風險工具（merge/send/delete/publish/pay/login/credential）未掛載即 deny，掛載後依 `@junaikey/evidence-gate` verify() |
| engine/tools/ui 外掛槽 | `PluginSlot` 型別定版，實作待後續 |

不取代人的最終核准：閘門 ALLOW 仍須 DingJun 逐項核准合併/寄送/刪除/發布/付款。
TypeBox 驗證（不用 Zod）。
