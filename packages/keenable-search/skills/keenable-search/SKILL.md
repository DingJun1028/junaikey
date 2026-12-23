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

## 用法
- `python3 ~/workspace/custom-connectors/custom.keenable/bin/keenable.py usage`
- `python3 ~/workspace/custom-connectors/custom.keenable/bin/keenable.py search "<公開非敏感查詢>"`
- `python3 ~/workspace/custom-connectors/custom.keenable/bin/keenable.py fetch <https-url>`
- 連接器文件：`~/workspace/custom-connectors/custom.keenable/CONNECTOR.md`（2026-12-23 已註冊連通，含護欄與驗證步驟）
