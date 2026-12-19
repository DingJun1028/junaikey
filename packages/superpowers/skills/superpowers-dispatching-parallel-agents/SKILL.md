---
name: superpowers-dispatching-parallel-agents
version: 7.1.0-junaikey.1
description: Superpowers 平行派工：獨立問題域平行派子代理。
---

# superpowers-dispatching-parallel-agents（JunAiKey 適配）

上游：`obra/superpowers` v7.1.0（MIT，Jesse Vincent），稽核 commit `522986d`（2026-12-11）。Muse 無 Claude Code plugin/hooks 表面，且上游內容觸發執行風險檢查：不複製、不執行上游檔案/scripts/hooks，以原創文字適配方法論。使用者指令與核准邊界優先於本技能：合併、刪除、寄送、付款、密鑰、部署、migration 永遠逐項經 DingJun 核准；與 Ponytail 並存（流程嚴謹、實作最小）。繁體中文為主。

## 規則
- 僅當任務彼此獨立、無共享狀態、順序無關時平行。
- 每派工：聚焦範圍、完整上下文、明確產出與限制。
- 回收後整合驗證，查衝突與遺漏，跑完整測試。
