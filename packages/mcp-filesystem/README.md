# @junaikey/mcp-filesystem

MCP filesystem server 版本釘選與唯讀防護驗證。

## 背景

- 上游 MCP servers v2.8.0 發布 `@modelcontextprotocol/server-filesystem@2.4.3`，
  完成 GHSA-xchx-7969-4mm4 修補：寫入以目錄 identity 比對 `--read-only-dir`，
  拒絕 rename race 把寫入落進唯讀目錄。
- TypeScript servers 由日期版號（2025.x/2026.x）改 semver 後，
  套件管理器把 2.4.3 排在日期版號之下，自動升級不會來，必須明確釘選。

## 現況（2026-12-16 查證）

- junaikey repo 先前無 filesystem server 設定（`.mcp.json` 只有 chrome-devtools）。
- 本 PR 於 `.mcp.json` 新增 filesystem：`npx -y @modelcontextprotocol/server-filesystem@2.4.3 --read-only .`
  （全域唯讀、允許目錄為 repo 根；未全域安裝，npx 啟動時抓釘選版）。

## 模組

- `auditFilesystemConfig` / `assertFilesystemPin`：未釘選、@latest、日期版號、
  <2.4.3、無唯讀防護一律 fail-closed。
- `buildFilesystemServerConfig(allowedDirs, readOnlyDirs?)`：產生釘選設定；
  無 readOnlyDirs 時預設 `--read-only` 全域唯讀。

唯讀防護不是核准：寫入仍走 evidence-gate + 逐項核准。TypeBox 不用 Zod。

## 測試

`npm test`（node --experimental-strip-types --test）
