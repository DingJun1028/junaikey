---
name: ponytail-gain
version: 5.4.0-junaikey.1
description: Ponytail 實測效益記分板（JunAiKey 適配）。顯示上游 benchmark 節省數字；一次性顯示，不改模式不落檔。
---

# Ponytail Gain（JunAiKey 適配）

上游 DietrichGebert/ponytail 5.4.0（MIT），commit `c018488`。數字為上游 Ponytail 5 agentic benchmark：Claude Code（Opus 5.5）39 任務 × 5 跑 vs 無技能同 agent，18 任務含隱藏正確/安全檢查；各數為逐任務中位數幾何平均。來源上游 `benchmarks/results/2026-10-07-agentic.md` 與 README，非本倉實測。

```
  ponytail gain           benchmark · 39 tasks × 5 runs · Opus 5.5

  no-skill        ████████████████████  100%
  Lines of code   █████████···········   47%   ▼ 53%
  Output tokens   ███████████·········   55%   ▼ 45%
  Cost            ███████████████·····   74%   ▼ 26%
  Time            ████████████········   59%   ▼ 41%
  Hidden checks passed   97%  (no-skill 96%)
  Tests where the logic needs one   98%  (no-skill 68%)

  This repo:  /ponytail-debt  (shortcuts you deferred)
              /ponytail-audit (what's still cuttable)
```

誠實邊界：benchmark 平均非本倉；永不宣稱本倉省了 X 行/token（未建版本從未寫過、無真基準）。本倉真數字只來自 ponytail-debt 計數帳本。一次性顯示，不改模式不落檔。
