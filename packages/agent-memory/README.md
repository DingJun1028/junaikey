# @junaikey/agent-memory

持久記憶＋語意搜尋＋正典晉升（agent-memory-mcp 模式，JunAiKey 原生實作）。

來源查證（2026-12-16）：[ipiton/agent-memory-mcp](https://github.com/ipiton/agent-memory-mcp)
MIT，Go + SQLite 本機 MCP server；記憶與專案文件一起搜尋、命中明示信任、
`steward_run` 找重複／矛盾／陳舊送 review inbox、`drift_scan` 標來源漂移、
筆記經 `promote_to_canonical` 才升正典、agent 不能驗證自己的筆記。
上游 standalone 需 embedding provider，Claude Code plugin 免設定。
本模組不 vendoring 上游碼、不接其 binary，以確定性本機 token 向量
（英文詞＋中文 bigram，cosine）做語意搜尋，零外部呼叫。

## 硬規則（正典要人點頭）

- `addNote` 一律寫入 `raw` 層；沒有直接寫 `canonical` 的路徑。
- `promoteToCanonical` 是唯一晉升路徑：核准者必須是人類、且不得是
  筆記作者本人；agent 自背書、作者自核准一律 throw（fail-closed）。
  晉升留譜系（approver／approvedAt／reason）。
- `search` 記憶與文件一起排名，每筆命中附 `trust`
  （layer／source／confidence／freshness／owner／needsReview）。
- `stewardRun` 只產 review inbox，不自動刪除、不自動晉升。
- `driftScan` 來源檔改變或消失標 `needsReview`，正典不自動失效。
- `serialize`／`deserializeMemoryStore` JSON 持久化交接（呼叫端存
  SQLite／檔案）；反序列化時無晉升譜系的 canonical 降回 raw，
  防偽造正典。
- `agentMemoryMcpTools` 工具清單，`promote_to_canonical` 明示人類專屬。

TypeBox（不用 Zod）。搜尋相關性是本機詞向量近似，不是上游 embedding
語意品質；未實接 MCP server／SQLite，明說未驗證。
