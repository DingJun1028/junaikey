#!/usr/bin/env python3
"""junaikey CLI 測試：指令解析、status/doctor、learn 相容、secret 不輸出（負向）。

全程暫存目錄，不碰真實狀態檔。執行：python3 cli/test_junaikey_cli.py
"""
import io
import json
import os
import sys
import tempfile
from contextlib import redirect_stderr, redirect_stdout

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import junaikey  # noqa: E402

FAILURES = []


def check(name, cond):
    print(("PASS " if cond else "FAIL ") + name)
    if not cond:
        FAILURES.append(name)


def run(argv):
    out, err = io.StringIO(), io.StringIO()
    with redirect_stdout(out), redirect_stderr(err):
        try:
            code = junaikey.main(argv)
        except SystemExit as e:  # argparse --help/--version/用法錯誤
            code = e.code
    return code, out.getvalue(), err.getvalue()


def main():
    with tempfile.TemporaryDirectory() as tmp:
        vault = os.path.join(tmp, "vault")
        os.makedirs(os.path.join(vault, "00-收件匣"))
        os.makedirs(os.path.join(vault, "10-JunAiKey"))
        for rel in ("00-收件匣/a.md", "10-JunAiKey/b.md", "10-JunAiKey/c.md",
                    "root.md", "ignore.txt"):
            with open(os.path.join(vault, rel), "w", encoding="utf-8") as f:
                f.write("# t\n")
        memory = os.path.join(tmp, "MEMORY.md")
        with open(memory, "w", encoding="utf-8") as f:
            f.write("# memory\n")
        index = os.path.join(tmp, "vault-index.json")
        secret_marker = "TESTSECRET-DO-NOT-PRINT-12345"
        with open(index, "w", encoding="utf-8") as f:
            json.dump({"records": [
                {"name": "alpha", "category": "API", "updated_at": "2026-12-01",
                 "rotate_after": "2099-01-01", "secret": secret_marker,
                 "password": secret_marker, "value": secret_marker},
                {"name": "beta", "category": "程式", "rotate_after": "2000-01-01"},
            ]}, f)
        os.environ.update({
            "JUNAIKEY_STATE_DIR": os.path.join(tmp, "state"),
            "JUNAIKEY_VAULT_DIR": vault,
            "JUNAIKEY_VAULT_INDEX": index,
            "JUNAIKEY_MEMORY_FILE": memory,
        })
        os.environ.pop("JUNAIKEY_REPO_DIR", None)

        # version / help（繁中）
        code, out, _ = run(["version"])
        check("version exit 0 且含版本號", code == 0 and junaikey.VERSION in out)
        code, out, _ = run(["--help"])
        check("help 繁中且列七鎖指令", code == 0 and "七鎖" in out and "doctor" in out)
        code, _, _ = run(["nosuchcmd"])
        check("未知指令 exit 2", code == 2)

        # learn record/stats 相容格式
        code, _, _ = run(["learn", "record", "--skill", "junaikey",
                          "--combo", "junaikey->cli", "--outcome", "success",
                          "--note", "測試一"])
        check("learn record exit 0", code == 0)
        for outcome in ("success", "partial"):
            run(["learn", "record", "--skill", "junaikey",
                 "--outcome", outcome, "--note", "測試"])
        with open(junaikey.learn_path(), encoding="utf-8") as f:
            rows = [json.loads(line) for line in f if line.strip()]
        check("learn.jsonl 3 筆且欄位與 learn.py 相容",
              len(rows) == 3 and set(rows[0]) == {"ts", "skill", "combo", "outcome", "note"})
        code, out, _ = run(["learn", "stats", "--json"])
        stats = json.loads(out)
        jk = stats["skills"]["junaikey"]
        check("learn stats 分級/partial 不計成功",
              code == 0 and jk["total"] == 3 and jk["success"] == 2
              and jk["grade"] == "熟練" and abs(jk["success_rate"] - 0.667) < 0.001)

        # vault metadata + secret 負向測試
        code, out, err = run(["vault"])
        check("vault exit 0 且顯示筆數/逾期",
              code == 0 and "共 2 筆" in out and "逾期 1" in out)
        check("vault 文字輸出不含 secret（負向）", secret_marker not in out + err)
        code, out, err = run(["vault", "--json"])
        data = json.loads(out)
        check("vault JSON allowlist 且不含 secret（負向）",
              code == 0 and secret_marker not in out
              and all(set(r) <= set(junaikey.VAULT_FIELDS) for r in data["records"]))

        # note 統計
        code, out, _ = run(["note", "--json"])
        data = json.loads(out)
        check("note md 計數正確",
              code == 0 and data["markdown_total"] == 4
              and data["by_top_dir"]["10-JunAiKey"] == 2)

        # status 七鎖 + strict
        code, out, err = run(["status", "--json"])
        data = json.loads(out)
        locks = {i["lock"]: i["state"] for i in data["locks"]}
        check("status 七鎖齊全",
              code == 0 and len(locks) == 7 and "總司令台" in locks)
        check("status 誠實 unknown（最佳實踐/總司令台不冒充）",
              locks["最佳實踐"] == "unknown" and locks["總司令台"] == "unknown")
        check("status 不含 secret（負向）", secret_marker not in out + err)
        code, _, _ = run(["status", "--strict"])
        check("status --strict 有 unknown 時 exit 1", code == 1)

        # doctor
        code, out, _ = run(["doctor", "--json"])
        data = json.loads(out)
        check("doctor 檢查齊全且全 ok exit 0",
              code == 0 and data["ok"] is True and len(data["checks"]) >= 7)

        # fail-closed：索引缺失 exit 3、格式錯誤 exit 3
        os.environ["JUNAIKEY_VAULT_INDEX"] = os.path.join(tmp, "missing.json")
        code, _, err = run(["vault"])
        check("vault 索引缺失 exit 3 明示", code == 3 and "不存在" in err)
        bad = os.path.join(tmp, "bad.json")
        with open(bad, "w", encoding="utf-8") as f:
            f.write("{not json")
        os.environ["JUNAIKEY_VAULT_INDEX"] = bad
        code, _, _ = run(["vault"])
        check("vault 索引格式錯誤 exit 3", code == 3)
        code, _, _ = run(["doctor"])
        check("doctor 格式錯誤 exit 1", code == 1)

    print(f"\n{'ALL PASS' if not FAILURES else 'FAILURES: ' + ', '.join(FAILURES)}")
    return 1 if FAILURES else 0


if __name__ == "__main__":
    sys.exit(main())
