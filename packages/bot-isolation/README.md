# @junaikey/bot-isolation

Klex Bots 隔離模式（stagewise-io/klex，Apache-2.0，查證 2026-12-16）的 JunAiKey 原生實作：bot 只碰專屬 data-directory，碰不到宿主其他地方；對外連線全走 MCP，接什麼工具才碰得到什麼。未 vendoring 上游碼、未安裝 Klex、未實跑 bot 程序。

- `createBotBoundary({ botId, dataDir, mcpServers })`：audit 不過直接拋錯（過寬 dataDir、wildcard tool、重複 server、server 路徑出 dataDir、字面密鑰）。
- `resolveHostPath` / `authorizeHostAccess`：宿主存取只准 dataDir 內，`../` 逃逸拒絕。
- `assertRealPathInside`：realpath 再驗，擋 symlink 逃逸。
- `authorizeMcpCall(server, tool)`：只准已宣告 server+tool，未宣告 fail-closed；高風險工具（merge/send/delete/pay/login…）另須人類逐項核准——邊界不是核准。
- `planLaunch()`：cwd=dataDir、env 只列名稱 metadata、對外全走已宣告 MCP。
- TypeBox，不用 Zod；密鑰永不進設定，只留 env 名稱。
