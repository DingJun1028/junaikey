# GitHub Expiring User Token 檢查清單（2026-12-23 查證）

## 政策（官方查證）
- **2027-01-05 起**，GitHub.com／GHE.com **新註冊**的 GitHub App 與 OAuth app 只支援 expiring user access token，註冊時 opt-out 選項消失（GitHub Changelog 2026-12-04）。
- User access token **8 小時**到期（`expires_in=28800`，GitHub App 前綴 `ghu_`）；refresh token **6 個月**（`refresh_token_expires_in=15897600`，前綴 `ghr_`，OAuth app 為 6 個月未用即到期）。
- **既有 app 與已發出的 token 不受影響**；installation token（本來就約 1 小時）、PAT（classic／fine-grained）不在此政策範圍。
- Refresh：`POST https://github.com/login/oauth/access_token`，參數 `client_id`＋`client_secret`（device flow 發的 token 免 secret）＋`grant_type=refresh_token`＋`refresh_token`。每次 refresh 回新 access＋新 refresh，**舊 pair 立即失效**（refresh token 一次性）。
- `bad_refresh_token`＝refresh token 無效/過期，只能重走 web／device flow 重新授權。
- 提前測試：授權時帶 `offline_access` scope，單次 opt-in expiring token，不必等新註冊；既有 app 也可在 Optional Features 開啟 expiration（舊 token 不會自動過期，需刪 token 或重新授權）。
- 來源：https://blog.github.com/changelog/2026-12-04-require-expiring-user-tokens-for-new-github-apps-and-oauth-apps-ga-ga/ ；https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/refreshing-user-access-tokens

## 現有整合盤點（2026-12-23，只讀 metadata，未讀 token 值）
| 整合 | 類型 | 受影響？ |
|---|---|---|
| gh CLI（DingJun1028，scopes repo/workflow/gist/read:org/delete_repo） | 既有 OAuth user token（`gho_`） | 否，已發出不受影響；但 scope 偏寬，另案收斂 |
| GitHub 連接器（Muse MCP） | 既有授權 | 否 |
| Freebuff GitHub OAuth（read:user/user:email，本人確認） | 既有 OAuth app 授權 | 否 |
| Google Antigravity（本人確認） | 既有授權 | 否 |
| GitGuardian／CodeRabbit／Snyk／Dependabot | 既有 GitHub App installation | 否（installation token 本來短效） |
| PAT「GitHub Obsidian」、classic PAT OmninoteVault | PAT | 否，非 user token 政策範圍 |
| itch.io GitHub 登入 | 既有 OAuth | 否 |
- API 限制：`/user/installations` 需 GitHub App user token，現有 gh token 回 403，installation 清單未能以 API 全盤列舉；上表依記憶與連接器盤點，新增整合時逐項補登。
- 結論：**現有整合零立即影響**；風險只在 2027-01-05 後「新註冊」app（含 staging／rebuild／新產品各註冊一個的情境）。

## 新 app 註冊前 Refresh Flow 檢查清單
- [ ] 註冊日期 ≥2027-01-05？是→預設 expiring，無 opt-out，先過本清單再註冊。
- [ ] Auth SDK 支援 refresh：Octokit 對 GitHub App 有支援、對 OAuth app 有已知缺口，註冊前查當版文件/原始碼，不假設。
- [ ] 儲存：access＋refresh 成對存密鑰庫（不入 repo/筆記/對話），記錄 `expires_in`／`refresh_token_expires_in` 到期時間 metadata。
- [ ] Refresh 時機：到期前提前 refresh 或 401 時 refresh 重試一次；並發 refresh 加鎖，避免一次性 refresh token 被雙花導致全失效。
- [ ] 原子更新：拿到新 pair 先落庫再用，舊 pair 已失效不可回退。
- [ ] 失效路徑：`bad_refresh_token`→引導重新授權（web/device flow），不無限重試、不換帳號規避。
- [ ] 長期閒置：refresh token 6 個月未用即死，排程/巡檢類整合需保活 refresh 或接受重新授權。
- [ ] 先測後上：用 `offline_access` 在既有 app 單次驗證 refresh 全流程，再註冊新 app。
- [ ] 註冊後回讀：確認 token 前綴/到期欄位符合預期，記入 OmniVault metadata（名稱、到期、輪替狀態），不記值。
