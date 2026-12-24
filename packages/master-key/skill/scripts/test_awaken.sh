#!/usr/bin/env bash
# test_awaken.sh — junaikey-awaken.sh 安全子集測試（暫存目錄實跑，不碰真實聖櫃/狀態）
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
AWAKEN="$HERE/junaikey-awaken.sh"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
export JUNAIKEY_STATE_DIR="$TMP/state"
unset JUNAIKEY_ENTRY JUNAIKEY_BACKEND JUNAIKEY_NCB_ADAPTER JUNAIKEY_SUPABASE_URL
pass=0; fail=0
check() { # name expected_exit actual_exit
  if [ "$2" = "$3" ]; then pass=$((pass+1)); echo "ok - $1";
  else fail=$((fail+1)); echo "FAIL - $1 (want exit $2, got $3)"; fi
}
run() { "$@" >/dev/null 2>&1; echo $?; }

check "health 本機" 0 "$(run bash "$AWAKEN" health)"
check "未知指令拒絕" 2 "$(run bash "$AWAKEN" bogus)"
check "--env-file 拒絕" 2 "$(run bash "$AWAKEN" health --env-file=x.env)"
check "superpowers 合法" 0 "$(run bash "$AWAKEN" superpowers brainstorming start --notes='a "quoted" note')"
check "superpowers 未知階段" 2 "$(run bash "$AWAKEN" superpowers bogus start)"
check "superpowers 未知狀態" 2 "$(run bash "$AWAKEN" superpowers plans bogus)"
check "superpowers 未知參數" 2 "$(run bash "$AWAKEN" superpowers plans done --bogus=1)"
check "superpowers 多項組合拒絕" 2 "$(run bash "$AWAKEN" superpowers "plans subagent" "done blocked")"
check "superpowers 控制字元 notes" 0 "$(run bash "$AWAKEN" superpowers plans done --notes=$'a\bb')"
out="$(bash "$AWAKEN" superpowers-list)"
case "$out" in *'"stage":"brainstorming"'*'"status":"start"'*) check "list 含紀錄" 0 0 ;; *) check "list 含紀錄" 0 1 ;; esac
case "$out" in *'a \"quoted\" note'*) check "notes JSON 跳脫" 0 0 ;; *) check "notes JSON 跳脫" 0 1 ;; esac
check "reset 無 --yes 拒絕" 2 "$(run bash "$AWAKEN" superpowers-reset)"
check "reset --yes" 0 "$(run bash "$AWAKEN" superpowers-reset --yes)"
check "ncb 未啟用 adapter 拒絕" 2 "$(run env JUNAIKEY_BACKEND=ncb bash "$AWAKEN" health)"
check "ncb adapter 明示可用" 0 "$(run env JUNAIKEY_BACKEND=ncb JUNAIKEY_NCB_ADAPTER=1 bash "$AWAKEN" health)"
check "未知 backend 拒絕" 2 "$(run env JUNAIKEY_BACKEND=bogus bash "$AWAKEN" health)"
check "run 無 entry 拒絕" 2 "$(run bash "$AWAKEN" run -- awaken)"
check "entry 不存在 fail-closed" 2 "$(run env JUNAIKEY_ENTRY="$TMP/nope.mjs" bash "$AWAKEN" health)"

# stub 入口：驗 backend 傳遞、--backend/--clear-cache 不重複傳遞、stdin 已關閉
cat > "$TMP/stub.mjs" <<'EOF'
import { readFileSync } from 'node:fs';
let stdin = '';
try { stdin = readFileSync(0, 'utf8'); } catch { stdin = ''; }
console.log(JSON.stringify({ backend: process.env.JUNAIKEY_BACKEND, args: process.argv.slice(2), stdin }));
EOF
mkdir -p "$JUNAIKEY_STATE_DIR/cache"; touch "$JUNAIKEY_STATE_DIR/cache/x"
out="$(printf 'non-empty-stdin' | JUNAIKEY_ENTRY="$TMP/stub.mjs" bash "$AWAKEN" run --backend=local --clear-cache -- awaken extra)"
case "$out" in *'"backend":"local"'*'"args":["awaken","extra"]'*'"stdin":""'*) check "run 委派傳遞正確" 0 0 ;; *) check "run 委派傳遞正確" 0 1 ;; esac
[ ! -e "$JUNAIKEY_STATE_DIR/cache" ]; check "--clear-cache 清本機 cache" 0 $?
out="$(JUNAIKEY_ENTRY="$TMP/stub.mjs" JUNAIKEY_SUPABASE_URL="https://example.invalid" bash "$AWAKEN" run -- awaken)"
case "$out" in *'"backend":"supabase"'*) check "auto→supabase（SSOT）" 0 0 ;; *) check "auto→supabase（SSOT）" 0 1 ;; esac
case "$out" in *example.invalid*) check "憑證值不輸出" 0 1 ;; *) check "憑證值不輸出" 0 0 ;; esac

echo "pass=$pass fail=$fail"
[ "$fail" = "0" ]
