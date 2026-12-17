# @junaikey/master-key

JunAiKey 模組互通串聯的協調層（萬能元鑰）：把已合併模組串成一條 fail-closed 鏈，本身不執行 shell、不合併、不寄送、不刪除、不套用聖櫃寫入。

```
Hydra 研究證據 (hydra-research board finding/synthesis + https 引用)
  → evidence-gate createRun/decide/verify (ALLOW 綁 tool+args SHA-256、TTL)
  → 人類逐項核准 (綁同一 argsHash；AI 自核拒絕)
  → exact「GO」單次消耗 (go-gate GoGate；subagent/plan/tool 不繼承)
  → personal-vault metadata 登記「提案」 (proposeCreate；人類在聖櫃
    approveAndApply 逐項核准才套用，本層不代核)
```

邊界：

- `shell`/`merge`/`send`/`delete` 預設拒絕，三門（證據 ALLOW＋逐項核准＋exact GO）全過才回 `authorized`；`send`/`delete` 不在 go-gate 受守清單，本層自驗 exact GO 並關閉閘門確保單次消耗。執行端在動作前仍須以同一 tool+params 呼叫 evidence-gate `verify`。
- 密鑰值拒絕進入任何提案/登記資料：遞迴掃描疑似密鑰樣式與禁止欄位，命中即拒；聖櫃只收 metadata 參照。稽核只記動作/裁決/雜湊。
- `skill-memory`（#88，main `6f27e3f` 已合併）以 `SkillMemoryPort` 選配 adapter 注入（真實 API：`createSkillMemoryStore().get(slug)` + `isTrusted(entry)`，`skillId` 即 slug）；未經人類 `grantTrust` 的記憶只作資料（`data-only`），永遠不能替代證據、逐項核准或 GO，也不降低高風險門檻。
- 依 repo 慣例（personal-vault D3 對齊先例）套件獨立、不跨套件 import，以結構介面注入真實模組。TypeBox，不用 Zod。

真實接線（簽名逐一對照 main 已合併模組源碼）：

```ts
import { MasterKeyCoordinator } from "./src/master-key.ts";
import { createRun, decide, verify } from "../../evidence-gate/src/evidence-gate.ts";
import { GoGate } from "../../go-gate/src/go-gate.ts";
import { PersonalVault } from "../../personal-vault/src/personal-vault.ts";
// hydra: new HydraResearchSession({ question }) 的 board 訊息直接餵入

const mk = new MasterKeyCoordinator({
  evidenceGate: { createRun, decide, verify },
  goGate: new GoGate(),
  vault: personalVaultInstance, // 須已由人類解鎖，否則登記提案 fail-closed
  // skillMemory adapter（#88 真實 API）：
  // skillMemory: { trust: (slug) => { const e = store.get(slug);
  //   return { level: e.origin, approvedByHuman: isTrusted(e) }; } },
});

const prepared = await mk.prepare({
  kind: "merge",
  tool: "gh.pr.merge",
  params: { command: "gh pr merge 99", pr: 99 },
  hydraMessages: session.board,
  vaultEntry: { category: "program", name: "…", sourceRef: "github:…" },
});
// 人類看 prepared.argsHash 逐項核准並回 exact「GO」後：
const result = mk.finalize(prepared.id, {
  humanApproval: { approver: "human", approvedAt: new Date().toISOString(), argsHash: prepared.argsHash },
  goMessage: { text: "GO", source: "human" },
});
```

測試：`npm test`（node --experimental-strip-types）、`npm run typecheck`（tsc --noEmit）。測試以忠實模擬真實 API 語意的替身驗證協調邏輯（hash 綁定、GO 單次消耗、聖櫃只建提案）；與真實模組的整合接線如上，待 DingJun 核准合併後於整合環境驗證。
