# AGENTS.md — JunAiKey 代理工作規則

本檔供 AI coding agent（Muse、Codex、Gemini 等）在此 repo 工作時遵循。
繁體中文為主、英文符號為輔。

## Supabase CLI v3（agentic debugging）

本 repo 使用 Supabase/Postgres。Supabase CLI v3 起，指令預設打**本地**，
遠端變更需明確指定並經使用者確認。agent 必須遵守：

- **預設本地 target**：能本地跑的指令（如 `supabase db push`）預設作用於
  local stack（127.0.0.1:54322），不需也不能假設它會打遠端。
  每條指令先印 `Target:` 行，執行前先看 target 是否符合預期。
- **遠端加 `--remote`**：要作用於 linked project 時明確加 `--remote`
  （也可 `--remote=<project-ref>`）。只支援遠端的指令
  （如 `supabase functions deploy`）例外，本來就用 linked project。
- **遠端變更先問使用者，再加 `--yes`**：push／deploy／delete 等會改遠端的
  指令，v3 會要求確認；agent 執行時 CLI 會直接停下並回錯誤
  「This is an agent run: ask the user before re-running with --yes」。
  agent **不可自行加 `--yes` 繞過**，必須先取得使用者明確同意，
  才可重跑 `supabase db push --yes --remote` 這類指令。
- **Agentic debugging（唯讀，不需確認）**：查 production 問題先用唯讀路徑，
  不要直接改資料：
  - `supabase logs --remote --output-format json` 讀遠端 log
    （可依 service／level／time 過濾，或 `--sql` 查 logs 表）。
  - `supabase db query --remote --read-only "<select ...>"` 唯讀查資料，
    只接受讀取語句。
  - API 回應 header 有 `sb-request-id`；拿到失敗請求的 ID 後，
    用一條 SQL 以 `log_attributes['request_id']` 撈齊該請求在
    API Gateway／Auth／Storage／Edge Functions 的全部 log 行。
- **Config 變更後驗證**：改完 Supabase config（`config.jsonc` 或舊
  `config.toml`，兩者皆支援）後，跑
  `supabase config validate --output-format json`，修掉它回報的每個錯誤；
  首次 `supabase config push` 前先 `supabase config diff` 看差異
  （v3 起 flags 與環境變數會覆寫 config 檔）。
- **CI 指令需 `--remote --yes`**：CI 無人值守，v2 寫法在 v3 會失敗且不做
  任何變更。workflow 裡凡是要打遠端又會改遠端的 supabase 指令，
  一律寫成 `supabase db push --yes --remote`、
  `supabase functions deploy --yes` 形式。
  （2026-12-12 檢查：本 repo `.github/workflows/deploy.yml`、
  `package.json` scripts 與 shell 腳本目前皆無 supabase CLI 指令，
  新增時依本條寫。）
- 升級注意：v3 schema diff 引擎預設改 pg-delta（`db diff`／`db pull`
  產生的 SQL 可能與舊版不同）；`[inbucket]` config 段改名 `[local_smtp]`。

參考：https://supabase.com/blog/supabase-cli-v3-agentic-debugging
