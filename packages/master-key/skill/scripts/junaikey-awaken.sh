#!/usr/bin/env bash
# ============================================================================
# junaikey-awaken.sh — 萬能元鑰安全喚醒包裝器（安全子集，v1.0.0）
# 來源：DingJun 貼入 junaikey.sh v2.0.0 稽核適配（2026-12-24，借模式不照裝）。
# 保留模式：入口健檢 fail-closed、stdin </dev/null 規避非 tty 故障、
#           Superpowers 7 階段追蹤白名單、backend auto。
# 不採用：寫死個人路徑、明文 .env 全載入、唯讀指令載入憑證、
#         NCB 為預設後端（正典：Supabase SSOT、NCB 僅 optional adapter）。
# 金鑰只 metadata：本腳本不讀、不載入、不回顯任何憑證值；
# 後端判定只看環境變數「是否存在」，不輸出其值。
#
# 環境變數（皆選填，不寫死路徑）：
#   JUNAIKEY_ENTRY          委派入口檔（.mjs/.js）；run 指令必填
#   JUNAIKEY_BACKEND        auto|supabase|ncb|local（預設 auto）
#   JUNAIKEY_NCB_ADAPTER=1  明示啟用 NCB optional adapter（未設則 ncb 拒絕）
#   JUNAIKEY_SUPABASE_URL   僅以存在與否判定 auto→supabase，值不輸出
#   JUNAIKEY_STATE_DIR      本機狀態目錄（預設 ~/.junaikey）
#
# 用法：
#   junaikey-awaken.sh health
#   junaikey-awaken.sh superpowers <stage> <status> [--source=X] [--sourceOrigin=X] [--notes=X]
#   junaikey-awaken.sh superpowers-list
#   junaikey-awaken.sh superpowers-reset --yes
#   junaikey-awaken.sh run [--backend=X] [--clear-cache] -- <entry args...>
# ============================================================================
set -euo pipefail

STATE_DIR="${JUNAIKEY_STATE_DIR:-$HOME/.junaikey}"
LEDGER="$STATE_DIR/superpowers.jsonl"
STAGES="brainstorming worktrees plans subagent tdd codereview finish5t"
STATUSES="start done blocked skipped"

die() { echo "[junaikey] ✗ $*" >&2; exit 2; }

# 明文憑證檔載入一律拒絕（安全子集邊界）
for arg in "$@"; do
  case "$arg" in
    --env-file|--env-file=*) die "拒絕 --env-file：憑證不經明文檔載入，走安全卡／金鑰庫 metadata" ;;
  esac
done

in_list() { # 完整單一項目比對，拒絕多項組合子字串
  local item
  for item in $2; do [ "$1" = "$item" ] && return 0; done
  return 1
}

# backend 解析：只回名稱，不碰值。auto = supabase（SSOT）→ local；
# ncb 僅在 adapter 明示啟用時可用，否則 fail-closed。
resolve_backend() {
  local want="${1:-${JUNAIKEY_BACKEND:-auto}}"
  case "$want" in
    auto)
      if [ -n "${JUNAIKEY_SUPABASE_URL:-}" ]; then echo "supabase"; else echo "local"; fi ;;
    supabase|local) echo "$want" ;;
    ncb)
      [ "${JUNAIKEY_NCB_ADAPTER:-}" = "1" ] \
        || die "backend=ncb 需明示 JUNAIKEY_NCB_ADAPTER=1（NCB 僅 optional adapter）"
      echo "ncb" ;;
    *) die "未知 backend: $want（合法值 auto|supabase|ncb|local）" ;;
  esac
}

cmd_health() {
  local backend; backend="$(resolve_backend)"
  if [ -n "${JUNAIKEY_ENTRY:-}" ] && [ ! -f "$JUNAIKEY_ENTRY" ]; then
    die "JUNAIKEY_ENTRY 不存在: $JUNAIKEY_ENTRY"
  fi
  command -v node >/dev/null 2>&1 || die "找不到 node（run 委派需要；唯讀指令不需憑證）"
  echo "[junaikey] ✓ health backend=$backend entry=${JUNAIKEY_ENTRY:-（未設，僅本機指令）} state=$STATE_DIR"
}

# 整筆紀錄以 python3 JSON 編碼器建立（控制字元完整跳脫）；
# python3 為 superpowers 寫入的明示相依，缺失 fail-closed。
json_record() {
  command -v python3 >/dev/null 2>&1 || die "superpowers 寫入需要 python3（JSON 編碼）"
  JK_TS="$1" JK_STAGE="$2" JK_STATUS="$3" JK_SOURCE="$4" JK_ORIGIN="$5" JK_NOTES="$6" \
  python3 -c 'import json,os; print(json.dumps({"ts":os.environ["JK_TS"],"stage":os.environ["JK_STAGE"],"status":os.environ["JK_STATUS"],"source":os.environ["JK_SOURCE"],"sourceOrigin":os.environ["JK_ORIGIN"],"notes":os.environ["JK_NOTES"]},ensure_ascii=False,separators=(",",":")))'
}

cmd_superpowers() {
  [ $# -ge 2 ] || die "用法: superpowers <stage> <status> [--source=X] [--sourceOrigin=X] [--notes=X]"
  local stage="$1" status="$2"; shift 2
  in_list "$stage" "$STAGES" || die "未知階段: $stage（合法值: $STAGES）"
  in_list "$status" "$STATUSES" || die "未知狀態: $status（合法值: $STATUSES）"
  local source="cli" origin="manual" notes=""
  while [ $# -gt 0 ]; do
    case "$1" in
      --source=*) source="${1#*=}" ;;
      --sourceOrigin=*) origin="${1#*=}" ;;
      --notes=*) notes="${1#*=}" ;;
      *) die "未知參數: $1" ;;
    esac
    shift
  done
  mkdir -p "$STATE_DIR"
  json_record "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$stage" "$status" "$source" "$origin" "$notes" >> "$LEDGER"
  echo "[junaikey] ✓ superpowers $stage=$status（本機帳本 $LEDGER）"
}

cmd_superpowers_list() {
  if [ -f "$LEDGER" ]; then cat "$LEDGER"; else echo "[junaikey] （尚無階段紀錄）"; fi
}

cmd_superpowers_reset() {
  [ "${1:-}" = "--yes" ] || die "重置需明示 --yes（刪除本機階段帳本）"
  rm -f "$LEDGER"
  echo "[junaikey] ✓ superpowers 帳本已重置"
}

cmd_run() {
  local backend_override="" clear_cache=0
  local -a passthrough=()
  while [ $# -gt 0 ]; do
    case "$1" in
      --backend=*) backend_override="${1#*=}" ;;   # 解析後不傳給入口（修原版重複傳遞）
      --clear-cache) clear_cache=1 ;;               # 同上，不傳給入口
      --) shift; passthrough=("$@"); break ;;
      *) passthrough+=("$1") ;;
    esac
    shift
  done
  [ -n "${JUNAIKEY_ENTRY:-}" ] || die "run 需設定 JUNAIKEY_ENTRY（不寫死個人路徑）"
  [ -f "$JUNAIKEY_ENTRY" ] || die "JUNAIKEY_ENTRY 不存在: $JUNAIKEY_ENTRY"
  command -v node >/dev/null 2>&1 || die "找不到 node"
  local backend; backend="$(resolve_backend "$backend_override")"
  if [ "$clear_cache" = "1" ]; then rm -rf "$STATE_DIR/cache"; fi
  # stdin 規避非 tty 故障；只傳 backend 名稱，不載入任何憑證檔
  exec env JUNAIKEY_BACKEND="$backend" node "$JUNAIKEY_ENTRY" "${passthrough[@]}" </dev/null
}

case "${1:-}" in
  health) shift; cmd_health "$@" ;;
  superpowers) shift; cmd_superpowers "$@" ;;
  superpowers-list) shift; cmd_superpowers_list "$@" ;;
  superpowers-reset) shift; cmd_superpowers_reset "$@" ;;
  run) shift; cmd_run "$@" ;;
  *) die "用法: junaikey-awaken.sh health|superpowers|superpowers-list|superpowers-reset|run" ;;
esac
