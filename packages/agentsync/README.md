# @junaikey/agentsync

一份正典同步 26 個 coding agent（x0c/agentsync 模式，原生實作；上游 MIT、Go CLI，未 vendoring、未執行其 binary）。

- 正典來源：`AGENTS.md`＋`skills/`＋`mcp.json`，本機 `~/.config/agentsync/`；`agentsync --check` 唯讀預覽、`agentsync --rollback latest` 回滾快照。
- `planSync(source, installed)`：dry-run 同步計畫，未安裝的 agent 跳過，另含共享 `~/.agents`；每項動作 `backupRequired`。
- 密鑰不上傳、只 metadata：MCP 只帶 server 名＋env key 名稱；來源含字面密鑰欄位或 env 值直接拒絕（fail-closed）。
- `applySync(plan, {approved, approvedHash})`：寫入需人類核准綁定計畫雜湊，來源一改須重計畫重核准；同步不是合併/發布核准。
- `junAiKeySource()`：JunAiKey 正典（命名/奉獻/技術棧/逐項核准）＋skills＋MCP metadata，可直接運用。
- `planBidirectionalRecordSync(local, remote, baseline)`：TypeBox 執行期驗證＋TypeScript 靜態型別的雙向三方同步 dry-run；回傳兩端待寫入、衝突及下一版 baseline，不執行 I/O。
- 同一 ID 首次出現在單側時規劃新增至另一側；兩側首次內容不同、同時修改或基線記錄缺失時列 conflict，不猜勝者、不把缺記錄當刪除。
- 每個待寫入項含目標端 `expectedUpdatedAt`，實際 adapter 必須用 compare-and-set 防止讀取後競態；有衝突時不得套用任一寫入，baseline 僅於兩端成功後保存。
- 同步記錄採明確 allowlist schema；無效時間戳、重複 ID、額外欄位及常見秘密值樣式均 fail-closed。此保護不能取代服務端授權或秘密管理。

未驗證：未實跑上游 agentsync binary 同步真實 agent 設定；本模組為計畫/驗證層。
