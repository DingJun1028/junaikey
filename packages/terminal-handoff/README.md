# @junaikey/terminal-handoff

Crush 1.0 共用終端 pattern 的 JunAiKey 原生實作（未 vendoring 上游碼、未全域安裝 `@charmland/crush`）。

## 邊界

- 密碼 / 2FA / OTP / passphrase / token 提示出現 → 鍵盤自動交回人類，agent 停手。
- `ctrl+t` 隨時接手 / 交回；人類持有期間 agent 輸入 fail-closed 拒絕。
- 密鑰不經 agent：人類輸入不進 transcript、不進 audit、不回傳，只記 metadata。
- agent 即使持有鍵盤也不得輸入密鑰。
- 交回 agent 必須人類明確釋放；逾時不自動交回。
- transcript 一律遮罩疑似密鑰與 6 位數碼。
- handoff 不是核准：高風險動作仍走 evidence-gate + 逐項人類核准。
- TypeBox，不用 Zod。

## 未驗證

未實跑 Crush 本體、未接真 PTY；本模組為 handoff 狀態機與邊界契約。
