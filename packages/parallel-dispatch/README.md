# @junaikey/parallel-dispatch

多 coding agent 並行調度（wisp pattern，原生實作，未 vendoring 上游碼、未安裝 `wisp-agents`）。

查證 2026-12-16：WispAgents/wisp（MIT，Rust，alpha，trywisp.dev）一處並行跑
Claude Code、Codex、Cursor CLI、opencode、GitHub Copilot CLI、Grok Build、
Antigravity 與 ACP agent；每任務獨立 git worktree、`.wisp/` 宣告
agents/crew/skills/MCP、ship = commit + push + 開 PR；`npx wisp-agents` 試跑，
須先有任一 agent 已登入。

## JunAiKey 邊界（比上游更嚴）

- **並行佇列**：`enqueue` 每任務獨立 worktree + branch（重複 id/branch 拒絕），
  `planDispatch` 依依賴與並行上限派發；harness 未登入標 `blocked`，不代填帳密。
- **逐項核准**：任務完成進 `awaiting_approval`；`ship`（push + 開 PR）須人類
  核准綁任務 + diff SHA-256，diff 改過須重核准。`approvalQueue()` 供逐項清單。
- **不自動合併**：`merge()` 永遠拋錯——合併由人類逐 PR 執行，核准不授權 agent 合併。
- **429 即停**：`reportRateLimit()` 暫停全佇列派發，不換 agent 繞道；
  人類確認後 `resumeAfterRateLimit("human")` 才恢復。
- TypeBox（不用 Zod）。ship 實際執行仍走 evidence-gate 查核。

## 測試

```sh
npm test        # node --experimental-strip-types --test
npm run typecheck
```

未實跑 wisp binary / 真實多 agent 並行，明說未驗證。
