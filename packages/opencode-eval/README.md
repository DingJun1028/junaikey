# @junaikey/opencode-eval

OpenCode 2.6.0（2026-12-17，官方 changelog 查證）評估模組：
Desktop 改 Rust on Rune、MCP server skills 預設公開
（`<server>:<skill>`）、版本化 skill 可不詢問執行。

JunAiKey 邊界：公開 ≠ 可用。skill 登記後一律隔離（預設拒絕），
人類逐項核准（綁 SHA-256、單次、1 小時逾期）才取用一次；
shell/credential/merge/send/delete/publish/pay/login 另須 exact「GO」；
內容漂移使舊核准失效；密鑰形狀拒絕入冊；稽核只記雜湊。

不安裝桌面版、不連 OpenCode、不假造 API；安裝計畫只呈現。
TypeBox（不用 Zod）。測試：`npm test`。
