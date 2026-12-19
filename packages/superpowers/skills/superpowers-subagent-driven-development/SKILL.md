---
name: superpowers-subagent-driven-development
version: 7.1.0-junaikey.1
description: Superpowers 子代理開發：每任務派新鮮子代理實作＋兩段審查。
---

# superpowers-subagent-driven-development（JunAiKey 適配）

上游：`obra/superpowers` v7.1.0（MIT，Jesse Vincent），稽核 commit `522986d`（2026-12-11）。Muse 無 Claude Code plugin/hooks 表面，且上游內容觸發執行風險檢查：不複製、不執行上游檔案/scripts/hooks，以原創文字適配方法論。使用者指令與核准邊界優先於本技能：合併、刪除、寄送、付款、密鑰、部署、migration 永遠逐項經 DingJun 核准；與 Ponytail 並存（流程嚴謹、實作最小）。繁體中文為主。

## 流程
- 每任務：派工（含完整規格與上下文）→ 實作子代理提問/實作/自檢 → 規格符合審查 → 品質審查 → 修正迴圈至通過。
- 子任務推理走免費 API 分流（free_router 預留計數、Groq 白名單、不得計費）；結果須工具驗證。
- 不平行派會改同一檔案的任務；合併仍逐 PR 核准。
