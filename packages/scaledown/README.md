# @junaikey/scaledown — ScaleDown 例行任務路由

查證（2026-12-16）：ScaleDown 五款單一任務 Constrained Decoding Models
（Classify / Extract / Toolcall / Summarize / Compress）經自家 API
`https://api.scaledown.ai` 免費無限至 **2026-12-31**，之後 $0.05/1M input
tokens、output 免費。來源：官方文件 https://docs.scaledown.ai/introduction
與 2026-12-15 融資公告（Menlo Ventures 領投 $5M pre-seed）。

## 需要金鑰（尚未設定）
官方文件明示需 API key：至 scaledown.ai 登入、dashboard 自助建立，
以環境變數 `SCALEDOWN_API_KEY` 注入（永不入 repo / 對話）。
**無金鑰時本模組不假裝可用**：`route()` 降級 `frontier` 並明示
`missing_api_key`；直接呼叫方法會 throw `ScaleDownConfigError`。

## 路由
```ts
import { ScaleDownClient } from "@junaikey/scaledown";
const sd = new ScaleDownClient(); // 讀 env SCALEDOWN_API_KEY
const d = sd.route("classify");   // 窗口內+有金鑰 → scaledown；否則 frontier+reason
if (d.target === "scaledown") await sd.classify(text, labels);
```
窗口結束後預設不自動付費（`free_window_ended` 降級）；
核准付費才傳 `{ allowPaid: true }`。

## 端點（官方文件）
| 模型 | 端點 |
|---|---|
| Classify | `POST /classify` |
| Extract / Summarize / Toolcall | `POST /v1/chat/completions`（model 欄） |
| Compress | `POST /compress/raw/` |
| 清單 | `GET /v1/models` |

認證 `x-api-key` header。未驗證項：無金鑰，live 呼叫未跑；
`scripts/live-verify.mjs` 待金鑰注入後執行。
