# @junaikey/decision-routing

Gemini Decision 2 機率分流：只回機率、不生成文字的判斷層，
用於 JunAiKey 工具呼叫選擇、核准前篩與模型分流。

查證（2026-12-17）：Google 2026-12-15 發布 `gemini-decision-2`，
經 AI Studio Gemini Decisions API（v1beta）；$0.10/1M input tokens、
output $0、shared input 每請求只計費一次（多題打包最划算）；
noul（P(yes)，全域 0–1）/ choice（2–255 選項）/ score（有序 rubric）三型；
context 262,144 tokens、每請求 1–1,000 題；不支援 caching/Batch/Flex/Priority。
免費層資料可能用於改進 Google 產品，敏感輸入走付費層。

## 邊界（做進架構，不靠提示詞）

- 機率只分流，不取代證據閘門與人類逐項核准：
  merge/send/delete/publish/pay/login/credential 無論機率多高一律 `human`。
- Decision 2 不是 drop-in swap：閾值帶 `calibratedFor`，
  Decision 1 的閾值未以自家標籤流量重校準前一律 `escalate`。
- noul 三區：`>=accept` act-yes、`<=reject` act-no、中間 escalate。
- choice 雙門檻：top 機率與 margin（與次名差）都要過。
- 無金鑰明示降級 frontier/人類，不假裝已判斷；金鑰只讀 env `GEMINI_API_KEY`。

## 用法

```ts
import { DecisionClient, routeNoul, routeChoice } from "@junaikey/decision-routing";

const client = new DecisionClient(); // GEMINI_API_KEY 環境變數注入
const { answers } = await client.decide(inputText, {
  needs_human: { type: "noul", instructions: "Does this need a human decision?" },
  tool: {
    type: "choice",
    instructions: "Which tool should handle this?",
    criteria: { search: "look up information", edit: "modify a file", other: "none of these" },
  },
});
routeNoul(answers.needs_human as any);           // act / escalate / human
routeChoice(answers.tool as any, { action: "merge" }); // 高風險永遠 human
```

校準：`calibrateNoulThresholds([{p, label}, ...])`（樣本 <20 拒絕）。

## 驗證

- `npm test`：mock fetch，9+ 測試。
- `npm run live-verify`：需 `GEMINI_API_KEY`，打一題 noul 驗證真實回應形狀。
  尚未實跑（無金鑰），明說未驗證；金鑰由 DingJun 於 AI Studio 建立後注入 env，
  永不進對話/repo。
