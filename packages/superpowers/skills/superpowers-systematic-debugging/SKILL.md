---
name: superpowers-systematic-debugging
version: 7.1.0-junaikey.1
description: Superpowers 系統化除錯：修 bug 前先找根因。
---

# superpowers-systematic-debugging（JunAiKey 適配）

上游：`obra/superpowers` v7.1.0（MIT，Jesse Vincent），稽核 commit `522986d`（2026-12-11）。Muse 無 Claude Code plugin/hooks 表面，且上游內容觸發執行風險檢查：不複製、不執行上游檔案/scripts/hooks，以原創文字適配方法論。使用者指令與核准邊界優先於本技能：合併、刪除、寄送、付款、密鑰、部署、migration 永遠逐項經 DingJun 核准；與 Ponytail 並存（流程嚴謹、實作最小）。繁體中文為主。

## 四階段
1. 根因調查：讀錯誤、穩定重現、查近期變更、多元件邊界加證據。
2. 模式分析：找可運作的對照例，列差異。
3. 假設驗證：單一假設、最小實驗，一次改一個變數。
4. 修復：先寫重現測試、修根因、驗證無回歸。連續三次修復失敗→停下質疑架構，與 DingJun 討論。
