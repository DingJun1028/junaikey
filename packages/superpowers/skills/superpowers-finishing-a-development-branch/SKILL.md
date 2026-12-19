---
name: superpowers-finishing-a-development-branch
version: 7.1.0-junaikey.1
description: Superpowers 收尾分支：測試通過後呈現合併/PR/保留選項。
---

# superpowers-finishing-a-development-branch（JunAiKey 適配）

上游：`obra/superpowers` v7.1.0（MIT，Jesse Vincent），稽核 commit `522986d`（2026-12-11）。Muse 無 Claude Code plugin/hooks 表面，且上游內容觸發執行風險檢查：不複製、不執行上游檔案/scripts/hooks，以原創文字適配方法論。使用者指令與核准邊界優先於本技能：合併、刪除、寄送、付款、密鑰、部署、migration 永遠逐項經 DingJun 核准；與 Ponytail 並存（流程嚴謹、實作最小）。繁體中文為主。

## 流程
- 先驗證測試全綠。
- 呈現選項：本機合併、推分支開 PR、保留、捨棄（捨棄須確認）。
- 合併/推送/刪除分支皆逐項經 DingJun 核准，不自動執行。
