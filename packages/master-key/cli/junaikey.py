#!/usr/bin/env python3
"""JunAiKey CLI（萬能元鑰 OmniKey 命令列）v0.7.0。

七鎖對齊：status / gaps / skills / learn / vault / note / doctor / omnicli / version。
v0.2.0 缺口補齊：最佳實踐鎖自動偵測本機倉、金鑰庫 vault index 產生器
（allowlist、secret 欄位拒寫）、總司令台本機快照（附時間戳、過期標 stale）。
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
- JUNAIKEY_REPO_DIR       junaikey 倉本機路徑（未設定則自動偵測常見路徑，仍不連網）
- JUNAIKEY_DASHBOARD_SNAPSHOT 總司令台快照 JSON（預設 ~/.junaikey/dashboard-snapshot.json）
"""
import argparse
import json
import os
import sys
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta, timezone

VERSION = "0.7.0"
# 欄位命名與 OmniKey 空間同源（lock/state/detail、version/ci/connection）。
SECRET_FIELD_HINTS = ("secret", "password", "passwd", "token", "value",
                      "private", "credential", "api_key", "apikey")
REPO_CANDIDATES = ("~/workspace/junaikey", "~/junaikey",
                   "~/workspace/repos/junaikey", "~/repos/junaikey")
DASHBOARD_STALE_HOURS = 24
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


def dashboard_snapshot_path():
    return _env("JUNAIKEY_DASHBOARD_SNAPSHOT",
                os.path.join(state_dir(), "dashboard-snapshot.json"))


def detect_repo_dir():
    """最佳實踐鎖：env 優先，常見路徑 fallback；只認 workflow 檔案存在。"""
    env = os.environ.get("JUNAIKEY_REPO_DIR")
    candidates = [env] if env else [os.path.expanduser(c) for c in REPO_CANDIDATES]
    for cand in candidates:
        wf = os.path.join(cand, ".github", "workflows")
        if os.path.isfile(os.path.join(wf, "packages-test.yml")):
            workflows = sorted(f for f in os.listdir(wf) if f.endswith((".yml", ".yaml")))
            return {"repo_dir": cand, "workflows": workflows,
                    "source": "env" if env else "autodetect"}
    return None


def load_dashboard_snapshot():
    path = dashboard_snapshot_path()
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    if not isinstance(data, dict) or not all(
            k in data for k in ("version", "ci", "connection", "fetched_at")):
        raise ValueError("dashboard snapshot 格式錯誤：需 version/ci/connection/fetched_at")
    return data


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


def build_vault_index(sources):
    """由 OmniVault metadata 索引來源建本機索引：allowlist 欄位、
    任一筆含 secret 類欄位即整批拒寫（fail-closed，永不寫入金鑰值）。"""
    records = []
    for src in sources:
        with open(src, encoding="utf-8") as f:
            data = json.load(f)
        items = data.get("records", data) if isinstance(data, dict) else data
        if isinstance(items, dict):
            items = list(items.values())
        if not isinstance(items, list):
            raise ValueError(f"{src} 格式錯誤：預期 list 或 dict")
        for r in items:
            if not isinstance(r, dict):
                continue
            bad = [k for k in r if any(h in k.lower() for h in SECRET_FIELD_HINTS)]
            if bad:
                raise ValueError(f"拒寫：{src} 含 secret 類欄位 {bad}，索引未產生")
            records.append({k: r.get(k) for k in VAULT_FIELDS if k in r})
    return {"generated_at": datetime.now(TAIPEI).isoformat(timespec="minutes"),
            "source": "OmniVault metadata index（allowlist，secret 值永不寫入）",
            "records": records}


def cmd_vault_index(args):
    sources = args.source or [os.path.expanduser(p) for p in
                              ("~/.omni-vault/index.json", "~/.upnote-vault/index.json")
                              if os.path.exists(os.path.expanduser(p))]
    if not sources:
        print("錯誤（fail-closed）：找不到 OmniVault metadata 索引來源", file=sys.stderr)
        return 3
    try:
        index = build_vault_index(sources)
    except (ValueError, json.JSONDecodeError, OSError) as e:
        print(f"錯誤（fail-closed）：{e}", file=sys.stderr)
        return 3
    out = vault_index_path()
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    with open(out, "w", encoding="utf-8") as f:
        json.dump(index, f, ensure_ascii=False, indent=2)
    emit({"path": out, "total": len(index["records"]), "sources": sources}, args.json,
         [f"vault index 已產生：{out}（{len(index['records'])} 筆 metadata，"
          "本機檔不進倉庫、secret 值永不寫入）"])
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

    repo = detect_repo_dir()
    if repo:
        locks.append({"lock": "最佳實踐", "state": "ok",
                      "detail": f"本機倉 {repo['repo_dir']}（{repo['source']}）workflow "
                                f"{'/'.join(repo['workflows'])}；required checks test＋"
                                "packages-test（CI 真值需回讀 GitHub，不連網宣稱）"})
    else:
        locks.append({"lock": "最佳實踐", "state": "unknown",
                      "detail": "未偵測到本機倉（設 JUNAIKEY_REPO_DIR 或置於 ~/workspace/junaikey）；"
                                "預設不連網，不宣稱 CI 狀態"})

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

    try:
        snap = load_dashboard_snapshot()
    except (ValueError, json.JSONDecodeError):
        snap = "invalid"
    if snap is None:
        locks.append({"lock": "總司令台", "state": "unknown",
                      "detail": f"無本機快照：{dashboard_snapshot_path()}"
                                "（Dashboard JS 渲染，驗證後寫快照附時間戳）"})
    elif snap == "invalid":
        locks.append({"lock": "總司令台", "state": "warn",
                      "detail": "dashboard 快照格式錯誤（fail-closed）"})
    else:
        try:
            fetched = datetime.fromisoformat(str(snap["fetched_at"]))
            age_h = (datetime.now(TAIPEI) - fetched).total_seconds() / 3600
        except ValueError:
            age_h = None
        stale = age_h is None or age_h > DASHBOARD_STALE_HOURS
        locks.append({"lock": "總司令台", "state": "warn" if stale else "ok",
                      "detail": f"快照 {snap['fetched_at']}（{'stale' if stale else 'fresh'}，"
                                f"來源 {snap.get('source', '?')}）：version={snap['version']} "
                                f"ci={snap['ci']} connection={snap['connection']}"
                                "（快照非即時）"})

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


GAP_FIXES = {
    "最佳實踐": "將 junaikey 倉置於 ~/workspace/junaikey 或設 JUNAIKEY_REPO_DIR，"
                "確認 .github/workflows/packages-test.yml 存在後重跑 status",
    "金鑰庫": "執行 `junaikey vault index` 由 OmniVault metadata 自動建索引"
              "（allowlist、secret 拒寫），再重跑 status",
    "總司令台": "驗證 Dashboard 三欄後寫入 ~/.junaikey/dashboard-snapshot.json"
                "（version/ci/connection/fetched_at/source），24h 後標 stale 需重驗",
    "知識庫": "確認 JUNAIKEY_VAULT_DIR 指向萬能筆記 vault 後重跑 status",
    "萬能筆記": "確認 JUNAIKEY_VAULT_DIR 指向萬能筆記 vault 後重跑 status",
    "記憶庫": "確認 JUNAIKEY_MEMORY_FILE 指向 MEMORY.md 後重跑 status",
    "成長": "執行 `junaikey learn record` 記帳後重跑 status",
}


GATE_TIERS = {"金鑰庫": "P0", "最佳實踐": "P1", "總司令台": "P1",
              "知識庫": "P2", "記憶庫": "P2", "萬能筆記": "P2", "成長": "P3"}


def cmd_gaps(args):
    locks = lock_status()
    gaps = [{"lock": i["lock"], "state": i["state"], "detail": i["detail"],
             "gate_tier": GATE_TIERS.get(i["lock"], "P2"),
             "fix": GAP_FIXES.get(i["lock"], "重跑 status 複驗")}
            for i in locks if i["state"] != "ok"]
    gaps.sort(key=lambda g: g["gate_tier"])  # 最佳選項（最高門級）第一
    lines = [f"JunAiKey 缺口彙總：{len(gaps)} 項（七鎖 {7 - len(gaps)} ok）"]
    for g in gaps:
        lines.append(f"  [{g['gate_tier']}] [{g['state']:>7}] {g['lock']}：{g['detail']}")
        lines.append(f"           修復：{g['fix']}")
    if not gaps:
        lines.append("  無缺口：七鎖全 ok（判定皆有實查證據，非表面轉 ok）")
    emit({"version": VERSION, "gaps": gaps,
          "ok_count": 7 - len(gaps)}, args.json, lines)
    return 1 if gaps else 0



# ---------- skills（技能管理盤點，唯讀實盤點不補造） ----------

FACTION_LABELS = {
    "sovereign": "統御派",
    "architect": "架構派",
    "strategist": "策略派",
    "alchemist": "鍊金派",
    "auditor": "審計派",
}

PASSIVE_SKILLS = [
    {"slug": "evidence-sense", "name": "證據感知",
     "always_on": True, "auto_execute": False},
    {"slug": "secret-shield", "name": "秘密護盾",
     "always_on": True, "auto_execute": False},
    {"slug": "approval-brake", "name": "核准剎車",
     "always_on": True, "auto_execute": False},
    {"slug": "regression-guard", "name": "回歸守衛",
     "always_on": True, "auto_execute": False},
    {"slug": "honest-learning", "name": "誠實成長",
     "always_on": True, "auto_execute": False},
]


def skills_dir():
    return _env("JUNAIKEY_SKILLS_DIR",
                os.path.expanduser("~/workspace/custom-skills"))


def skill_inventory():
    root = skills_dir()
    if not os.path.isdir(root):
        return None
    rows = []
    for slug in sorted(os.listdir(root)):
        path = os.path.join(root, slug, "SKILL.md")
        if not os.path.isfile(path):
            continue
        with open(path, encoding="utf-8", errors="ignore") as f:
            head = f.read(4096)
        fm = head.split("---")[1] if head.startswith("---") and head.count("---") >= 2 else ""
        fields = {}
        for line in fm.splitlines():
            if ":" in line and not line.startswith((" ", "-")):
                k, _, v = line.partition(":")
                fields[k.strip()] = v.strip().strip('"')
        gaps = [k for k in ("name", "version", "description") if not fields.get(k)]
        score = 3 - len(gaps)
        score += os.path.isdir(os.path.join(root, slug, "references"))
        score += os.path.isdir(os.path.join(root, slug, "scripts"))
        rows.append({"slug": slug, "name": fields.get("name"),
                     "version": fields.get("version"),
                     "faction": fields.get("faction") or None,
                     "score": score, "gaps": gaps})
    return rows


def build_combo_links(records, rows):
    skill_ids = {}
    for skill in rows:
        name = skill.get("name")
        if name:
            skill_ids[name] = name
        if skill.get("slug"):
            skill_ids.setdefault(skill["slug"], name or skill["slug"])

    counts = {}
    for record in records:
        combo = record.get("combo")
        outcome = record.get("outcome")
        if not isinstance(combo, str) or combo.count("->") != 1:
            continue
        source, target = (part.strip() for part in combo.split("->"))
        if (source not in skill_ids or target not in skill_ids
                or outcome not in OUTCOMES):
            continue
        key = (skill_ids[source], skill_ids[target])
        entry = counts.setdefault(key, {
            "source": key[0], "target": key[1], "total": 0,
            "success": 0, "partial": 0, "fail": 0,
        })
        entry["total"] += 1
        entry[outcome] += 1

    links = []
    for key in sorted(counts):
        entry = counts[key]
        entry["success_rate"] = round(entry["success"] / entry["total"], 3)
        entry["status"] = "candidate" if entry["success"] >= 2 else "observed"
        links.append(entry)
    return links


def build_skill_tree(rows):
    tree = {
        "root": [],
        "passives": [dict(skill) for skill in PASSIVE_SKILLS],
        "combos": [],
        "factions": [{"slug": slug, "label": label, "skills": []}
                     for slug, label in FACTION_LABELS.items()],
        "unassigned": [],
        "invalid": [],
    }
    branches = {branch["slug"]: branch for branch in tree["factions"]}
    for skill in rows:
        faction = skill["faction"]
        if faction == "root":
            tree["root"].append(skill)
        elif faction is None:
            tree["unassigned"].append(skill)
        elif faction in branches:
            branches[faction]["skills"].append(skill)
        else:
            tree["invalid"].append(skill)
    return tree


def cmd_skills(args):
    rows = skill_inventory()
    if rows is None:
        print(f"技能目錄不存在：{skills_dir()}（fail-closed，不補造）",
              file=sys.stderr)
        return 3
    incomplete = [r for r in rows if r["gaps"]]
    lines = [f"JunAiKey 技能盤點：{len(rows)} 技能，參數齊全 "
             f"{len(rows) - len(incomplete)}/{len(rows)}（唯讀實盤點）"]
    tree = build_skill_tree(rows) if args.tree else None
    if tree:
        try:
            records = load_learn_records()
            learned = summarize_learn(records)["skills"]
        except ValueError as e:
            print(f"技能樹讀取熟練度失敗（fail-closed）：{e}", file=sys.stderr)
            return 3
        tree["combos"] = build_combo_links(records, rows)
        for skill in rows:
            record = learned.get(skill.get("name") or "")
            skill["proficiency"] = {
                "grade": record["grade"] if record else "未習",
                "total": record["total"] if record else 0,
                "success": record["success"] if record else 0,
                "partial": record["partial"] if record else 0,
                "fail": record["fail"] if record else 0,
                "success_rate": record["success_rate"] if record else 0,
            }
        groups = [("root", "共享根", tree["root"])]
        groups.extend((b["slug"], b["label"], b["skills"])
                      for b in tree["factions"])
        groups.extend((key, "待分類" if key == "unassigned" else "無效派系",
                       tree[key]) for key in ("unassigned", "invalid"))
        lines = [f"JunAiKey 技能樹：{len(rows)} 技能（未標記不推測）",
                 f"常駐被動技能 ({len(tree['passives'])})"]
        lines.extend(f"  {s['slug']} — {s['name']}" for s in tree["passives"])
        lines.append(f"連攜技記錄 ({len(tree['combos'])})")
        if tree["combos"]:
            lines.extend(
                f"  {link['source']} -> {link['target']} "
                f"({link['status']}，success={link['success']}/"
                f"{link['total']}，rate={link['success_rate']})"
                for link in tree["combos"]
            )
        else:
            lines.append("  （無已記錄連攜）")
        for slug, label, members in groups:
            lines.append(f"{label} [{slug}] ({len(members)})")
            lines.extend(
                f"  {r['slug']} {r['version'] or '?'}"
                f" — {r['proficiency']['grade']} "
                f"({r['proficiency']['total']} 筆)"
                + (f" faction={r['faction']}" if slug == "invalid" else "")
                for r in members
            )
            if not members:
                lines.append("  （無）")
        if incomplete:
            lines.append("參數缺口：")
            lines.extend(f"  {r['slug']} 缺 {','.join(r['gaps'])}"
                         for r in incomplete)
        if tree["invalid"]:
            lines.append(f"錯誤：{len(tree['invalid'])} 個技能使用不支援的 faction。")
    else:
        for r in rows:
            faction = f" faction={r['faction']}" if r["faction"] else ""
            lines.append(f"  {r['slug']} {r['version'] or '?'}{faction} "
                         f"score={r['score']}"
                         + (f" 缺口:{','.join(r['gaps'])}" if r["gaps"] else ""))

    data = {"version": VERSION, "skills": rows, "total": len(rows),
            "incomplete": len(incomplete)}
    invalid_factions = 0
    if tree:
        data["tree"] = tree
        invalid_factions = len(tree["invalid"])
    emit(data, args.json, lines)
    return 1 if incomplete or invalid_factions else 0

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
    repo = detect_repo_dir()
    checks.append({"check": "repo_dir", "ok": repo is not None,
                   "detail": f"{repo['repo_dir']}（{repo['source']}，workflow "
                             f"{'/'.join(repo['workflows'])}）" if repo
                             else "未偵測到本機倉：設 JUNAIKEY_REPO_DIR 或置於 ~/workspace/junaikey"})
    try:
        snap = load_dashboard_snapshot()
        checks.append({"check": "dashboard_snapshot", "ok": snap is not None,
                       "detail": f"{dashboard_snapshot_path()} "
                                 + (f"fetched_at={snap['fetched_at']}" if snap
                                    else "不存在（總司令台鎖將標 unknown）")})
    except (ValueError, json.JSONDecodeError) as e:
        checks.append({"check": "dashboard_snapshot", "ok": False,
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


# ---------- omnicli（萬能指令總入口，v0.3.0 收斂） ----------
# 來源：舊世代 cli/omnicli（OmniGateway 命令介面：gateway status/route list/
# auth check，dry-run 預設、5T Traceable 標記）盤點後收斂為本 CLI 子指令。
# 邊界：預設唯讀無網路；--live 未接 Gateway 前 fail-closed 明示，不假裝實查；
# auth 只回憑證變數是否存在（metadata），永不讀值輸出。規格見技能
# references/omnicli-spec.md。

AVATAR_FACETS = {
    "sovereign": "統御本尊", "architect": "架構總師",
    "strategist": "策略參謀", "alchemist": "鍊金編撰",
    "auditor": "5T 審計官",
}


def avatar_state_path():
    return os.path.join(state_dir(), "avatar.json")


def current_avatar():
    env = os.environ.get("JUNAIKEY_AVATAR", "")
    if env in AVATAR_FACETS:
        return env, "env JUNAIKEY_AVATAR"
    try:
        with open(avatar_state_path(), encoding="utf-8") as f:
            data = json.load(f)
        if data.get("avatar") in AVATAR_FACETS:
            return data["avatar"], avatar_state_path()
    except (OSError, ValueError):
        pass
    return "sovereign", "預設（未設定）"


OMNIKEY_APPROVAL_GATES = (
    "merge", "delete", "send", "deploy",
    "payment", "secret", "migration", "unlock",
)


def _omnikey_status_payload():
    rows = skill_inventory()
    if rows is None:
        sk = None
    else:
        sk = next((r for r in rows if r["slug"] == "omnikey" or r["name"] == "omnikey"), None)
    try:
        recs = load_learn_records()
        omnikey_runs = sum(1 for r in recs if r.get("skill") in ("omnikey", "omnikey-evolution-loop"))
    except ValueError:
        omnikey_runs = None
    installed = bool(sk is not None and not sk.get("gaps"))
    return {
        "sub_key": "omnikey",
        "parent": "junaikey",
        "scope": "sub-key-readonly",
        "space_status": "undecided",
        "free_tier_only": True,
        "gemini_enabled": False,
        "approval_gates": list(OMNIKEY_APPROVAL_GATES),
        "omnikey_skill": {
            "installed": installed,
            "version": sk["version"] if sk else None,
            "gaps": sk["gaps"] if sk else (["skills_dir_missing"] if rows is None else ["omnikey_missing"]),
        },
        "learn_records": omnikey_runs,
    }


def _omnicli_overview(args):
    locks = lock_status()
    ok = sum(1 for i in locks if i["state"] == "ok")
    gaps = [i for i in locks if i["state"] != "ok"]
    checks = doctor_checks()
    avatar, avatar_src = current_avatar()
    sub = _omnikey_status_payload()
    data = {"version": VERSION, "source_origin": "omnicli",
            "locks_ok": ok, "locks_total": len(locks),
            "avatar": avatar, "avatar_name": AVATAR_FACETS[avatar],
            "avatar_source": avatar_src,
            "sub_key": sub,
            "decisions_pending": [{"lock": g["lock"], "state": g["state"]}
                                  for g in gaps],
            "patrol": {"doctor_ok": sum(1 for c in checks if c["ok"]),
                       "doctor_total": len(checks)}}
    sk_label = (f"v{sub['omnikey_skill']['version']}"
                if sub["omnikey_skill"]["installed"] else "missing")
    lines = [f"[5T:Traceable] source_origin=omnicli command=overview",
             f"omnicli 萬能指令總入口 v{VERSION}（唯讀、無網路）",
             f"  七鎖：{ok}/{len(locks)} ok",
             f"  出戰化身：【{AVATAR_FACETS[avatar]}】（{avatar}，{avatar_src}）",
             f"  子鑰匙：omnikey {sk_label}（空間未定・免費護欄・Gemini 停用）",
             f"  等待決策：{len(gaps)} 項"
             + ("（" + "、".join(g["lock"] for g in gaps) + "）" if gaps else ""),
             f"  巡檢摘要：doctor {data['patrol']['doctor_ok']}/"
             f"{data['patrol']['doctor_total']} OK"]
    emit(data, args.json, lines)
    return 0


def _omnicli_omnikey(args):
    locks = lock_status()
    ok = sum(1 for i in locks if i["state"] == "ok")
    avatar, avatar_src = current_avatar()
    sub = _omnikey_status_payload()
    data = {"version": VERSION, "source_origin": "omnicli",
            "command": "omnikey",
            "locks_ok": ok, "locks_total": len(locks),
            "avatar": avatar, "avatar_name": AVATAR_FACETS[avatar],
            "avatar_source": avatar_src, **sub}
    sk = sub["omnikey_skill"]
    lines = [
        "[5T:Traceable] source_origin=omnicli command=omnikey",
        f"omnikey 萬能鑰匙（子鑰匙）× omnicli v{VERSION}（唯讀、無網路）",
        f"  母鑰繼承：{sub['parent']}（七鎖 {ok}/{len(locks)} ok）",
        f"  出戰化身：【{AVATAR_FACETS[avatar]}】（{avatar}，{avatar_src}）",
        f"  技能狀態：{'ok v' + str(sk['version']) if sk['installed'] else 'missing'}",
        f"  專屬空間：未定（{sub['space_status']}，不與 JunAiKey 空間混稱）",
        f"  執行護欄：僅免費服務={sub['free_tier_only']}・Gemini 啟用={sub['gemini_enabled']}",
        f"  核准門（不放寬）：{'/'.join(sub['approval_gates'])}",
        f"  記帳筆數：{sub['learn_records'] if sub['learn_records'] is not None else 'unknown'}",
    ]
    if sk["gaps"]:
        lines.append(f"  缺口：{','.join(sk['gaps'])}（fail-closed）")
    emit(data, args.json, lines)
    return 0 if sk["installed"] else 3


def _omnicli_avatar(args):
    if args.set:
        if args.set not in AVATAR_FACETS:
            print(f"未知化身：{args.set}（合法：{'/'.join(AVATAR_FACETS)}）",
                  file=sys.stderr)
            return 2
        os.makedirs(state_dir(), exist_ok=True)
        with open(avatar_state_path(), "w", encoding="utf-8") as f:
            json.dump({"avatar": args.set}, f, ensure_ascii=False)
            f.write("\n")
    avatar, src = current_avatar()
    data = {"source_origin": "omnicli", "avatar": avatar,
            "avatar_name": AVATAR_FACETS[avatar], "source": src,
            "facets": AVATAR_FACETS}
    lines = [f"[5T:Traceable] source_origin=omnicli command=avatar",
             f"  出戰化身：【{AVATAR_FACETS[avatar]}】（{avatar}，{src}）"]
    lines += [f"  {'*' if k == avatar else ' '} {k} {v}"
              for k, v in AVATAR_FACETS.items()]
    emit(data, args.json, lines)
    return 0


# 端點對齊（v0.3.2，證據：上游 MemoryCore README API surface）：
# 原生 Gateway 健康端點 GET /health（Public，免鑑權）；舊封裝
# /gateway/status、/routes 原生不存在，直連會 404。
# gateway：/health 優先，404 才 fallback 舊 /gateway/status。
# route：先試舊 /routes；404 且 /health 200 時明標原生無 routes
#   端點，回上游 API surface 清單（靜態證據，非實查路由）。
# auth：先以舊 /gateway/status Bearer 探測；404 時原生 /health 為
#   公開端點、無法驗證鑑權，auth_valid=null fail-closed exit 3，
#   不假裝有效。
OMNIGATEWAY_NATIVE_API = ["/health", "/capture", "/recall", "/search/*",
                          "/v2/conversation/*", "/v2/atomic/*",
                          "/v2/scenario/*", "/v2/core/*",
                          "/v3/conversation/*", "/v3/atomic/*",
                          "/v3/scenario/*", "/v3/core/*", "/v3/skill/*",
                          "/v3/meta/*", "/v3/knowledge/*"]


def _omnicli_live_get(base, path, token):
    import time
    import urllib.error
    import urllib.request
    req = urllib.request.Request(base + path,
                                 headers={"Authorization": f"Bearer {token}"}
                                 if token else {})
    started = time.monotonic()
    try:
        with urllib.request.urlopen(req, timeout=3) as resp:
            status, body = resp.status, resp.read(65536)
    except urllib.error.HTTPError as e:
        status = e.code
        try:
            body = e.read(65536) if e.fp else b""
        except Exception:
            body = b""  # 錯誤 body 為選用資料，斷線不掩蓋狀態碼
    latency_ms = round((time.monotonic() - started) * 1000)
    try:
        payload = json.loads(body) if body else None
    except ValueError:
        payload = None
    return status, payload, latency_ms


def _omnicli_live(args, name):
    # --live 實查（v0.3.1 接線、v0.3.2 端點對齊原生 /health）：
    # base JUNAIKEY_OMNIGATEWAY_URL|http://127.0.0.1:8420，Bearer 只用
    # 不輸出，3 秒 timeout，唯讀 GET；不可達 fail-closed exit 3。
    import urllib.error
    base = os.environ.get("JUNAIKEY_OMNIGATEWAY_URL",
                          "http://127.0.0.1:8420").rstrip("/")
    if not base.startswith(("http://", "https://")):
        print("omnicli --live：JUNAIKEY_OMNIGATEWAY_URL 須 http(s)://"
              "（fail-closed）", file=sys.stderr)
        return 3
    token = os.environ.get("JUNAIKEY_OMNIGATEWAY_TOKEN", "")
    plan = {"gateway status": ["/health", "/gateway/status"],
            "route list": ["/routes", "/health"],
            "auth check": ["/gateway/status", "/health"]}[name]
    try:
        status, payload, latency_ms = _omnicli_live_get(base, plan[0], token)
        path, fallback = plan[0], False
        if status == 404:
            status, payload, latency_ms = _omnicli_live_get(
                base, plan[1], token)
            path, fallback = plan[1], True
    except (urllib.error.URLError, OSError) as e:
        print(f"omnicli {name} --live：Gateway 不可達 {base}"
              f"（{type(e).__name__}，fail-closed，不假裝實查）",
              file=sys.stderr)
        return 3
    data = {"source_origin": "omnicli", "command": name, "mode": "live",
            "url": base, "path": path, "fallback": fallback,
            "http_status": status, "latency_ms": latency_ms,
            "token_present": bool(token), "payload": payload}
    exit_code = 0 if status == 200 else 3
    if name == "route list" and fallback and status == 200:
        data["note"] = ("原生 Gateway 無 /routes 端點；以下為上游 README "
                        "API surface（靜態證據，非實查路由）")
        data["native_api_surface"] = OMNIGATEWAY_NATIVE_API
        exit_code = 3  # 未取得實查路由，靜態清單不算成功
    if name == "auth check":
        if fallback:
            data["auth_valid"] = None
            data["note"] = ("原生 /health 為公開端點，無法驗證鑑權；"
                            "舊封裝端點不存在，fail-closed 不假裝有效")
            exit_code = 3
        else:
            data["auth_valid"] = status == 200
    emit(data, args.json,
         [f"[5T:Traceable] source_origin=omnicli command={name}",
          f"  live：{base}{path} HTTP {status}"
          f"（{latency_ms}ms，fallback={fallback}，"
          f"token 存在={bool(token)}，值不輸出）"]
         + ([f"  {data['note']}"] if "note" in data else [])
         + ([f"  native_api_surface（靜態證據，非實查路由）："
             + "、".join(data["native_api_surface"])]
            if "native_api_surface" in data else []))
    return exit_code


def _omnicli_legacy(args, name, detail):
    # 舊 gateway/route/auth 概念收斂：dry-run 預設；--live 實查接線 v0.3.1。
    if args.live:
        return _omnicli_live(args, name)
    data = {"source_origin": "omnicli", "command": name, "mode": "dry-run",
            "detail": detail}
    emit(data, args.json,
         [f"[5T:Traceable] source_origin=omnicli command={name}",
          f"  dry-run：{detail}（未實際查詢）"])
    return 0


def cmd_omnicli(args):
    sub = getattr(args, "omnicli_cmd", None)
    if sub == "omnikey":
        return _omnicli_omnikey(args)
    if sub == "avatar":
        return _omnicli_avatar(args)
    if sub == "gateway":
        return _omnicli_legacy(args, "gateway status",
                               "將查詢 OmniGateway 狀態（埠號/延遲/健康）")
    if sub == "route":
        return _omnicli_legacy(args, "route list", "將列出 Gateway 路由規則")
    if sub == "auth":
        present = bool(os.environ.get("JUNAIKEY_OMNIGATEWAY_TOKEN"))
        return _omnicli_legacy(
            args, "auth check",
            f"鑑權變數 JUNAIKEY_OMNIGATEWAY_TOKEN 存在={present}"
            "（只 metadata，不讀值）")
    return _omnicli_overview(args)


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

    pg = sub.add_parser("gaps", parents=[common],
                        help="缺口彙總與修復步驟（status→gaps→修復→status 一條龍）")
    pg.set_defaults(fn=cmd_gaps)

    pk = sub.add_parser("skills", parents=[common],
                        help="技能管理盤點與派系樹：註冊/版本/參數/faction（唯讀）")
    pk.add_argument("--tree", action="store_true",
                    help="依 SKILL.md faction 欄位顯示派系樹與技能級熟練度")
    pk.set_defaults(fn=cmd_skills)

    pv = sub.add_parser("vault", parents=[common],
                        help="金鑰庫 metadata 唯讀（筆數/到期，永不輸出金鑰值）")
    pv.set_defaults(fn=cmd_vault)
    vsub = pv.add_subparsers(dest="vault_cmd")
    pvi = vsub.add_parser("index", parents=[common],
                          help="由 OmniVault metadata 建本機索引（allowlist、secret 拒寫）")
    pvi.add_argument("--source", action="append", default=[],
                     help="metadata 索引來源（可重複；預設自動偵測 ~/.omni-vault 與 ~/.upnote-vault）")
    pvi.set_defaults(fn=cmd_vault_index)

    pn = sub.add_parser("note", parents=[common], help="萬能筆記 vault 唯讀統計")
    pn.set_defaults(fn=cmd_note)

    pd = sub.add_parser("doctor", parents=[common],
                        help="環境/路徑檢查（fail-closed 明示）")
    pd.set_defaults(fn=cmd_doctor)


    po = sub.add_parser("omnicli", parents=[common],
                        help="萬能指令總入口：七鎖/化身/等待決策/巡檢總覽（唯讀）")
    po.set_defaults(fn=cmd_omnicli, omnicli_cmd=None)
    osub = po.add_subparsers(dest="omnicli_cmd")
    pok = osub.add_parser("omnikey", parents=[common],
                          help="OmniKey 子鑰匙狀態/護欄/母鑰七鎖承接（唯讀）")
    pok.set_defaults(fn=cmd_omnicli)
    pa = osub.add_parser("avatar", parents=[common],
                         help="OAAK 五化身檢視/切換（--set 持久化）")
    pa.add_argument("--set", default="", help="切換化身："
                    "sovereign/architect/strategist/alchemist/auditor")
    pa.set_defaults(fn=cmd_omnicli)
    for name, help_text in (("gateway", "OmniGateway 狀態（dry-run 預設）"),
                            ("route", "Gateway 路由規則（dry-run 預設）"),
                            ("auth", "鑑權 metadata 檢查（dry-run 預設）")):
        px = osub.add_parser(name, parents=[common], help=help_text)
        px.add_argument("--dry-run", action="store_true", help="預演模式（預設）")
        px.add_argument("--live", action="store_true",
                        help="實查模式（未接線 fail-closed）")
        px.set_defaults(fn=cmd_omnicli)

    pver = sub.add_parser("version", parents=[common], help="顯示版本")
    pver.set_defaults(fn=cmd_version)
    return p


def main(argv=None):
    if argv is None:
        argv = sys.argv[1:]
        # 全域 bin 別名：以 omnicli / omnikey 名稱呼叫時自動分派對應子指令
        prog = os.path.basename(sys.argv[0])
        if prog.startswith("omnicli") and (not argv or argv[0] != "omnicli"):
            argv = ["omnicli"] + argv
        elif prog.startswith("omnikey") and (not argv or argv[0] != "omnicli"):
            argv = ["omnicli", "omnikey"] + argv
    args = build_parser().parse_args(argv)
    return args.fn(args)


if __name__ == "__main__":
    sys.exit(main())
