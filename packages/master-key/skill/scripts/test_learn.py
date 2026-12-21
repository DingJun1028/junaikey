#!/usr/bin/env python3
"""learn.py 最小驗證：暫存目錄實跑，不碰真實 ~/.junaikey。"""
import json
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
LEARN = os.path.join(HERE, "learn.py")


def run(env, *argv):
    r = subprocess.run([sys.executable, LEARN, *argv], env=env,
                       capture_output=True, text=True)
    assert r.returncode == 0, (argv, r.stdout, r.stderr)
    return r.stdout


def main():
    with tempfile.TemporaryDirectory() as tmp:
        env = {**os.environ, "JUNAIKEY_STATE_DIR": tmp}
        # 空狀態
        out = json.loads(run(env, "stats", "--json"))
        assert out["skills"] == {}, out
        # 記帳：2 success + 1 partial -> 熟練邊界（total 3, rate 0.667）
        run(env, "record", "--skill", "junaikey", "--outcome", "success", "--note", "t1")
        run(env, "record", "--skill", "junaikey", "--combo", "junaikey->x",
            "--outcome", "success", "--note", "t2")
        run(env, "record", "--skill", "junaikey", "--outcome", "partial", "--note", "t3")
        s = json.loads(run(env, "stats", "--json"))["skills"]["junaikey"]
        assert s == {"total": 3, "success": 2, "partial": 1, "fail": 0,
                     "success_rate": 0.667, "grade": "熟練"}, s
        # append-only：歷史 3 筆全在
        lines = open(os.path.join(tmp, "learn.jsonl"), encoding="utf-8").readlines()
        assert len(lines) == 3
        # 分級邊界（直接 import grade）
        sys.path.insert(0, HERE)
        import learn
        assert learn.grade(0, 0) == "未習"
        assert learn.grade(2, 2) == "見習"
        assert learn.grade(3, 1) == "見習"      # rate 0.333 < 0.6
        assert learn.grade(10, 8) == "精通"
        assert learn.grade(20, 17) == "絕妙"
        assert learn.grade(20, 16) == "精通"     # rate 0.8 < 0.85
        # fuse 只印草稿、不落檔
        out = run(env, "fuse", "--skills", "junaikey,x", "--name", "demo")
        assert "草稿" in out and os.listdir(tmp) == ["learn.jsonl"]
    print("test_learn: ALL PASS")


if __name__ == "__main__":
    main()
