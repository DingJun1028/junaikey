# 服務商輪替 Playbook 模板（只步驟、不含值）

通用順序：核准卡 → 登入/2FA（DingJun 核准）→ 建新（最小權限、命名含日期）→ 切換使用端 → 撤舊 → 確認舊值失效 → seal 進聖櫃 → 回報 metadata。外洩時先撤舊再建新。

## Supabase
- 頁面：Project Settings → API（anon/service_role/secret/publishable）、Database（DB 密碼）、Account → Access Tokens。
- 注意：service_role/secret 繞過 RLS，永不進前端；輪換後同步 Edge Function secrets 與使用端 env；JWT secret 輪換會使既有 session 失效，先排維護窗。

## GitHub
- 頁面：Settings → Developer settings → Personal access tokens（fine-grained 優先，限 repo/權限/到期日）；Actions secrets 逐 repo 更新。
- 注意：舊 token 撤銷後檢查 Actions/外部整合是否仍引用；SSH key 另在 Settings → SSH keys 管理。

## Cloudflare
- 頁面：My Profile → API Tokens（限 zone/權限，如 Workers Routes:Edit 與 DNS:Edit 分開建）。
- 注意：Global API Key 不使用；token 建立後只顯示一次，立即 seal；撤舊前確認使用端已切換。

## Meta（Model API）
- 頁面：dev.meta.ai → 專案 → API Keys（建新/撤舊）；auth.meta.ai 登入由 DingJun 核准/親手。
- 注意：key 只進環境變數 `MODEL_API_KEY` 與聖櫃；免費額度/費率與 key 分開記錄；撤舊前確認使用端（junaikey/Omniesggo/OmniCard/Dashboard 共用模組）已切換。

## GROQ
- 頁面：console.groq.com → API Keys（建新/刪除舊）。
- 注意：使用端含 esggo crewai-run 與各 repo Actions secrets；模型名稱以 vars 管理不寫死；401 先查 key 有效性再查模型。

## CrewAI AMP
- 頁面：app.crewai.com → crew 詳情 → Status tab（Bearer Token / User Bearer Token）。
- 注意：org token 與 user token 分開 seal、標 used_by；每 crew 獨立 base URL 一併記 metadata（URL 非機密）；撤舊後跑 live-verify 唯讀驗證。

## Vercel
- 頁面：Account Settings → Tokens（限 scope/到期日）；專案 env 逐專案更新。
- 注意：先確認專案仍在用（已遷 Cloudflare Pages 者斷 Git 連動並撤 token）；env 更新後需 redeploy 才生效，排維護窗。

## 其他服務（模板）
- 服務/項目/範圍/舊值處置寫入核准卡；官方替換頁面 URL 記錄於此（不含值）；最小權限與到期日必填；完成後 audit 核對。
