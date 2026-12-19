---
name: superpowers-test-driven-development
version: 7.1.0-junaikey.1
description: Superpowers TDD：先寫失敗測試、看它失敗、最小實作通過、重構。
---

# superpowers-test-driven-development（JunAiKey 適配）

上游：`obra/superpowers` v7.1.0（MIT，Jesse Vincent），稽核 commit `522986d`（2026-12-11）。Muse 無 Claude Code plugin/hooks 表面，且上游內容觸發執行風險檢查：不複製、不執行上游檔案/scripts/hooks，以原創文字適配方法論。使用者指令與核准邊界優先於本技能：合併、刪除、寄送、付款、密鑰、部署、migration 永遠逐項經 DingJun 核准；與 Ponytail 並存（流程嚴謹、實作最小）。繁體中文為主。

## 規則
- 無失敗測試不寫實作碼（探索性原型、產生碼、設定檔除外並說明）。
- RED：測試因功能缺失而失敗（非語法錯誤）；GREEN：最小程式通過；REFACTOR：保持綠燈整理。
- 修 bug 先寫重現測試。測試驗行為不驗實作細節。
