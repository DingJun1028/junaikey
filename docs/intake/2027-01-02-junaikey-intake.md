# 系統入冊包 2027-01-02

狀態：已入冊，待逐項落地。本檔為索引；原件由 DingJun 保管（本機 shared/junaikey/intake/2027-01-02/）。

## 入冊清單

1. 完全集成-2027-01-02.md（1,629B）— Muse 完全集成邊界與證據、缺口 5 項。
2. README-使用說明.md（25,364B）— SceneStep 一鍵推廣程式 CLI 文件；自測 75/75 PASS；M1–M9 未補齊。
3. JunAiKey-AITable資料庫設計-2027-01-02.pdf（422,925B）— 1 Space／9 datasheet／12 共通欄位；spaceId 待提供。
4. 真機驗證包-2027-01-01.pdf（1,122,456B）— 真機 20+ 項逐項勾選與 Space G1–G10；未勾不得宣告通過。

## 落地產出

- docs/intake/2027-01-02-aitable-schema.json — 9 表欄位、型別、選項白名單、共通欄位、Zapier 三流程、四步建置、邊界。與 packages/aitable-records 技能對映，spaceId 到位後可直接建表。

## 口徑

邀請碼 DINGJUN（好友 500＋受邀 500＝1,000 點上限）、trial 7 天、短影音 ≤1 分鐘含浮水印。VaultMeta 只存 metadata、永不存值。candidate 不自動升 canon。真機未驗不得寫入 canon。

## 缺口

1. AITable spaceId 未提供 → 不能建表。
2. AITABLE_API_TOKEN 未設 → 技能 self-test 待金鑰。
3. 11 域 OmniTag 白名單未列名（schema 標 domainsWhitelist=null）。
4. 真機 20+ 項與 Space G1–G10 未執行。
5. 推廣程式 M1–M9 未補齊（連接器寄送、排程、日誌歸檔）。
6. LINE 多選送出、Threads／FB 登入發文受阻（WDA 離線／Unattended）。

## 下一步（逐項核准）

1. 提供 AITable Space → 建 9 表。
2. 設 AITABLE_API_TOKEN → nodes→fields→list→dry-run→寫一筆→回讀。
3. 種子資料（技能清冊／registry，去識別、無密鑰）。
4. Zapier 三流程草稿審閱後啟用。
