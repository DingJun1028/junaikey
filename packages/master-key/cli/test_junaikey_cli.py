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
        os.environ["JUNAIKEY_REPO_DIR"] = os.path.join(tmp, "no-repo")
        os.environ["JUNAIKEY_DASHBOARD_SNAPSHOT"] = os.path.join(tmp, "no-snap.json")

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
        check("doctor 檢查齊全、缺口明示 exit 1（fail-closed 不卡死）",
              code == 1 and data["ok"] is False and len(data["checks"]) >= 9)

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

        # v0.2.0：gaps 彙總與修復步驟
        code, out, _ = run(["gaps", "--json"])
        g = json.loads(out)
        check("gaps 列缺口含修復步驟 exit 1",
              code == 1 and g["ok_count"] < 7 and all(x["fix"] for x in g["gaps"]))

        # v0.2.0：vault index 產生器 allowlist＋secret 拒寫（負向）
        src = os.path.join(tmp, "src-index.json")
        with open(src, "w", encoding="utf-8") as f:
            json.dump({"rec1": {"name": "rec1", "service": "svc",
                                "rotate_after": "2099-01-01", "used_by": "x"}}, f)
        built = os.path.join(tmp, "built-index.json")
        os.environ["JUNAIKEY_VAULT_INDEX"] = built
        code, out, _ = run(["vault", "index", "--source", src])
        data = json.load(open(built, encoding="utf-8"))
        check("vault index 產生 allowlist 索引",
              code == 0 and data["records"][0]["name"] == "rec1"
              and "used_by" not in data["records"][0])
        evil = os.path.join(tmp, "evil.json")
        with open(evil, "w", encoding="utf-8") as f:
            json.dump([{"name": "e", "secret": secret_marker}], f)
        code, out, err = run(["vault", "index", "--source", evil])
        check("vault index 含 secret 欄位拒寫 exit 3 且不輸出值",
              code == 3 and secret_marker not in out + err)

        # v0.2.0：repo 自動偵測＋dashboard 快照 fresh/stale
        repo = os.path.join(tmp, "repo")
        os.makedirs(os.path.join(repo, ".github", "workflows"))
        for wf in ("packages-test.yml", "personal-vault-test.yml"):
            open(os.path.join(repo, ".github", "workflows", wf), "w").close()
        os.environ["JUNAIKEY_REPO_DIR"] = repo
        snap = os.path.join(tmp, "snap.json")
        with open(snap, "w", encoding="utf-8") as f:
            json.dump({"version": "vX", "ci": "success", "connection": "online",
                       "fetched_at": "2026-12-22T14:25+08:00", "source": "test"}, f)
        os.environ["JUNAIKEY_DASHBOARD_SNAPSHOT"] = snap
        # 快照時間可能已 stale：只驗 state 非 unknown 且含三欄
        code, out, _ = run(["status", "--json"])
        locks = {i["lock"]: i for i in json.loads(out)["locks"]}
        check("最佳實踐偵測 workflow 轉 ok 列 required checks",
              locks["最佳實踐"]["state"] == "ok" and "packages-test" in locks["最佳實踐"]["detail"])
        check("總司令台快照含三欄與時間戳",
              locks["總司令台"]["state"] in ("ok", "warn")
              and "version=vX" in locks["總司令台"]["detail"])
        with open(snap, "w", encoding="utf-8") as f:
            json.dump({"version": "vX", "ci": "success", "connection": "online",
                       "fetched_at": "2020-01-01T00:00+08:00", "source": "test"}, f)
        code, out, _ = run(["status", "--json"])
        locks = {i["lock"]: i for i in json.loads(out)["locks"]}
        check("總司令台過期快照標 stale warn",
              locks["總司令台"]["state"] == "warn" and "stale" in locks["總司令台"]["detail"])

        # v0.3.0：omnicli 總入口（總覽/avatar 切換/dry-run/live fail-closed）
        os.environ.pop("JUNAIKEY_AVATAR", None)
        code, out, _ = run(["omnicli", "--json"])
        data = json.loads(out)
        check("omnicli 總覽含七鎖/化身/決策/巡檢",
              code == 0 and data["locks_total"] == 7
              and data["avatar"] == "sovereign"
              and "decisions_pending" in data and "patrol" in data)
        code, out, _ = run(["omnicli", "avatar", "--set", "architect", "--json"])
        check("omnicli avatar 切換持久化",
              code == 0 and json.loads(out)["avatar"] == "architect")
        code, out, _ = run(["omnicli", "--json"])
        check("omnicli 總覽讀回切換後化身",
              json.loads(out)["avatar"] == "architect")
        code, out, err = run(["omnicli", "avatar", "--set", "bogus"])
        check("omnicli avatar 白名單外 exit 2", code == 2)
        for sub in ("gateway", "route", "auth"):
            code, out, _ = run(["omnicli", sub])
            check(f"omnicli {sub} dry-run 預設含 5T 標記",
                  code == 0 and "dry-run" in out and "source_origin=omnicli" in out)
            os.environ["JUNAIKEY_OMNIGATEWAY_URL"] = "http://127.0.0.1:9"
            code, out, err = run(["omnicli", sub, "--live"])
            check(f"omnicli {sub} --live 不可達 fail-closed exit 3",
                  code == 3 and "fail-closed" in err)
            del os.environ["JUNAIKEY_OMNIGATEWAY_URL"]
        os.environ["JUNAIKEY_OMNIGATEWAY_TOKEN"] = secret_marker
        code, out, err = run(["omnicli", "auth"])
        check("omnicli auth 只 metadata 不輸出值",
              code == 0 and "存在=True" in out and secret_marker not in out + err)
        del os.environ["JUNAIKEY_OMNIGATEWAY_TOKEN"]

        # --live 接線：本機 mock Gateway 實查（v0.3.1）
        import threading
        from http.server import BaseHTTPRequestHandler, HTTPServer
        class _H(BaseHTTPRequestHandler):
            def do_GET(self):
                ok = self.headers.get("Authorization") == "Bearer " + secret_marker
                body = json.dumps({"health": "ok", "path": self.path}).encode()
                self.send_response(200 if ok else 401)
                self.send_header("Content-Type", "application/json")
                self.end_headers(); self.wfile.write(body)
            def log_message(self, *a):
                pass
        _srv = HTTPServer(("127.0.0.1", 0), _H)
        threading.Thread(target=_srv.serve_forever, daemon=True).start()
        os.environ["JUNAIKEY_OMNIGATEWAY_URL"] = f"http://127.0.0.1:{_srv.server_port}"
        os.environ["JUNAIKEY_OMNIGATEWAY_TOKEN"] = secret_marker
        for sub, path in (("gateway", "/health"), ("route", "/routes")):
            code, out, err = run(["omnicli", sub, "--live", "--json"])
            d = json.loads(out)
            check(f"omnicli {sub} --live 實查 200（原生優先）",
                  code == 0 and d["http_status"] == 200
                  and d["payload"]["path"] == path and secret_marker not in out + err)
        code, out, err = run(["omnicli", "auth", "--live", "--json"])
        check("omnicli auth --live 有效",
              code == 0 and json.loads(out)["auth_valid"] is True)
        del os.environ["JUNAIKEY_OMNIGATEWAY_TOKEN"]
        code, out, err = run(["omnicli", "auth", "--live", "--json"])
        check("omnicli auth --live 無 token 401 exit 3",
              code == 3 and json.loads(out)["auth_valid"] is False)
        del os.environ["JUNAIKEY_OMNIGATEWAY_URL"]
        _srv.shutdown()

        # v0.3.2 端點對齊：原生 mock（僅 /health 公開 200，其餘 404）
        class _NativeH(BaseHTTPRequestHandler):
            def do_GET(self):
                body = json.dumps({"health": "ok", "path": self.path}).encode()
                self.send_response(200 if self.path == "/health" else 404)
                self.send_header("Content-Type", "application/json")
                self.end_headers(); self.wfile.write(body)
            def log_message(self, *a):
                pass
        _nsrv = HTTPServer(("127.0.0.1", 0), _NativeH)
        threading.Thread(target=_nsrv.serve_forever, daemon=True).start()
        os.environ["JUNAIKEY_OMNIGATEWAY_URL"] = f"http://127.0.0.1:{_nsrv.server_port}"
        os.environ["JUNAIKEY_OMNIGATEWAY_TOKEN"] = secret_marker
        code, out, err = run(["omnicli", "gateway", "--live", "--json"])
        d = json.loads(out)
        check("omnicli gateway --live 原生 /health 優先",
              code == 0 and d["path"] == "/health" and d["fallback"] is False)
        code, out, err = run(["omnicli", "route", "--live", "--json"])
        d = json.loads(out)
        check("omnicli route --live 原生無 /routes 明標 API surface",
              code == 3 and d["fallback"] is True
              and "/health" in d["native_api_surface"] and "note" in d)
        code, out, err = run(["omnicli", "route", "--live"])
        check("omnicli route --live 文字輸出含靜態 API 清單",
              code == 3 and "/health" in out and "非實查路由" in out)
        code, out, err = run(["omnicli", "auth", "--live", "--json"])
        d = json.loads(out)
        check("omnicli auth --live 公開端點不可驗證 fail-closed",
              code == 3 and d["auth_valid"] is None
              and secret_marker not in out + err)
        del os.environ["JUNAIKEY_OMNIGATEWAY_TOKEN"]
        del os.environ["JUNAIKEY_OMNIGATEWAY_URL"]
        _nsrv.shutdown()

        # v0.3.2 端點對齊：舊封裝 mock（/health 404、舊端點 200）fallback
        class _LegacyH(BaseHTTPRequestHandler):
            def do_GET(self):
                ok = self.path in ("/gateway/status", "/routes")
                body = json.dumps({"path": self.path}).encode()
                self.send_response(200 if ok else 404)
                self.send_header("Content-Type", "application/json")
                self.end_headers(); self.wfile.write(body)
            def log_message(self, *a):
                pass
        _lsrv = HTTPServer(("127.0.0.1", 0), _LegacyH)
        threading.Thread(target=_lsrv.serve_forever, daemon=True).start()
        os.environ["JUNAIKEY_OMNIGATEWAY_URL"] = f"http://127.0.0.1:{_lsrv.server_port}"
        code, out, err = run(["omnicli", "gateway", "--live", "--json"])
        d = json.loads(out)
        check("omnicli gateway --live 舊封裝 fallback",
              code == 0 and d["path"] == "/gateway/status"
              and d["fallback"] is True)
        del os.environ["JUNAIKEY_OMNIGATEWAY_URL"]
        _lsrv.shutdown()

        # 全域 bin 別名：argv0=omnicli 自動進 omnicli 子指令
        _argv0 = sys.argv
        try:
            sys.argv = ["omnicli", "--json"]
            _out = io.StringIO()
            with redirect_stdout(_out):
                _code = junaikey.main()
            check("omnicli bin 別名分派總覽",
                  _code == 0 and json.loads(_out.getvalue())["source_origin"] == "omnicli")
            sys.argv = ["omnicli", "avatar", "--json"]
            _out = io.StringIO()
            with redirect_stdout(_out):
                _code = junaikey.main()
            check("omnicli bin 別名 avatar",
                  _code == 0 and "avatar" in json.loads(_out.getvalue()))
        finally:
            sys.argv = _argv0


        # skills 盤點：暫存技能目錄實盤點＋缺口判定
        _sk = os.path.join(tmp, "skills"); os.makedirs(os.path.join(_sk, "demo"))
        with open(os.path.join(_sk, "demo", "SKILL.md"), "w") as _f:
            _f.write("---\nname: demo\nversion: 0.1.0\ndescription: d\nfaction: strategist\n---\n")
        os.environ["JUNAIKEY_SKILLS_DIR"] = _sk
        code, _out, _err = run(["skills", "--json"]); d = json.loads(_out)
        check("skills 盤點齊全", code == 0 and d["total"] == 1 and d["incomplete"] == 0)
        check("skills 盤點讀取 faction metadata",
              d["skills"][0]["faction"] == "strategist")
        run(["learn", "record", "--skill", "demo", "--outcome", "success",
             "--note", "技能樹進度測試"])

        os.makedirs(os.path.join(_sk, "root"))
        with open(os.path.join(_sk, "root", "SKILL.md"), "w") as _f:
            _f.write("---\nname: root\nversion: 1.0\ndescription: root\nfaction: root\n---\n")
        os.makedirs(os.path.join(_sk, "unassigned"))
        with open(os.path.join(_sk, "unassigned", "SKILL.md"), "w") as _f:
            _f.write("---\nname: unassigned\nversion: 1.0\ndescription: none\n---\n")
        for _ in range(2):
            run(["learn", "record", "--skill", "demo", "--combo", "demo->root",
                 "--outcome", "success", "--note", "已驗證連攜"])
        run(["learn", "record", "--skill", "unassigned",
             "--combo", "unassigned->demo", "--outcome", "partial",
             "--note", "連攜觀察"])
        run(["learn", "record", "--skill", "demo", "--combo", "demo->missing",
             "--outcome", "success", "--note", "未知節點不列入"])
        code, _out, _err = run(["skills", "--tree", "--json"]); d = json.loads(_out)
        _factions = {b["slug"]: b["skills"] for b in d["tree"]["factions"]}
        _combos = {(c["source"], c["target"]): c for c in d["tree"]["combos"]}
        check("skills tree groups root, faction, and unassigned",
              code == 0 and len(d["tree"]["root"]) == 1
              and len(_factions["strategist"]) == 1
              and len(d["tree"]["unassigned"]) == 1
              and d["tree"]["invalid"] == []
              and _factions["strategist"][0]["proficiency"]["grade"] == "熟練"
              and _factions["strategist"][0]["proficiency"]["total"] == 4
              and d["tree"]["root"][0]["proficiency"]["grade"] == "未習")
        check("skills tree includes always-on non-executing passives",
              {s["slug"] for s in d["tree"]["passives"]} == {
                  "evidence-sense", "secret-shield", "approval-brake",
                  "regression-guard", "honest-learning"}
              and all(s["always_on"] and not s["auto_execute"]
                      for s in d["tree"]["passives"]))
        check("skills tree derives bounded combo candidates from learn records",
              set(_combos) == {("demo", "root"), ("unassigned", "demo")}
              and _combos[("demo", "root")]["status"] == "candidate"
              and _combos[("demo", "root")]["success"] == 2
              and _combos[("unassigned", "demo")]["status"] == "observed")

        os.makedirs(os.path.join(_sk, "invalid"))
        with open(os.path.join(_sk, "invalid", "SKILL.md"), "w") as _f:
            _f.write("---\nname: invalid\nversion: 1.0\ndescription: bad\nfaction: dragon\n---\n")
        code, _out, _err = run(["skills", "--tree", "--json"]); d = json.loads(_out)
        check("skills tree rejects unknown faction",
              code == 1 and [r["slug"] for r in d["tree"]["invalid"]] == ["invalid"]
              and d["tree"]["invalid"][0]["faction"] == "dragon")
        code, _out, _err = run(["skills", "--tree"])
        check("skills tree text explains invalid faction",
              code == 1 and "無效派系" in _out and "faction=dragon" in _out)
        os.remove(os.path.join(_sk, "invalid", "SKILL.md"))
        os.rmdir(os.path.join(_sk, "invalid"))

        _state_dir = os.environ["JUNAIKEY_STATE_DIR"]
        _bad_state = os.path.join(tmp, "bad-state")
        os.makedirs(_bad_state)
        with open(os.path.join(_bad_state, "learn.jsonl"), "w") as _f:
            _f.write("{invalid json}\n")
        os.environ["JUNAIKEY_STATE_DIR"] = _bad_state
        code, _out, _err = run(["skills", "--tree"])
        check("skills tree malformed learn log fail-closed",
              code == 3 and "fail-closed" in _err)
        os.environ["JUNAIKEY_STATE_DIR"] = _state_dir

        # omnicli omnikey（v0.3.4）：缺技能 fail-closed exit 3；齊全 exit 0 且護欄齊備
        code, _out, _err = run(["omnicli", "omnikey", "--json"]); d = json.loads(_out)
        check("omnicli omnikey 缺技能 fail-closed",
              code == 3 and d["omnikey_skill"]["installed"] is False
              and d["space_status"] == "undecided")
        os.makedirs(os.path.join(_sk, "omnikey"))
        with open(os.path.join(_sk, "omnikey", "SKILL.md"), "w") as _f:
            _f.write("---\nname: omnikey\nversion: 0.1.0\ndescription: sub-key\n---\n")
        code, _out, _err = run(["omnicli", "omnikey", "--json"]); d = json.loads(_out)
        check("omnicli omnikey 承接七鎖與護欄",
              code == 0 and d["source_origin"] == "omnicli"
              and d["sub_key"] == "omnikey" and d["parent"] == "junaikey"
              and d["space_status"] == "undecided"
              and d["free_tier_only"] is True and d["gemini_enabled"] is False
              and d["omnikey_skill"]["installed"] is True)
        code, _out, _err = run(["omnicli", "--json"]); d = json.loads(_out)
        check("omnicli 總覽含 omnikey 子鑰匙摘要",
              code == 0 and d["sub_key"]["omnikey_skill"]["installed"] is True)
        _argv0 = sys.argv
        try:
            sys.argv = ["omnikey", "--json"]
            _out = io.StringIO()
            with redirect_stdout(_out):
                _code = junaikey.main()
            _od = json.loads(_out.getvalue())
            check("omnikey bin 別名分派 omnicli omnikey",
                  _code == 0 and _od["command"] == "omnikey"
                  and _od["sub_key"] == "omnikey")
        finally:
            sys.argv = _argv0

        os.environ["JUNAIKEY_SKILLS_DIR"] = os.path.join(tmp, "nope")
        check("skills 目錄缺失 fail-closed", run(["skills"])[0] == 3)
        del os.environ["JUNAIKEY_SKILLS_DIR"]

    print(f"\n{'ALL PASS' if not FAILURES else 'FAILURES: ' + ', '.join(FAILURES)}")
    return 1 if FAILURES else 0


if __name__ == "__main__":
    sys.exit(main())
