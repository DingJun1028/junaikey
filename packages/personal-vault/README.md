# @junaikey/personal-vault

個人聖櫃：文件📄／證件🪪／程式💻／API🔌／密碼🔑 五類 metadata、
萬能標籤、AI 直接讀寫提案、首次解鎖閘門、JunAiKey 取用授權。
DingJun 子目標 A–D 定版（2026-12-17）後階段 E 封裝進 repo。

分工：聖櫃保管與分類、萬能元鑰授權與運用、人類最終核准。

## 邊界

- metadata only：不接受、不保存密鑰值／密碼值／證件號碼；禁止
  欄位與疑似密鑰值樣式遞迴掃描拒絕。密鑰值只進 Secure Vault／
  環境變數，聖櫃只存參照名稱與狀態。未觸碰任何密鑰值。
- AI 直接讀 metadata；寫入提案＋人類逐項核准（綁 SHA-256、單次、
  1 小時逾期、stale 失效），AI 自核 fail-closed。無刪除，封存取代。
  稽核只記動作／欄位名／雜湊，不記欄位值。
- 未解鎖／上鎖／逾時（15 分鐘）全 fail-closed；解鎖只准人類、
  只登記方法名稱（secure-vault／passkey 等），不接收密鑰值。
- 取用：evidence-gate（allow、TTL 3600s、hash 綁參數）＋人類逐項
  核准，高風險（密碼類／付款／刪除／分享／輪換／撤銷）另須 exact
  「GO」；授權單次 5 分鐘，只回存放參照名。
- 圖示每類／每筆可更換；圖檔只 contain/cover 等比例，fill 拒絕。
- API／密碼預設 90 天輪換、證件換發提醒 90 天（Asia/Taipei）；
  匯出僅人類自願確認、白名單＋全文掃描。
- TypeBox，不用 Zod。實際首次解鎖、Supabase 輪換仍逐項核准，
  不因本封裝自動執行；D1 首批 12 筆清冊在本機聖櫃，未入 repo。

## 用法

```ts
import { PersonalVault } from "@junaikey/personal-vault";
const vault = new PersonalVault();
vault.unlock({ type: "human", id: "DingJun" }, "secure-vault");
const p = vault.proposeCreate({ type: "ai", id: "muse" }, "api",
  { name: "Meta Model", sourceRef: "env:MODEL_API_KEY", tags: ["元鑰"] });
vault.approveAndApply({ type: "human", id: "DingJun" }, p.id, p.hash);
vault.list({ type: "ai", id: "muse" }, { tag: "junaikey" });
vault.reminders({ type: "ai", id: "muse" });
```

## 驗證

`npm test` 8 測試；`npm run typecheck`。
本機 A–D 原模組全套 214 assertions 為封裝前正典行為依據。
