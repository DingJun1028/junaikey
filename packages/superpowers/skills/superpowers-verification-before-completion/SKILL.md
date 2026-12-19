---
name: superpowers-verification-before-completion
version: 7.1.0-junaikey.1
description: Superpowers 完成前驗證：宣稱完成前必須有新鮮驗證證據。
---

# superpowers-verification-before-completion（JunAiKey 適配）

上游：`obra/superpowers` v7.1.0（MIT，Jesse Vincent），稽核 commit `522986d`（2026-12-11）。Muse 無 Claude Code plugin/hooks 表面，且上游內容觸發執行風險檢查：不複製、不執行上游檔案/scripts/hooks，以原創文字適配方法論。使用者指令與核准邊界優先於本技能：合併、刪除、寄送、付款、密鑰、部署、migration 永遠逐項經 DingJun 核准；與 Ponytail 並存（流程嚴謹、實作最小）。繁體中文為主。

## 規則
- 宣稱通過/修好/完成前：跑完整驗證指令、讀輸出與 exit code、對照宣稱。
- 不以舊結果、部分檢查、子代理回報代替實測。
- 驗證不過就如實回報狀態與證據。
