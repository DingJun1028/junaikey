---
name: superpowers-brainstorming
version: 7.1.0-junaikey.1
description: Superpowers 需求探索：新功能/新專案寫碼前，先釐清目的、限制、成功標準並取得設計核准。
---

# superpowers-brainstorming（JunAiKey 適配）

上游：`obra/superpowers` v7.1.0（MIT，Jesse Vincent），稽核 commit `522986d`（2026-12-11）。Muse 無 Claude Code plugin/hooks 表面，且上游內容觸發執行風險檢查：不複製、不執行上游檔案/scripts/hooks，以原創文字適配方法論。使用者指令與核准邊界優先於本技能：合併、刪除、寄送、付款、密鑰、部署、migration 永遠逐項經 DingJun 核准；與 Ponytail 並存（流程嚴謹、實作最小）。繁體中文為主。

## 流程
1. 讀既有程式與文件，列已知事實與未知。
2. 一次一問釐清目的、使用者、限制、非目標。
3. 提出 2–3 方案含取捨與建議。
4. 設計分段呈現（架構/元件/資料流/錯誤處理/測試），逐段確認。
5. 核准後寫設計文件，再進 writing-plans；未核准不寫實作碼。小型明確任務可縮短但仍先確認範圍。
