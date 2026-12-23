---
name: keenable-search
version: 1.0.0-junaikey.1
description: Keenable 輔助搜索（JunAiKey 適配，2026-12-23 已註冊連通）：公開查詢的一手信源/海外資源/多渠道交叉核驗，免費 100,000 次/月、本機 90,000 硬停、402/429 硬停不換帳號、不綁卡不得計費。隱私邊界：Keenable 全記錄查詢且無保存期限，只作公開查詢，禁送個資/密鑰/未公開專案內容，查詢先假名化，結果回原站核對、不作唯一信源。
---

# Keenable 輔助搜索（JunAiKey 適配）

公開查詢的輔助搜索：一手信源、海外資源/熱點、多渠道交叉核驗。不取代現有搜索，結果回原站核對、不作唯一信源。

## 護欄（不可放寬）
- 免費層每月 100,000 次（search＋fetch 合計）；本機計數 90%（90,000）硬停；402/429 硬停，不換帳號、不重試繞過；不綁卡、不開自動儲值、不得計費。
- 禁送個資、密鑰、未公開專案內容、敏感文件 URL/prompt；查詢先假名化。Keenable 全記錄查詢且無保存期限。
- Key 只經安全卡入庫，不進聊天/檔案/指令參數；helper 以 surrogate 注入、永不印出。

## 前置與取得方式（helper 為 local-only，不隨倉庫散布）
- helper `keenable.py` 不在本倉庫、fresh checkout 沒有此檔：它依賴 Muse custom-connector 的 surrogate 憑證注入（provider `custom.keenable`）與本機 usage-state 月計數，刻意不入倉，避免誘使把 key 寫進檔案或指令參數。
- Muse 環境取得方式：以 custom connector 註冊 Keenable（key 經安全卡入庫、host `api.keenable.ai`、api_key header `X-API-Key`，值不進聊天/檔案），helper 置於本機 `~/workspace/custom-connectors/custom.keenable/bin/keenable.py`（local-only）。
- 非 Muse 環境：自行向 Keenable 註冊取得自己的 key，以環境變數或密鑰管理注入自有 client，呼叫 `https://api.keenable.ai` 的 `/v1/search`、`/v1/fetch`（`X-API-Key` header），並自行實作本檔護欄（90% 硬停、402/429 硬停、敏感樣式拒送）；key 不寫入檔案、版本庫或聊天。

## 用法（本機 Muse 環境，local-only）
- `python3 ~/workspace/custom-connectors/custom.keenable/bin/keenable.py usage`
- `python3 ~/workspace/custom-connectors/custom.keenable/bin/keenable.py search "<公開非敏感查詢>"`
- `python3 ~/workspace/custom-connectors/custom.keenable/bin/keenable.py fetch <https-url>`
- 連接器文件：repo 相對路徑 `packages/keenable/CONNECTOR.md`（本機正典 `~/workspace/custom-connectors/custom.keenable/CONNECTOR.md`，local-only；2026-12-23 已註冊連通，含護欄與驗證步驟）
