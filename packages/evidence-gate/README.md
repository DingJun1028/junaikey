# @junaikey/evidence-gate — 證據閘門

將 OpenGuardrail 證據閘門模式加入 JunAiKey（原生實作，未 vendoring 上游碼）。

來源查證（2026-12-16）：Alibaba OpenGuardrail 官方文件
https://alibaba.github.io/open-guardrail/docs/overview/ — Apache-2.0、
v0.1.0-alpha.1 開發預覽（無 production support、無 benchmark）；
GuardrailSpec（1–20 checks）→ Run 凍結政策修訂與操作脈絡 → 提交逐項
verdict＋evidence → 全部 PASS 才 ALLOW，BLOCKED／UNKNOWN／逾期 DENY；
MCP proxy 將 ALLOW 綁確切工具與參數（預設 3600 秒），參數改須重審；
執行工具執行前查核。限制：不驗證證據真偽；未匹配工具預設 pass-through。

## JunAiKey 對照（逐項核准邊界）

| OpenGuardrail | JunAiKey 既有邊界 | 本模組 |
|---|---|---|
| 證據先行 | commit／測試／回讀後才請核准 | `createRun` 凍結 spec 修訂＋工具＋參數雜湊，`decide` 逐項查證據欄位 |
| ALLOW 綁確切參數 | 批次核准照具名範圍、逾時不算數 | canonical JSON → SHA-256；參數一改 `verify` DENY，須重審 |
| 有時限、fail-closed | 核准逾時＝未執行 | TTL 預設 3600s；缺項／BLOCKED／UNKNOWN／逾期一律 DENY |
| 執行查核 | 不靠 agent 自律 | 執行工具動作前呼叫 `verify(decision, tool, args)` |
| 自動閘門 | 合併／寄送／刪除／發布／付款／登入仍逐項等人核准 | 上述類別額外要求人類核准綁同一參數雜湊；人類核准不能推翻 BLOCKED，閘門也不能取代人類最終核准——兩道門都要過 |
| 未匹配 pass-through | 未具名範圍不執行 | 更嚴：無 spec／無 ALLOW 一律 DENY |

證據真偽仍由提交者查證（同上游限制）；閘門只保證完整性、綁定與時限，
不宣稱證據為真。

## 用法

```ts
import { createRun, decide, verify } from "@junaikey/evidence-gate";

const run = createRun(spec, args);            // 凍結工具+參數雜湊
const decision = decide(run, spec, evidence, humanApproval);
// 執行工具動作前：
const { allowed, reasons } = verify(decision, spec.tool, args);
if (!allowed) throw new Error(reasons.join("; "));
```

TypeBox 驗證（不用 Zod）。測試：`npm test`；型別：`npm run typecheck`。
