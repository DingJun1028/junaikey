---
name: superpowers-diagnosing-superpowers
version: 7.1.0-junaikey.1
description: Superpowers 診斷：技能未觸發/流程異常時排查。
---

# superpowers-diagnosing-superpowers（JunAiKey 適配）

上游：`obra/superpowers` v7.1.0（MIT，Jesse Vincent），稽核 commit `522986d`（2026-12-11）。Muse 無 Claude Code plugin/hooks 表面，且上游內容觸發執行風險檢查：不複製、不執行上游檔案/scripts/hooks，以原創文字適配方法論。使用者指令與核准邊界優先於本技能：合併、刪除、寄送、付款、密鑰、部署、migration 永遠逐項經 DingJun 核准；與 Ponytail 並存（流程嚴謹、實作最小）。繁體中文為主。

## 流程
- 查技能是否可被發現（skill_search）、description 觸發詞是否涵蓋情境、版本是否最新。
- 區分：未載入、載入未遵循、與使用者指令衝突（使用者優先）。
- 修正 description 或流程後以實際任務複驗。
