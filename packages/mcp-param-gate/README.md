# @junaikey/mcp-param-gate

MCP 參數級權限核准門。借用 Claude Code v2.1.352（2026-12-17）
settings 單參數 deny/ask 模式（如
`mcp__github__create_pull_request(repo:acme*)`），JunAiKey 原生實作。

- deny > ask > allow；寫入工具無規則預設 ask，唯讀預設 allow。
- ask = 人類逐項核准，綁呼叫 SHA-256、單次消耗、1 小時逾期；
  agent 自核與批次核准拒絕。
- 合併/刪除/寄送/付款/登入/密鑰類工具永遠 deny，不走 MCP 自動路徑。
- 密鑰形狀參數拒絕評估，稽核只記雜湊。
- `dingjunSettings()` 產出 settings 片段：自有 repo 開 PR/issue
  逐項 ask、merge/delete deny、唯讀 allow。

上游未公開：多參數組合、萬用字元完整語法、`--disallowedTools`
適用性——本模組僅支援單參數 `*` 萬用，不假造上游語意。

```bash
npm test        # 7 tests
npm run typecheck
```
