#!/usr/bin/env python3
"""JunAiKey 成長鎖記帳：record / stats / fuse（草稿骨架）。

狀態檔：$JUNAIKEY_STATE_DIR/learn.jsonl，預設 ~/.junaikey/learn.jsonl。
append-only，不覆寫歷史。熟練度分級照 SKILL.md v1.2.0。
"""
import argparse
import json
import os
import sys
from collections import Counter, defaultdict
from datetime import datetime, timezone, timedelta

TAIPEI = timezone(timedelta(hours=8))
OUTCOMES = ("success", "partial", "fail")


def state_path() -> str:
    base = os.environ.get("JUNAIKEY_STATE_DIR") or os.path.expanduser("~/.junaikey")
    return os.path.join(base, "learn.jsonl")


def load_records() -> list:
    path = state_path()
    if not os.path.exists(path):
        return []
    records = []
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                records.append(json.loads(line))
    return records


def grade(total: int, success: int) -> str:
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


def cmd_record(args) -> int:
    path = state_path()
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
    print(f"recorded: {rec['skill']} {rec['outcome']} -> {path}")
    return 0


def summarize(records: list) -> dict:
    by_skill = defaultdict(Counter)
    combos = Counter()
    for r in records:
        by_skill[r.get("skill", "?")][r.get("outcome", "?")] += 1
        combos[r.get("combo", r.get("skill", "?"))] += 1
    skills = {}
    for skill, counts in sorted(by_skill.items()):
        total = sum(counts[o] for o in OUTCOMES)
        success = counts["success"]  # partial 不計成功
        skills[skill] = {
            "total": total,
            "success": success,
            "partial": counts["partial"],
            "fail": counts["fail"],
            "success_rate": round(success / total, 3) if total else 0,
            "grade": grade(total, success),
        }
    return {"skills": skills, "combos": dict(combos.most_common())}


def cmd_stats(args) -> int:
    summary = summarize(load_records())
    if args.json:
        print(json.dumps(summary, ensure_ascii=False, indent=2))
        return 0
    if not summary["skills"]:
        print("尚無記帳（未習）。")
        return 0
    for skill, s in summary["skills"].items():
        print(
            f"{skill}: {s['grade']} total={s['total']} success={s['success']} "
            f"partial={s['partial']} fail={s['fail']} rate={s['success_rate']}"
        )
    for combo, n in summary["combos"].items():
        print(f"  combo {combo} x{n}")
    return 0


def cmd_fuse(args) -> int:
    # 草稿骨架：只印 stdout，不落檔、不上架。補細節並跑過真任務才升版。
    skills = [s.strip() for s in args.skills.split(",") if s.strip()]
    print(f"# {args.name}（草稿 0.1.0，未啟用）")
    print(f"融合來源：{' -> '.join(skills)}")
    print("步驟骨架：開鑰召回 → 逐鎖查核 → 執行 → 回讀驗證 → learn.py 記帳")
    print("注意：此為自動骨架，先讀再補細節，跑過一次真任務才 promote。")
    return 0


def cmd_auto(args) -> int:
    print("auto 未啟用（明標）：請用 fuse 手動出草稿。", file=sys.stderr)
    return 2


def main() -> int:
    p = argparse.ArgumentParser(description="JunAiKey 成長鎖記帳")
    sub = p.add_subparsers(dest="cmd", required=True)

    pr = sub.add_parser("record")
    pr.add_argument("--skill", required=True)
    pr.add_argument("--combo", default="")
    pr.add_argument("--outcome", required=True, choices=OUTCOMES)
    pr.add_argument("--note", required=True)
    pr.set_defaults(fn=cmd_record)

    ps = sub.add_parser("stats")
    ps.add_argument("--json", action="store_true")
    ps.set_defaults(fn=cmd_stats)

    pf = sub.add_parser("fuse")
    pf.add_argument("--skills", required=True)
    pf.add_argument("--name", required=True)
    pf.set_defaults(fn=cmd_fuse)

    pa = sub.add_parser("auto")
    pa.set_defaults(fn=cmd_auto)

    args = p.parse_args()
    return args.fn(args)


if __name__ == "__main__":
    sys.exit(main())
