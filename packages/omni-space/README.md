# 萬能集成（空間）OmniSpace — TypeBox schema 模組

DingJun 2026-12-20 貼入 Gemini 設計後，依 JunAiKey 正典修正落地（①TypeBox schema 模組）。
使用 `@sinclair/typebox`（不用 Zod）：schema＋TypeCompiler validator＋lock/verify＋3 預設模板＋測試。

## 內容

- `src/schema.ts` — OmniSpace/OmniSlot schema：IComponentCore（uuid/version/timestamp/evidence）、
  5T envelope、lifecycle `ROOT/CORE/PEAK/ENTROPY`、Bento 12×12 layout（col/row/colSpan/rowSpan）、
  slot kind `knowledge/kanban/database/agent/rune_api/artifact`、
  connector `mcp/graphql/rest/local-edge`、agentBindings `read/propose/execute`、
  sharedContextUris、slug/name/description/tags/updatedAt/deletedAt。
  語意驗證：layout 溢出、slot id 重複、execute 核准門、secret-shape 拒絕。
- `src/canonical.ts` — 遞迴 canonical JSON（巢狀鍵排序、陣列保序）、
  `lockOmniSpace`（SHA-256＋深層 Object.freeze）、`verifyOmniSpace`、`guardWrite`、`assertAgentAction`。
- `src/projection.ts` — 投影 adapter：`supabase` 預設、`single-table` 可選（純函式，不連線不部署）。
- `templates/` — Omniesggo／SceneStep／OmniCard TCG 三模板 JSON。
  **明標：原文 JSON 被省略，此為依 schema 自行重建之合理模板，非 Gemini 原文。**
- `tests/omni-space.test.ts` — node:test 測試（valid/invalid、hash lock 後篡改偵測、
  frozen 阻斷、canonical 巢狀鍵序穩定、核准門、投影 adapter）。

## 衝突修正清單（不照單全收）

1. **5T 正典**：真 Traceable、善 Transparent、美 Tangible、信 Trustworthy（不可篡改）、
   通 Trackable；4 可 1 不可。Gemini 版 traceable/trackable 都標「真」、以 tasteful 取代
   tangible 皆錯誤——schema 五欄用正典，`tasteful` 只能放在 `presentation`
   （附加呈現偏好），不是 5T 本體，放入 governance 會被 validator 拒絕。
   註：兩種 5T 用字（正典真善美信通與指南用字）並列待專家會議，為既有裁決，本模組不自行統一。
2. **後端正典**：Supabase SSOT、Blue 取代 Aitable（2026-12-18 六項裁決）。
   NoCodeBackend 單表只是 Gemini 假設；投影層做成可選 adapter
   （supabase 預設、single-table 可選），不默默採用單表限制。
3. **lockOmniSpace 雜湊 bug**：原 `JSON.stringify(space, Object.keys(space).sort())`
   只排頂層鍵。改遞迴 canonical JSON（巢狀鍵排序、陣列保序），雜湊涵蓋整個空間，
   僅排除 lock 本身三欄 `governance.trustworthy.canonicalHash/lockedAt/isFrozen`
   （避免自我指涉）；提供 lock＋verify，篡改（含巢狀）可偵測。
4. **核准門與 secret**：agentBindings `execute` 預設逐項核准
   （schema 語意驗證強制 `approvalGate="per-item"`，執行時 `assertAgentAction` 另查核准）；
   frozen 空間寫入全阻斷（read 可）。connector `endpointRef`/`authRef`
   只存參照（`vault://`、`env://`、`connector://`、`mcp://`），不存 secret 值，
   secret-shape 字串會被拒絕。
5. **命名**：JunAiKey、ESG GO、SceneStep、OmniCard 216=124+68+24、荷米斯≠荷魯斯；
   TCG 模板僅計數，不改任何卡牌數值。

## 使用

```bash
npm install
npm test        # tsc + node --test
npm run build
```

```ts
import { validateOmniSpace, lockOmniSpace, verifyOmniSpace, toProjection } from "@junaikey/omni-space";
```

## 邊界

不合併（PR 合併逐項核准）、不部署、不刪除、不付款、不碰 secret 值。
本模組不連線任何後端；投影僅產生列資料，實際寫入 Supabase/Blue 需另行核准。
