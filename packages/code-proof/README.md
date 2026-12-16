# @junaikey/code-proof — 證明取代抽測的驗證設計

Meta 2026-12-14 開源 code-proof（facebookresearch/code-proof +
proofcert + leanified-hoare-logic）：agent 在 Lean 4 證明程式對範圍內
每個輸入成立，或交回具體 counterexample。本模組把三 lane 適用邊界
編碼成 JunAiKey 驗證決策；不執行 Lean，真正證明由 code-proof skill
（`npx skills add facebookresearch/code-proof`）產出 `.code-proof/`
report / approximation ledger / Lean 檔 / replay script。

## 三 lane 邊界（查證 2026-12-16）

| Lane | 目標 | 語意來源 | 適用 | 時程 |
|---|---|---|---|---|
| Cert | 證明無 bug | CompCert C 語意移植 Lean（ProofCert） | sequential C、Linux x86_64 | days–weeks |
| Flight | 找 bug（跨多函數/協定） | LLM 生成語意 + conformance tests 查核 | 多語言（15 套 bootstrapped 語意） | days–weeks |
| Breeze | 找 bug（小範圍） | 直接映射小型 LHL 語言 + candidate specs | 任何語言 | minutes |

邊界鐵則：

- 只有 Cert 證明「無 bug」；Flight/Breeze proof 僅相對於模型/生成語意。
- Cert 不涵蓋 signed overflow、termination、stack overflow、
  unmodeled concurrency、compiled binary 行為。
- 永不裸稱「已驗證」：宣稱必含 lane + scope + unchecked 清單。
- Breeze counterexample 須 replay 回原程式才算真 bug。
- 不可證明性質（termination/performance/timing/filesystem resolution
  等）降級測試，不硬證。
- 授權注意：code-proof LICENSE 為 Apache-2.0 附「非訓練用途」聲明，
  引用/安裝前自行確認。

## 用法

```ts
import { planVerification, assessClaim } from "@junaikey/code-proof";

const plan = planVerification({
  language: "C", platform: "linux-x86_64", sequential: true,
  scope: "parse_path()", property: "no undefined behavior",
  budget: "days-weeks",
}); // → lane: "cert", unchecked: [...]

const claim = assessClaim({
  lane: "cert", scope: "parse_path()",
  unchecked: plan.unchecked, outcome: "proof",
}); // 合規宣稱文字；缺 scope/unchecked 直接 throw
```

## 測試

```bash
npm test          # 12 測試：lane 選擇、降級、宣稱守門
npm run typecheck
```

## 未驗證項

1. 未在本機安裝 code-proof skill / Lean 實跑證明（需 Python 3.11+、
   git、jq、Lean；Cert 限 Linux x86_64）。
2. Flight 語意套數 blog 稱 14、README 稱 15，以 repo 現況為準。
3. Meta 內部 Project Z/J bug 數為官方宣稱，未獨立複驗。
