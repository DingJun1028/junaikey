---
name: superpowers-executing-plans
version: 7.1.0-junaikey.1
description: Superpowers 執行計畫：依計畫逐項實作並在檢查點回報。
---

# superpowers-executing-plans（JunAiKey 適配）

上游：`obra/superpowers` v7.1.0（MIT，Jesse Vincent），稽核 commit `522986d`（2026-12-11）。Muse 無 Claude Code plugin/hooks 表面，且上游內容觸發執行風險檢查：不複製、不執行上游檔案/scripts/hooks，以原創文字適配方法論。使用者指令與核准邊界優先於本技能：合併、刪除、寄送、付款、密鑰、部署、migration 永遠逐項經 DingJun 核准；與 Ponytail 並存（流程嚴謹、實作最小）。繁體中文為主。

## 流程
- 開工前批判性重讀計畫，疑點先提出。
- 逐項執行、逐項驗證，不跳步；遇阻停下說明，不硬闖。
- 每批完成回報：做了什麼、驗證結果、下一批。
