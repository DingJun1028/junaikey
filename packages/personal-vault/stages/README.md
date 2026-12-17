# 個人聖櫃 Personal Vault 階段 F–CH 同步（2026-12-18）

DingJun 核准開同步 PR（合併逐項核准）。本目錄封裝個人聖櫃本機實作的
階段 F–CH 機制層與測試，同步進 junaikey repo；A–E 核心 TypeScript 版在
`../src/personal-vault.ts`（#86 已合併），此處 .mjs 為 F–CH 的執行相依與
原始實作，metadata only、不含任何密鑰值。

## 內容

- `personal-vault-stage-{f..z,aa..ch}.mjs`：81 個階段模組（觸發登記／逐項
  核准／常態週期運轉→存證封印→交付驗證→90 天保存檢視→收尾處置）。
- `test-personal-vault-stage-*.mjs`：81 個對應測試檔。
- 核心相依 8 檔：`personal-vault.mjs`（五類／萬能標籤）、
  `personal-vault-ai.mjs`（AI 讀＋提案逐項核准）、
  `personal-vault-unlock.mjs`（解鎖閘門）、`personal-vault-tags.mjs`、
  `personal-vault-junaikey.mjs`（evidence-gate／GO 取用授權）、
  `personal-vault-d1-intake.mjs`、`personal-vault-health-schedule.mjs`、
  `personal-vault-repo-adapter.mjs`。

## 安全邊界

- metadata only：禁止欄位與疑似密鑰值樣式遞迴拒絕；稽核只記動作／欄位名／
  雜湊／計數，不記值。
- 人類逐項核准（SHA-256 綁定、單次、1 小時逾期），AI 自核／批次拒絕，
  fail-closed；無刪除介面，封存取代刪除；不自動外送。
- 觸發未發生不預登記、不假造：走通流程僅測試夾具模擬。

## 觸發狀態（2026-12-18）

6 項完成 5：Gemini 建鑰登記、itch.io 定版 GitHub-only、文件 5 筆入櫃、
證件 4 類型入櫃（零號碼）、ScaleDown 建鑰實跑驗證。剩每週健康首次
2026-12-21 自動跑。D1 清冊 applied 23 筆。

## 測試

```sh
for f in test-personal-vault-stage-*.mjs; do node "$f" || exit 1; done
```

全套（含核心測試）本機實跑合計 43,646 assertions PASS（2026-12-18）。
