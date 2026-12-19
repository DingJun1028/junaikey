---
name: superpowers-requesting-code-review
version: 7.1.0-junaikey.1
description: Superpowers 請求審查：完成任務/合併前派審查者查規格與品質。
---

# superpowers-requesting-code-review（JunAiKey 適配）

上游：`obra/superpowers` v7.1.0（MIT，Jesse Vincent），稽核 commit `522986d`（2026-12-11）。Muse 無 Claude Code plugin/hooks 表面，且上游內容觸發執行風險檢查：不複製、不執行上游檔案/scripts/hooks，以原創文字適配方法論。使用者指令與核准邊界優先於本技能：合併、刪除、寄送、付款、密鑰、部署、migration 永遠逐項經 DingJun 核准；與 Ponytail 並存（流程嚴謹、實作最小）。繁體中文為主。

## 規則
- 提供審查者：需求、變更範圍（base/head）、已知疑慮；不預設結論。
- 嚴重度分級：Critical 立即修、Important 合併前修、Minor 記錄。
- 審查通過不等於合併核准，合併門在 DingJun。
