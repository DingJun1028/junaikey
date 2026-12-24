# 安全喚醒包裝器（junaikey.sh 稽核適配，2026-12-24）

來源：DingJun 貼入 `junaikey.sh` v2.0.0（Windows 路徑、secret-vault 明文 `.env`
全載入、NCB backend auto、Superpowers 7 階段追蹤、stdin `</dev/null`）。
裁決：借模式不照裝。安全子集實作於 `scripts/junaikey-awaken.sh`，
測試 `scripts/test_awaken.sh`（暫存目錄實跑，不碰真實聖櫃）。

## 保留的模式

| 模式 | 適配後 |
|---|---|
| 入口健檢 fail-closed | `health`：entry 設定但不存在、backend 不合法、無 node → exit 2 |
| stdin 規避非 tty | `run` 委派固定 `</dev/null` |
| Superpowers 7 階段 | brainstorming／worktrees／plans／subagent／tdd／codereview／finish5t，狀態 start／done／blocked／skipped 白名單；本機 JSONL 帳本（`$JUNAIKEY_STATE_DIR/superpowers.jsonl`） |
| backend auto | auto → supabase（SSOT，僅看 `JUNAIKEY_SUPABASE_URL` 是否存在）→ local；ncb 僅 `JUNAIKEY_NCB_ADAPTER=1` 明示啟用（optional adapter） |

## 不採用的部分（與正典衝突）

- 明文 `.env` 憑證單一來源全載入子程序：與金鑰庫「只 metadata、90 日輪替、
  安全卡交付」衝突。適配版 `--env-file` 一律拒絕，唯讀指令不需憑證，
  不讀、不載入、不回顯任何憑證值。
- NCB 為預設後端：正典 Supabase SSOT、NCB 僅 optional adapter。
- 寫死個人路徑（Windows 個人目錄／專案目錄）：改環境變數
  `JUNAIKEY_ENTRY`／`JUNAIKEY_STATE_DIR`，未設 fail-closed 具名。
- 階段追蹤直寫 NCB：改本機帳本；同步至 Supabase 另案逐項核准。

## 修復的原版缺陷

- `--backend=`／`--clear-cache` 解析後仍原樣傳給入口（重複傳遞）→ 解析後剝除。
- 兩分支程式碼完全相同（dead code）→ 單一路徑。
- `JUNAKEY_BACKEND` 拼字 → `JUNAIKEY_BACKEND`。
- 所有指令（含唯讀 list）載入全部憑證 → 唯讀零憑證。
- reset 無確認 → 需明示 `--yes`。

## 邊界

- 本腳本不做 unlock、不碰金鑰值；登入／2FA 由 DingJun 親手。
- `run` 只傳 backend 名稱給入口；入口自身需要的憑證走既有安全路徑，
  不經本包裝器。
- Windows 原版若續用，建議同步上述修復；本子集未在 Windows 實測。
