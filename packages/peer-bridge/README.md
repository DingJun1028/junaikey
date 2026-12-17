# @junaikey/peer-bridge

本機多 AI 交辦／跨廠互審（peer-bridge 模式，JunAiKey 原生實作）。

來源查證（2026-12-17）：[hwanyong/peer-bridge](https://github.com/hwanyong/peer-bridge)
MIT、零相依 npm 套件（0.11.7、143 kB）、Node >= 22.13。一個本機
daemon（`pbridged`，Unix socket／Windows Named Pipe＋`node:sqlite`
WAL）接起 Claude Code（cc）、Google Antigravity（agy）、OpenAI
Codex CLI（codex），沿用既有登入 headless 交辦
（`pbridge task delegate`）、多輪互審（`workflow cross-review`）、
平行稽核（`workflow fanout`）、`verifyArtifacts` 驗產出檔在磁碟上；
全域安裝自動裝 skill 到各 CLI 目錄，不改 `settings.json`／hooks／
`.mcp.json`；專案隔離 peer 命名、loop guard（max_hops）、TUI 監看
0 LLM tokens；其他工具可經本機 JSON-RPC 以 `runtime: "custom"` 加入。

本模組不 vendoring 上游碼、不全域安裝、不啟動 daemon、不 spawn
任何 CLI、不改 settings／hooks／`.mcp.json`、不假造其 JSON-RPC
API。它只產出計畫（argv）與核准收據，執行由人類在自己的終端進行。
與 `@junaikey/hydra-research` 分工：那邊管研究 peer 與證據板，
這邊管跨廠 coding CLI 的交辦／互審邊界。

## 硬規則（交辦要人點頭）

- 交辦／互審／fanout 先 `propose`、人類逐項 `approve`（綁內容
  SHA-256、單次消耗、1 小時逾期）；批次與 agent 自核一律拒絕。
  未核准 `dispatchPlan` 拒絕，核准後只產 argv 計畫、不 spawn。
- 沿用既有登入只登記 `loginRef` 名稱；密鑰／token／cookie 形狀
  內容拒絕入冊與入提案，稽核只記雜湊（`verifyAudit`）。
- 互審必須跨廠（author／reviewer 不同 runtime），作者不得自審
  自批；裁決只有指定 reviewer、輪次有上限。
- loop guard：`hops > maxHops` 提案拒絕。fanout workers 至少
  2 名且不重複。
- `verifyArtifacts`：預期產出 vs 呼叫端觀察到的磁碟清單，
  缺檔明列。
- `installPlan` 只呈現全域安裝 argv 與會碰的目錄，不執行；
  安裝與改設定檔仍須人類親手。
- 互審通過不是高風險動作核准：merge／send／delete／publish／
  pay／login／credential 仍須 DingJun 逐項核准。

TypeBox（不用 Zod）。未實接 peer-bridge 本體／daemon／CLI，
明說未驗證；未來實接須人類先全域安裝並逐項核准執行。
