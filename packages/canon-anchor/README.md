# @junaikey/canon-anchor — 正典錨定（AI Council 對照）

DingJun「加入」AI Council（查證 2026-12-16，ai-council-io/ai-council，Apache-2.0）：
決策／筆記／慣例錨定在它們描述的程式碼上，MCP server 與 hooks 在 agent
讀寫該檔案時把適用條目送進 context；底層程式碼改變時知識審查重新檢查。
原生實作，未 vendoring 上游碼、不接其容器棧、不送資料出去。

## 核心

- `anchorEntry(input, files)`：條目（decision/note/convention/rule）錨定到
  路徑樣式（exact/`*`/`**` glob）＋可選符號；記錄被錨內容 SHA-256。
  錨到不存在的檔案直接 throw（fail-closed）。
- `rulesForFile(entries, path, "read"|"edit")`：MCP/hooks 送達 payload，
  只送 active 與 needs-review（標示待審），superseded 永不送。
- `reviewKnowledge(entries, files)`：底層改變或被錨檔案消失 →
  `needs-review` 清單；未變維持 active。不改輸入。
- `reaffirm(entry, files)`：審查確認仍成立 → 重新錨定、revision+1。
- `supersede(old, input, files)`：正典收斂——現行裁決優先，
  舊版保留譜系（superseded）不刪除。
- `junAiKeyCanonSeed(files)`：命名正典／奉獻用字／技術棧／逐項核准邊界
  種子，只錨定實際存在的檔案。

## 邊界

- 規則送達不是核准：合併／寄送／刪除／發布／付款／登入仍逐項核准，
  與 evidence-gate 兩道門都要過。
- TypeBox，不用 Zod。未實接 MCP server/hooks 執行環境，明說未驗證。

## 測試

`npm test`（Node 型別剝離直跑）、`npm run typecheck`。
