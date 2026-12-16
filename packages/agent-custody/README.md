# @junaikey/agent-custody

agent-custody 模式原生實作（查證 2026-12-17：svayatta/agent-custody，Apache-2.0）。
未 vendoring 上游碼、未安裝 `@agent-custody/receipts`、未實跑 hook/gateway。

- 執行前對 deny list 檢查 shell／file-edit／MCP 呼叫；預設 `observe` 只記
  `would-deny` 不阻擋，`enforce` 命中才 `deny` 阻擋。starter list 只比對指令
  文字平直形式（force-push、rm -rf /~、terraform destroy、drop database/table、
  密鑰檔編輯），不是 sandbox。
- 每個決策簽成收據：canonical JSON → SHA-256 雜湊鏈（`prevHash`）+ Ed25519
  簽名；`verifyReceipt`／`verifyChain` 持公鑰離線驗證，竄改/刪改/重排即失敗。
  拒絕也有收據。
- 收據只存參數雜湊；疑似密鑰欄位只留 `commitment:<sha256>`，明文不落盤。
- `auditSessions(calls)` 唯讀回放歷史紀錄列出 would-deny，不寫入、不執行
  （上游 `audit-sessions --since 7d` 等價物，先看邊界再決定 enforce）。
- `custodyReport` 驗證全鏈並列 deny／would-deny。
- 收據不是核准：高風險動作（merge/send/delete/pay/publish/login/credential）
  即使 allow 仍須人類逐項核准；deny 不可被核准覆寫。

TypeBox，不用 Zod。測試：`npm test`（9/9）。
