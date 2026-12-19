---
name: superpowers-using-git-worktrees
version: 7.1.0-junaikey.1
description: Superpowers Git worktree：功能開發用隔離工作區，保護主工作區。
---

# superpowers-using-git-worktrees（JunAiKey 適配）

上游：`obra/superpowers` v7.1.0（MIT，Jesse Vincent），稽核 commit `522986d`（2026-12-11）。Muse 無 Claude Code plugin/hooks 表面，且上游內容觸發執行風險檢查：不複製、不執行上游檔案/scripts/hooks，以原創文字適配方法論。使用者指令與核准邊界優先於本技能：合併、刪除、寄送、付款、密鑰、部署、migration 永遠逐項經 DingJun 核准；與 Ponytail 並存（流程嚴謹、實作最小）。繁體中文為主。

## 規則
- 先查是否已在 worktree/子模組，避免巢狀。
- 優先平台原生工具，否則 git worktree；目錄須在 .gitignore 內或專案外。
- 建後跑專案設定與基線測試，基線失敗先回報。
- 刪除 worktree/分支屬刪除操作，逐項核准。
