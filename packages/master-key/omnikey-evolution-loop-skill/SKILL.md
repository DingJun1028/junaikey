---
name: omnikey-evolution-loop
version: 0.1.0-draft
status: draft
faction: auditor
description: 萬能鑰匙進化迴路（草稿 0.1.0-draft，待升版核准）。融合 junaikey → omnikey → self-evolution 的單項具名任務五步閉環：開鑰召回 → 逐鎖查核 → 最小完整執行 → 回讀驗證 → learn.py 記帳。觸發詞：/omnikey-loop、進化迴路、閉環驗證。
---

# omnikey-evolution-loop（草稿 0.1.0-draft，未定版）

> **融合來源**：`junaikey`（v1.9.1 母鑰正典）→ `omnikey`（v0.1.0 子鑰匙執行層）→ `self-evolution`（v0.1.0-junaikey.1 記憶／復盤／驗證）。
> **地位宣告**：本技能目前為本機 `draft` 草稿，實戰驗證後須由 DingJun 明確核准才可升版（promote）為正式版並同步至 `DingJun1028/junaikey`。

## 適用場景與邊界
- 單項、具名、可回讀驗證的工程／盤點／審查任務。
- **不放寬核准門**：合併、刪除、寄送、部署、付款、密鑰輪替／撤銷、production migration、unlock 一律逐項核准。
- **僅免費服務護欄**：額度未知／90%／429 硬停不換帳號；Gemini 全停用 fail-closed；金鑰只留 metadata、明文永不入對話／筆記／倉庫。
- **OmniKey 專屬空間狀態**：仍標記「未定（待 DingJun 裁決名稱、slug 與控制台定位）」，不得與現有 JunAiKey 空間混稱。

## 五步閉環骨架

| 步驟 | 動作 | 證據／失敗處理 |
|---|---|---|
| 1. 開鑰召回 | 讀取 `MEMORY.md` 與 `learn.py stats`；標頭顯示 OAAK 化身名（預設【統御本尊】） | 無記憶檔時誠實標 `unknown`，不憑印象編造 |
| 2. 逐鎖查核 | 執行 `junaikey status`、`omnicli`、`skills`（唯讀） | 任何缺口或不可達來源保持 `unknown` / fail-closed，不假綠燈 |
| 3. 最小完整執行 | 依 `superpowers` 流程優先、`ponytail` 最小 diff 完成具名子任務；UI 交付另套 `visual_delivery_qa` | 未授權的高風險操作只列選項與風險，停在核准門前 |
| 4. 回讀驗證 | 重跑對應測試／盤點／`gh` 實查，讀完整輸出與 exit code | 未驗證明說未驗證（例如缺乏實機瀏覽器截圖不宣稱視覺已修好） |
| 5. `learn.py` 記帳 | 以 `learn.py record --skill ... --combo ... --outcome ... --note ...` 記帳；若有新教訓則同步 `MEMORY.md` 與錯題筆記 | 失敗與 `partial` 照記不美化；密鑰形狀永不入帳 |

## 升版條件（Promote Checklist）
- [x] 已完成草稿規格補齊並通過 `junaikey skills` 欄位盤點（零缺口）
- [x] 已完成至少 1 次真實任務閉環實測並留存輸出證據（2026-12-26：雙倉 0 open PR 實查＋`input.css` 5 處 `100dvh` 靜態稽核；`70/70` 技能零缺口）
- [ ] DingJun 明確核准升版至 `0.1.0`（並決定是否開 PR 同步至 `DingJun1028/junaikey`）
