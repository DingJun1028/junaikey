# @junaikey/go-gate

GO gate：`git push` / `npm publish` 等離開機器、難回復的指令，
需人類上一則訊息恰為字面 `GO` 才放行。AOS 啟發、原生實作。

查證（2026-12-17）：hybridlabor-api/aos（AOS²）同一套 skills
裝進九個 harness，PreToolUse hook 擋 git push / npm publish /
npm version / recursive rm（新版另含 gh pr merge、gh release
create、git reset --hard、git clean -f），直到人類訊息恰為 GO；
計畫檔指令不是核准、subagent 不繼承 GO、被擋不得無新 GO 重試；
安裝器 `--dry-run` 先預覽。https://github.com/hybridlabor-api/aos

## 邊界

- 恰為 GO：trim 後全字串相等、大小寫敏感；`go`/`GO 繼續`/`核准` 不算。
- 單次消耗：放行一條後失效；其他人類訊息關閉閘門。
- 不繼承：subagent / plan-file / tool-result 的 GO 一律 deny。
- dry-run 只預覽（would-allow / needs-go），永不放行、不消耗。
- fail-closed：無人類訊息、指令無法解析一律 deny。
- GO 不是逐項核准替代：merge/send/delete/publish/pay/login/
  credential 仍須 DingJun 逐項核准（配合 evidence-gate）。
- TypeBox，不用 Zod。未安裝 AOS、未 vendoring 上游碼、
  未實際掛 hook 到任何 harness，明說未驗證。

## 用法

```ts
import { GoGate, evaluateGate, dryRunPreview } from "@junaikey/go-gate";
const gate = new GoGate();
gate.observe({ text: userMessage, source: "human" });
gate.check("git push origin main");            // allow / deny
gate.check("npm publish", { dryRun: true });   // 只預覽
dryRunPreview(["git push", "git status"]);     // 啟用前預覽
evaluateGate({ command, lastHumanMessage });   // 無狀態判定
```

## 驗證

`npm test` 7 測試；`npm run typecheck`。
