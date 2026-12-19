---
name: ponytail-review
version: 5.4.0-junaikey.1
description: Ponytail 變更審核（JunAiKey 適配）。審 diff/PR/最後 commit：正確、安全、真實負載、風險測試、速度、精簡；讀相連程式不只 diff，每項發現四段白話。只報告不改碼。
---

# Ponytail Review（JunAiKey 適配）

上游 DietrichGebert/ponytail 5.4.0（MIT），commit `c018488`。優先序：正確 > 安全 > 負載 > 測試 > 速度 > 精簡。

## 1. 先理解
- 審使用者指名者（未提交/staged/branch/PR/檔案）；未指名審未提交，無則最後 commit。
- 讀 diff 與受影響程式：變更函式的呼叫者、被呼叫者、測試、README；追資料進/存/出。
- 簽章/回傳/行為變更時 grep 全部呼叫者；變更可弄壞未觸及的程式。
- 從 README/部署 config 判預期負載並明說假設。

## 2. 查六類
1. Bug：錯結果、崩潰、邊界（空/零/末項/捨入/時區）、呼叫者被弄壞、只修一處未修共用根因；上下限各試一值。
2. 風險：注入、弱隨機、密鑰、使用者輸入未驗、錯誤被吞、寫入順序、無交易。
3. 規模：check-then-write 競態、重複工、只長不縮的記憶體/清單、逐項查詢、O(n²)、須共享的 per-process 狀態。
4. 缺測試：風險新邏輯無「壞了會紅」的測試；一個好測試勝覆蓋率。
5. 速度：大退步是問題，小優化是建議。
6. 精簡：delete 死碼/投機功能、reuse 既有 helper（點名路徑）、stdlib/native、新依賴只為幾行、yagni 單實作抽象/沒人設的 config、merge 近副本、split 多職責函式（依職責不依行數）。

## 3. 報告前驗證
每項須有具體案例（此輸入→此錯結果），無案例不報；重讀確認呼叫者存在、值真可空、碼真未用。標了上限的 `shortcut:` 是決策非發現（除非負載已跨上限）。提最小修法、優先刪碼；不加不需要的層/框架/config；無品味、無「考慮」、無模糊擔憂。

## 4. 輸出（繁中白話，術語首次解釋）
先 `此變更做什麼：` 兩三句。發現分 Must fix / Should fix / Nice to have（空組略），跨組編號供「修 2 和 5」。每項四段：**是什麼 / 問題 / 修法 / 不修後果**，附 `檔案:行`。
結尾：`Verdict: Ship.` 或 `Verdict: 先修 1 和 3。`；有精簡發現加 `Lean: 可減 N 行。`；有未查加 `Not checked:` 一行。無發現：`Looks good. Ship.` 加一行查了什麼。只列發現，不改碼。
