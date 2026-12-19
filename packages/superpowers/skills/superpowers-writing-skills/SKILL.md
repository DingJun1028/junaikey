---
name: superpowers-writing-skills
version: 7.1.0-junaikey.1
description: Superpowers 寫技能：以 TDD 方式撰寫與驗證新技能。
---

# superpowers-writing-skills（JunAiKey 適配）

上游：`obra/superpowers` v7.1.0（MIT，Jesse Vincent），稽核 commit `522986d`（2026-12-11）。Muse 無 Claude Code plugin/hooks 表面，且上游內容觸發執行風險檢查：不複製、不執行上游檔案/scripts/hooks，以原創文字適配方法論。使用者指令與核准邊界優先於本技能：合併、刪除、寄送、付款、密鑰、部署、migration 永遠逐項經 DingJun 核准；與 Ponytail 並存（流程嚴謹、實作最小）。繁體中文為主。

## 流程
- 先測無技能時代理的失敗模式（RED），再寫最小技能內容（GREEN），找漏洞補強（REFACTOR）。
- description 只寫觸發時機不摘要流程；名稱動詞開頭、僅字母數字連字號。
- 技能放 ~/workspace/custom-skills/，寫後以 skill_search 驗證可發現、密鑰掃描乾淨。
