# 個人聖櫃 Personal Vault 階段 F–CQ＋CI-2 同步（2026-12-25 更新）

DingJun 核准開同步 PR（合併逐項核准）。本目錄封裝個人聖櫃本機實作的
階段 F–CQ＋CI-2 漂移防護機制層與測試，同步進 junaikey repo；A–E 核心 TypeScript 版在
`../src/personal-vault.ts`（#86 已合併），此處 .mjs 為 F–CQ＋CI-2 的執行相依與
原始實作，metadata only、不含任何密鑰值。

## 內容

- `personal-vault-stage-{f..z,aa..cq}.mjs`：90 個階段模組（觸發登記／逐項
  核准／常態週期運轉→存證封印→交付驗證→90 天保存檢視→收尾處置；
  CI 為十四度週期到期保存檢視執行與收尾紀錄：人類限定、未到期拒檢視
  （Asia/Taipei 日曆日邊界）、propose-dispose 只登記不刪除；CJ 為十四度
  週期收尾處置執行與十五度週期啟動：處置只產草稿不刪除、逐項核准
  ≠刪除、提議未結案拒啟動十五度；CK 為十五度週期運轉檢視與
  確認書：計畫唯讀、每週運轉異常逐項不自動套用、人類勾選三項且無
  待處置才檢視收據、檢視後才產確認書；CL 為十五度週期存證封印與
  匯出：計畫唯讀、確認書後才封印綁 archiveHash 冪等、封印後才匯出
  核對雜湊、不自動外送；CM 為十五度週期存證交付與驗證：
  交付計畫唯讀、人類登記目的地只登記名稱不自動外送、雜湊驗證後才確認、
  交付後 90 天保存檢視台北錨定；CN 為十五度週期保存檢視執行：
  檢視計畫唯讀、到期人類檢視 renew-90／keep／propose-dispose 只產
  草稿不刪除（未到期含台北邊界拒、決定不可事後改寫）、檢視後才產
  收尾紀錄 metadata-only；CO 為十五度週期收尾處置執行與十六度
  週期啟動：處置計畫唯讀、執行人類限定只登記不刪除、逐項核准
  ≠刪除、未決提議擋十六度啟動；CP 為十六度週期運轉檢視與
  確認書：計畫唯讀、每週運轉異常逐項不自動套用、人類勾選三項且無
  待決處置才檢視收據、檢視後才產確認書綁檢視雜湊；CQ 為十六度週期存證封印與匯出：計畫唯讀、確認書後才封印綁確認書身分與 archiveHash 冪等、封印後才匯出重算核對雜湊、不自動外送、封印後運轉凍結）。
- `test-personal-vault-stage-*.mjs`：90 個對應測試檔。
- `personal-vault-drift-guard.mjs`（CI-2／候選 B）：清冊／健康／文件宣稱
  多來源計數與日期漂移防護，fail-closed（來源／欄位缺失、非法計數／
  日期、不明欄位一律報 drift），明細欄位拒絕且不回傳值，不自動修正；
  `test-personal-vault-drift-guard.mjs` 為合成夾具測試（42 assertions，
  含 d2d3 舊宣稱漂移重演）。真實三方 metadata 實跑僅本機（PASS、drift
  0），真實清冊明細與 health 原始資料不進 repo。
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

## 觸發狀態（2026-12-21）

觸發 6/6 完成；每週健康首次 2026-12-21 已實跑（清冊 24 筆、到期／
待建立／待修復皆 0，只 metadata 計數）。真實十四度週期交付、保存
檢視、收尾處置、十五度啟動、十五度運轉、十五度封印、匯出、交付、
保存檢視、十五度收尾處置、十六度啟動、十六度運轉、十六度封印與匯出皆未發生，CI／CJ／CK／CL／
CM／CN／CO／CP／CQ 路徑僅測試夾具模擬，不宣稱已檢視／已處置／已啟動／
已運轉／已封印／已匯出／已交付／已保存檢視／已十六度啟動／已十六度運轉／已十六度封印／已十六度匯出。

## 測試

```sh
for f in test-*.mjs; do node "$f" || exit 1; done
```

全套（含核心測試）本機實跑 98/98、合計 57,015 assertions PASS
（2026-12-25，逐檔加總口徑；來源對帳：55,291（CP 同步後全套）＋1,724（CQ 第 98 支，含 CP 1,653＋CQ 增量 71，含 #148 follow-up 回歸 10、#150 follow-up 回歸 3）
＝57,015）；required `test` gate 以 `find packages/personal-vault
-name 'test-*.mjs'` 全跑本目錄測試。
