#!/usr/bin/env python3
"""JunAiKey CLI（萬能元鑰命令列）v0.1.0。

七鎖對齊：status / learn / vault / note / doctor / version。
設計邊界（fail-closed）：
- 零依賴（Python 標準庫）、預設無網路呼叫、預設唯讀；
  唯一寫入是明確指令 `learn record`（append-only，與 learn.py 同格式）。
- 金鑰庫只讀 metadata 索引、只輸出 allowlist 欄位（名稱/類別/日期），
  索引中即使誤含 secret/password/value 欄位也永不輸出。
- 資料來源不存在或格式錯誤時明示 unknown 並以非 0 exit code 回報，
  不推測、不冒充正常。

Exit code：0 成功；1 doctor/status --strict 發現問題；
2 用法錯誤（argparse）；3 資料來源缺失或格式錯誤（fail-closed）。

環境變數：
- JUNAIKEY_STATE_DIR      learn.jsonl 目錄（預設 ~/.junaikey）
- JUNAIKEY_VAULT_DIR      萬能筆記 vault（預設 ~/workspace/obsidian-vault）
- JUNAIKEY_VAULT_INDEX    OmniVault metadata 索引 JSON（預設 ~/.junaikey/vault-index.json）
- JUNAIKEY_MEMORY_FILE    記憶庫主檔（預設 ~/MEMORY.md）
- JUNAIKEY_REPO_DIR       junaikey 倉本機路徑（未設定則最佳實踐鎖標 unknown，不連網）
"""
import argparse
import json
import os
import sys
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta, timezone

VERSION = "0.1.0"
TAIPEI = timezone(timedelta(hours=8))
OUTCOMES = ("success", "partial", "fail")
# 金鑰庫 metadata allowlist：只有這些欄位可輸出，其餘一律丟棄。
VAULT_FIELDS = ("name", "category", "service", "updated_at", "rotate_after", "expires_at")


def _env(name, default):
    return os.environ.get(name) or default


def state_dir():
    return _env("JUNAIKEY_STATE_DIR", os.path.expanduser("~/.junaikey"))


def learn_path():
    return os.path.join(state_dir(), "learn.jsonl")


def vault_dir():
    return _env("JUNAIKEY_VAULT_DIR", os.path.expanduser("~/workspace/obsidian-vault"))


def vault_index_path():
    return _env("JUNAIKEY_VAULT_INDEX", os.path.join(state_dir(), "vault-index.json"))


def memory_file():
    return _env("JUNAIKEY_MEMORY_FILE", os.path.expanduser("~/MEMORY.md"))


def emit(data, as_json, text_lines):
    if as_json:
        print(json.dumps(data, ensure_ascii=False, indent=2))
    else:
        for line in text_lines:
            print(line)


# ---------- 成長鎖（learn，與 learn.py 格式相容） ----------

def load_learn_records():
    path = learn_path()
    if not os.path.exists(path):
        return []
    records = []
    with open(path, encoding="utf-8") as f:
        for lineno, line in enumerate(f, 1):
            line = line.strip()
            if not line:
                continue
            try:
                records.append(json.loads(line))
            except json.JSONDecodeError as e:
                raise ValueError(f"learn.jsonl 第 {lineno} 行格式錯誤：{e.msg}") from e
    return records


def grade(total, success):
    if total == 0:
        return "未習"
    rate = success / total
    if total >= 20 and rate >= 0.85:
        return "絕妙"
    if total >= 10 and rate >= 0.75:
        return "精通"
    if total >= 3 and rate >= 0.6:
        return "熟練"
    return "見習"


def summarize_learn(records):
    by_skill = defaultdict(Counter)
    combos = Counter()
    for r in records:
        by_skill[r.get("skill", "?")][r.get("outcome", "?")] += 1
        combos[r.get("combo", r.get("skill", "?"))] += 1
    skills = {}
    for skill, counts in sorted(by_skill.items()):
        total = sum(counts[o] for o in OUTCOMES)
        success = counts["success"]  # partial 不計成功（同 learn.py）
        skills[skill] = {
            "total": total,
            "success": success,
            "partial": counts["partial"],
            "fail": counts["fail"],
            "success_rate": round(success / total, 3) if total else 0,
            "grade": grade(total, success),
        }
    return {"skills": skills, "combos": dict(combos.most_common())}


def cmd_learn_record(args):
    path = learn_path()
    os.makedirs(os.path.dirname(path), exist_ok=True)
    rec = {
        "ts": datetime.now(TAIPEI).isoformat(timespec="minutes"),
        "skill": args.skill,
        "combo": args.combo or args.skill,
        "outcome": args.outcome,
        "note": args.note,
    }
    with open(path, "a", encoding="utf-8") as f:
        f.write(json.dumps(rec, ensure_ascii=False) + "\n")
    emit({"recorded": rec, "path": path}, args.json,
         [f"已記帳：{rec['skill']} {rec['outcome']} -> {path}"])
    return 0


def cmd_learn_stats(args):
    try:
        summary = summarize_learn(load_learn_records())
    except ValueError as e:
        print(f"錯誤（fail-closed）：{e}", file=sys.stderr)
        return 3
    lines = []
    if not summary["skills"]:
        lines.append("尚無記帳（未習）。")
    for skill, s in summary["skills"].items():
        lines.append(
            f"{skill}：{s['grade']} total={s['total']} success={s['success']} "
            f"partial={s['partial']} fail={s['fail']} rate={s['success_rate']}")
    for combo, n in summary["combos"].items():
        lines.append(f"  combo {combo} x{n}")
    emit(summary, args.json, lines)
    return 0


# ---------- 金鑰庫（vault，metadata 唯讀、allowlist 輸出） ----------

def load_vault_records():
    path = vault_index_path()
    if not os.path.exists(path):
        return None  # 缺失：呼叫端 fail-closed 明示，不推測
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    records = data.get("records") if isinstance(data, dict) else data
    if not isinstance(records, list):
        raise ValueError("vault index 格式錯誤：預期 list 或 {records: [...]}")
    # allowlist 過濾：secret/password/value 等欄位在此即丟棄，永不進入輸出。
    return [{k: r.get(k) for k in VAULT_FIELDS if k in r}
            for r in records if isinstance(r, dict)]


def _parse_date(value):
    if not value:
        return None
    try:
        return date.fromisoformat(str(value)[:10])
    except ValueError:
        return None


def vault_summary(records, today=None):
    today = today or datetime.now(TAIPEI).date()
    due14 = due75 = overdue = 0
    nearest = None
    for r in records:
        d = _parse_date(r.get("rotate_after") or r.get("expires_at"))
        if d is None:
            continue
        delta = (d - today).days
        if delta < 0:
            overdue += 1
        elif delta <= 14:
            due14 += 1
        elif delta <= 75:
            due75 += 1
        if nearest is None or d < nearest:
            nearest = d
    return {
        "total": len(records),
        "overdue": overdue,
        "due_within_14d": due14,
        "due_within_75d": due75,
        "nearest_due": nearest.isoformat() if nearest else None,
        "records": records,
    }


def cmd_vault(args):
    try:
        records = load_vault_records()
    except (ValueError, json.JSONDecodeError) as e:
        print(f"錯誤（fail-closed）：vault index 無法解析：{e}", file=sys.stderr)
        return 3
    if records is None:
        print(f"金鑰庫 metadata 索引不存在：{vault_index_path()}"
              "（未設定 JUNAIKEY_VAULT_INDEX 時不推測內容）", file=sys.stderr)
        return 3
    s = vault_summary(records)
    lines = [f"金鑰庫 metadata：共 {s['total']} 筆，逾期 {s['overdue']}，"
             f"14 日內到期 {s['due_within_14d']}，75 日內到期 {s['due_within_75d']}，"
             f"最近到期 {s['nearest_due'] or '—'}（只顯示 metadata，不含任何金鑰值）"]
    for r in s["records"]:
        lines.append(f"  {r.get('name', '?')} [{r.get('category', '?')}] "
                     f"updated={r.get('updated_at', '—')} "
                     f"rotate_after={r.get('rotate_after') or r.get('expires_at') or '—'}")
    emit(s, args.json, lines)
    return 0


# ---------- 萬能筆記 / 知識庫（note，唯讀統計） ----------

def note_summary():
    root = vault_dir()
    if not os.path.isdir(root):
        return None
    total = 0
    by_top = Counter()
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if not d.startswith(".")]
        for fn in filenames:
            if fn.endswith(".md"):
                total += 1
                rel = os.path.relpath(dirpath, root)
                by_top[rel.split(os.sep)[0] if rel != "." else "(根目錄)"] += 1
    return {"vault_dir": root, "markdown_total": total,
            "by_top_dir": dict(sorted(by_top.items()))}


def cmd_note(args):
    s = note_summary()
    if s is None:
        print(f"萬能筆記 vault 不存在：{vault_dir()}", file=sys.stderr)
        return 3
    lines = [f"萬能筆記：{s['vault_dir']} 共 {s['markdown_total']} 篇 md"]
    for top, n in s["by_top_dir"].items():
        lines.append(f"  {top}：{n}")
    emit(s, args.json, lines)
    return 0


# ---------- 七鎖總覽（status） ----------

def lock_status():
    locks = []

    note = note_summary()
    locks.append({"lock": "知識庫", "state": "ok" if note else "unknown",
                  "detail": f"vault {note['markdown_total']} 篇 md" if note
                            else f"vault 不存在：{vault_dir()}"})

    repo = os.environ.get("JUNAIKEY_REPO_DIR")
    if repo and os.path.isfile(os.path.join(repo, ".github/workflows/packages-test.yml")):
        locks.append({"lock": "最佳實踐", "state": "ok",
                      "detail": "本機倉 packages-test workflow 存在（CI 真值需回讀 GitHub）"})
    else:
        locks.append({"lock": "最佳實踐", "state": "unknown",
                      "detail": "未設定 JUNAIKEY_REPO_DIR 或 workflow 不存在；預設不連網，不宣稱 CI 狀態"})

    mf = memory_file()
    if os.path.isfile(mf):
        locks.append({"lock": "記憶庫", "state": "ok",
                      "detail": f"{mf}（{os.path.getsize(mf)} bytes）"})
    else:
        locks.append({"lock": "記憶庫", "state": "unknown",
                      "detail": f"記憶主檔不存在：{mf}"})

    try:
        records = load_vault_records()
    except (ValueError, json.JSONDecodeError):
        records = "invalid"
    if records is None:
        locks.append({"lock": "金鑰庫", "state": "unknown",
                      "detail": f"metadata 索引不存在：{vault_index_path()}（不推測）"})
    elif records == "invalid":
        locks.append({"lock": "金鑰庫", "state": "warn",
                      "detail": "metadata 索引格式錯誤（fail-closed，未輸出內容）"})
    else:
        s = vault_summary(records)
        state = "warn" if (s["overdue"] or s["due_within_14d"]) else "ok"
        locks.append({"lock": "金鑰庫", "state": state,
                      "detail": f"{s['total']} 筆 metadata，逾期 {s['overdue']}，"
                                f"14 日內到期 {s['due_within_14d']}（不含金鑰值）"})

    try:
        summary = summarize_learn(load_learn_records())
        jk = summary["skills"].get("junaikey")
        if jk:
            locks.append({"lock": "成長", "state": "ok",
                          "detail": f"junaikey {jk['grade']} total={jk['total']} rate={jk['success_rate']}"})
        else:
            locks.append({"lock": "成長", "state": "warn",
                          "detail": "learn.jsonl 無 junaikey 記帳（未習）"})
    except ValueError as e:
        locks.append({"lock": "成長", "state": "warn", "detail": str(e)})

    locks.append({"lock": "總司令台", "state": "unknown",
                  "detail": "Dashboard 為 JS 渲染、預設不連網，渲染真值未驗證，不宣稱正常"})

    locks.append({"lock": "萬能筆記", "state": "ok" if note else "unknown",
                  "detail": f"收件匣 {note['by_top_dir'].get('00-收件匣', 0)} 篇／共 {note['markdown_total']} 篇"
                            if note else f"vault 不存在：{vault_dir()}"})
    return locks


def cmd_status(args):
    locks = lock_status()
    lines = [f"JunAiKey 七鎖總覽 v{VERSION}（唯讀、無網路）"]
    for item in locks:
        lines.append(f"  [{item['state']:>7}] {item['lock']}：{item['detail']}")
    emit({"version": VERSION, "locks": locks}, args.json, lines)
    if args.strict and any(i["state"] != "ok" for i in locks):
        return 1
    return 0


# ---------- doctor（環境檢查，fail-closed 明示） ----------

def doctor_checks():
    checks = []
    checks.append({"check": "python", "ok": sys.version_info >= (3, 9),
                   "detail": f"Python {sys.version.split()[0]}（需 >=3.9）"})
    sd = state_dir()
    parent = sd if os.path.isdir(sd) else os.path.dirname(sd) or "."
    checks.append({"check": "state_dir", "ok": os.access(parent, os.W_OK),
                   "detail": f"{sd}（learn record 寫入位置）"})
    try:
        n = len(load_learn_records())
        checks.append({"check": "learn.jsonl", "ok": True,
                       "detail": f"{learn_path()} 可解析，{n} 筆"})
    except ValueError as e:
        checks.append({"check": "learn.jsonl", "ok": False, "detail": str(e)})
    checks.append({"check": "note_vault", "ok": os.path.isdir(vault_dir()),
                   "detail": vault_dir()})
    checks.append({"check": "memory_file", "ok": os.path.isfile(memory_file()),
                   "detail": memory_file()})
    try:
        records = load_vault_records()
        checks.append({"check": "vault_index", "ok": records is not None,
                       "detail": f"{vault_index_path()} "
                                 + (f"{len(records)} 筆 metadata" if records is not None
                                    else "不存在（金鑰庫鎖將標 unknown）")})
    except (ValueError, json.JSONDecodeError) as e:
        checks.append({"check": "vault_index", "ok": False,
                       "detail": f"格式錯誤：{e}"})
    checks.append({"check": "network", "ok": True,
                   "detail": "預設無網路呼叫（設計保證，非連通測試）"})
    checks.append({"check": "secret_output", "ok": True,
                   "detail": "金鑰庫僅 allowlist metadata 輸出（設計保證）"})
    return checks


def cmd_doctor(args):
    checks = doctor_checks()
    lines = ["JunAiKey doctor（環境檢查，fail-closed）"]
    for c in checks:
        lines.append(f"  [{'OK' if c['ok'] else 'FAIL'}] {c['check']}：{c['detail']}")
    emit({"version": VERSION, "checks": checks,
          "ok": all(c["ok"] for c in checks)}, args.json, lines)
    return 0 if all(c["ok"] for c in checks) else 1


def cmd_version(args):
    emit({"name": "junaikey", "version": VERSION}, args.json,
         [f"junaikey {VERSION}（萬能元鑰 CLI）"])
    return 0


def build_parser():
    common = argparse.ArgumentParser(add_help=False)
    common.add_argument("--json", action="store_true", help="機器可讀 JSON 輸出")

    p = argparse.ArgumentParser(
        prog="junaikey",
        description="萬能元鑰 JunAiKey CLI：七鎖狀態、成長記帳、金鑰庫 metadata、"
                    "萬能筆記統計與環境檢查。預設唯讀、無網路、不輸出任何金鑰值。")
    p.add_argument("--version", action="version", version=f"junaikey {VERSION}",
                   help="顯示版本")
    sub = p.add_subparsers(dest="cmd", required=True)

    ps = sub.add_parser("status", parents=[common], help="七鎖健康總覽（唯讀）")
    ps.add_argument("--strict", action="store_true",
                    help="任一鎖非 ok 時 exit 1（預設 exit 0 僅呈現）")
    ps.set_defaults(fn=cmd_status)

    pl = sub.add_parser("learn", help="成長鎖：記帳與熟練度")
    lsub = pl.add_subparsers(dest="learn_cmd", required=True)
    pr = lsub.add_parser("record", parents=[common],
                         help="記帳一筆（唯一寫入指令，append-only）")
    pr.add_argument("--skill", required=True, help="技能名，如 junaikey")
    pr.add_argument("--combo", default="", help="連續技，如 junaikey->cli")
    pr.add_argument("--outcome", required=True, choices=OUTCOMES,
                    help="結果：success/partial/fail（partial 不計成功）")
    pr.add_argument("--note", required=True, help="一句話紀錄")
    pr.set_defaults(fn=cmd_learn_record)
    pt = lsub.add_parser("stats", parents=[common], help="熟練度統計（唯讀）")
    pt.set_defaults(fn=cmd_learn_stats)

    pv = sub.add_parser("vault", parents=[common],
                        help="金鑰庫 metadata 唯讀（筆數/到期，永不輸出金鑰值）")
    pv.set_defaults(fn=cmd_vault)

    pn = sub.add_parser("note", parents=[common], help="萬能筆記 vault 唯讀統計")
    pn.set_defaults(fn=cmd_note)

    pd = sub.add_parser("doctor", parents=[common],
                        help="環境/路徑檢查（fail-closed 明示）")
    pd.set_defaults(fn=cmd_doctor)

    pver = sub.add_parser("version", parents=[common], help="顯示版本")
    pver.set_defaults(fn=cmd_version)
    return p


def main(argv=None):
    args = build_parser().parse_args(argv)
    return args.fn(args)


if __name__ == "__main__":
    sys.exit(main())
