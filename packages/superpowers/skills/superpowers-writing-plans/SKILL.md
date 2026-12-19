---
name: superpowers-writing-plans
version: 7.1.0-junaikey.1
description: Superpowers 實作計畫：把核准設計拆成可逐項驗證的小任務。
---

# superpowers-writing-plans（JunAiKey 適配）

上游：`obra/superpowers` v7.1.0（MIT，Jesse Vincent），稽核 commit `522986d`（2026-12-11）。Muse 無 Claude Code plugin/hooks 表面，且上游內容觸發執行風險檢查：不複製、不執行上游檔案/scripts/hooks，以原創文字適配方法論。使用者指令與核准邊界優先於本技能：合併、刪除、寄送、付款、密鑰、部署、migration 永遠逐項經 DingJun 核准；與 Ponytail 並存（流程嚴謹、實作最小）。繁體中文為主。

## 流程
- 每任務 2–5 分鐘量級：檔案路徑、具體步驟、驗證指令、預期結果。
- 先寫失敗測試→實作→通過→提交的節奏入計畫。
- 無佔位符（不寫「之後補」「類似上一步」）；型別/介面跨任務一致。
- 計畫含里程碑與驗收，對照 DingJun 里程碑建設表慣例。
