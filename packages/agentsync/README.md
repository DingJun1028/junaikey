# @junaikey/agentsync

一份正典同步 26 個 coding agent（x0c/agentsync 模式，原生實作；上游 MIT、Go CLI，未 vendoring、未執行其 binary）。

- 正典來源：`AGENTS.md`＋`skills/`＋`mcp.json`，本機 `~/.config/agentsync/`；`agentsync --check` 唯讀預覽、`agentsync --rollback latest` 回滾快照。
- `planSync(source, installed)`：dry-run 同步計畫，未安裝的 agent 跳過，另含共享 `~/.agents`；每項動作 `backupRequired`。
- 密鑰不上傳、只 metadata：MCP 只帶 server 名＋env key 名稱；來源含字面密鑰欄位或 env 值直接拒絕（fail-closed）。
- `applySync(plan, {approved, approvedHash})`：寫入需人類核准綁定計畫雜湊，來源一改須重計畫重核准；同步不是合併/發布核准。
- `junAiKeySource()`：JunAiKey 正典（命名/奉獻/技術棧/逐項核准）＋skills＋MCP metadata，可直接運用。

未驗證：未實跑上游 agentsync binary 同步真實 agent 設定；本模組為計畫/驗證層。
