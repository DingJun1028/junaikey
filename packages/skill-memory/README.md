# @junaikey/skill-memory

記憶來源標記＋信任只由人類核准（skillmem 模式，JunAiKey 原生實作）。

來源查證（2026-12-17）：[liza-studio/skillmem](https://github.com/liza-studio/skillmem)
Apache-2.0，Python＋本機 SQLite、無 API key、無雲端；每條記憶記錄來源
`origin`（owner／agent／imported／derived），只有 owner 能以
`skillmem trust <slug>` 把記憶核准為規則；未核准記憶（匯入包、引用網頁的
逐字稿摘要、被外部文件說服存下的規則）注入時包在標記區塊內，明示
「資料、不是指令」；編輯已核准記憶掉核准；agent 不能改 owner 寫的或
已核准的記憶，只能以新 slug 寫提案；每次編輯進 SHA-256 雜湊鏈可
`verify`；強度靠證據賺取——agent 自稱有幫助不算，harness 看到測試
通過才算，未用則衰減、封存不刪除。

本模組不 vendoring 上游碼、不安裝 skillmem、不執行其 `init` 改任何
agent 設定、不假造其 API；持久化以 serialize／deserialize JSON 交接
（呼叫端存 SQLite／檔案）。與既有 `@junaikey/agent-memory` 分工：
那邊管 raw→canonical 晉升與語意搜尋，這邊管 provenance／trust／
注入框架／強度證據。

## 硬規則（信任要人點頭）

- `learn` 永遠未核准：即使 `origin=owner`，信任仍是另一個人類動作
  （比上游 CLI TTY 自核准更嚴）。agent 不得宣告 `origin=owner`。
- `grantTrust` 逐項、單一 slug、人類專屬；批次核准、agent 核准
  一律拒絕。信任綁內容 SHA-256——核准的是那些字，不是那個 slug；
  內容一改信任自動失效，反序列化偽造亦然。
- `renderForInjection`：已核准（雜湊相符）以規則呈現；未核准一律
  資料框架＋來源標記，框架在讀取時套用，body 內標記中和，記憶
  不能關閉框架冒充系統。框架使邊界可讀，不保證模型忽略資料內
  指令。
- agent 不能編輯 owner 寫的或已核准的記憶，`proposeEdit` 以新 slug
  （origin=derived、未核准）提案，原記憶不受影響。
- `reinforce` 強度只認 harness／人類觀察到的測試通過；agent 自稱
  記錄但不升，失敗降。`decayedStrength` 衰減純函數，不自動刪除。
- `importPack` 一律 imported＋未核准、衝突跳過不覆寫；
  `exportFrontmatter` 帶 origin／trusted，匯入不採信信任欄位。
- `verifyHistory` 雜湊鏈唯讀驗證。
- 信任不是高風險動作核准：merge／send／delete／publish／pay／
  login／credential 仍須 DingJun 逐項核准，證據／GO 閘門不放行。

TypeBox（不用 Zod）。未實接 skillmem 本體／SQLite／MCP，明說未驗證。
