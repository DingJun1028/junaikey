---
name: superpowers
version: 7.1.0-junaikey.1
description: Superpowers 總綱（JunAiKey 適配 obra/superpowers 7.1，MIT）。任何開發任務開始前使用：先查相關技能、流程技能優先、設計核准後才寫碼。
---

# superpowers（JunAiKey 適配）

上游：`obra/superpowers` v7.1.0（MIT，Jesse Vincent），稽核 commit `522986d`（2026-12-11）。Muse 無 Claude Code plugin/hooks 表面，且上游內容觸發執行風險檢查：不複製、不執行上游檔案/scripts/hooks，以原創文字適配方法論。使用者指令與核准邊界優先於本技能：合併、刪除、寄送、付款、密鑰、部署、migration 永遠逐項經 DingJun 核准；與 Ponytail 並存（流程嚴謹、實作最小）。繁體中文為主。

## 規則
- 任務開始先判斷適用技能（哪怕機率低），流程技能（brainstorming／systematic-debugging）先於實作技能。
- 新功能：brainstorming → 設計核准 → writing-plans → TDD 實作 → code review → verification → finishing-branch。
- 修 bug：systematic-debugging 先找根因，不猜測式修補。
- 子任務執行者不套用總綱的強制查技能流程，依派工規格完成。
- 使用者明示跳過某流程時照辦並記錄；核准門不因本技能放寬。
