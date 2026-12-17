# Supabase 盤點（junaikey）

> 2026-12-18 掃描 main。只記變數名稱，不記值。密鑰只進環境變數／密鑰聖櫃，禁止寫入 repo 文件。

## 現況

- 無 `supabase/config.toml`、無 `supabase/migrations/`、無 Edge Functions（`supabase/functions/`）。
- 無 `@supabase/supabase-js` 依賴；程式碼未直接引用 `SUPABASE_*`（僅文件與範本）。
- `supabase_schema.sql`（根目錄，單檔）：`ai_logs`、`sync_events`、`favorites` 三表，皆 ENABLE RLS。
  - `ai_logs` / `sync_events`：SELECT `USING (true)` 公開可讀；INSERT 以 `actor`/`triggered_by` 白名單字串檢查（非 `auth.uid()`，anon 可偽造該欄位）。
  - `favorites`：`owner = auth.uid()::text OR is_public`，相對正確。
  - 另有 views 與 `get_recent_skill_stats` function（未設 `security_invoker`，需確認不繞過 RLS）。
- `deploy-vercel-supabase.ps1`：空檔。
- `.env.example` 已含 placeholder：`SUPABASE_URL`、`SUPABASE_ANON_KEY`、`SUPABASE_SERVICE_ROLE_KEY`、`SUPABASE_REST_URL`、`SUPABASE_KEY`、`GITHUB_SUPABASE_REST_URL`、`GITHUB_SUPABASE_KEY`。
- 文件另提及：`SUPABASE_DB_HOST`、`SUPABASE_DB_PORT`、`SUPABASE_DB_NAME`、`SUPABASE_DB_USER`、`SUPABASE_DB_PASSWORD`、`VITE_SUPABASE_URL`、`VITE_SUPABASE_ANON_KEY`。

## 待核准（production／密鑰，不在本 PR 執行）

1. 輪替曾寫入公開 repo 文件的 Supabase service role key、DB password 與其他 API key；anon key 一併評估輪替。僅刪 HEAD 不足，git history 仍可見。
2. 確認 `supabase_schema.sql` 是否已套用到 production；若已套用，收緊 `ai_logs`/`sync_events` 公開讀與 INSERT 檢查（改 `auth.uid()`／service role only）。
3. 決定是否正式導入 Supabase CLI（`supabase/config.toml` + timestamped migrations）取代根目錄單檔 SQL。
