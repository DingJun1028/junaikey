#!/usr/bin/env python3
"""離線產生 PR artifact 證據包 report.md；不發布、不連網。"""
import argparse, re, shlex, sys
from pathlib import Path
SECRET = re.compile(r"(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9]{20,}|pat_[0-9a-f]{16,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)")
OID = re.compile(r"^[0-9a-f]{40}$")
def main():
    p = argparse.ArgumentParser()
    p.add_argument("--name", default="evidence-qa")
    p.add_argument("--commit", required=True)
    p.add_argument("--title", required=True)
    p.add_argument("--result", required=True)
    p.add_argument("--method", default="")
    p.add_argument("--unverified", default="無")
    p.add_argument("--attach", action="append", default=[])
    p.add_argument("--out", default="report.md")
    p.add_argument("--force", action="store_true",
                   help="允許覆寫已存在的 --out（預設拒絕覆寫）")
    a = p.parse_args()
    if not OID.match(a.commit):
        print("commit 須完整 40 字元 OID", file=sys.stderr); return 2
    if not re.fullmatch(r"[A-Za-z0-9._-]+", a.name) or a.name in (".", ".."):
        print("--name 僅允許 [A-Za-z0-9._-]+", file=sys.stderr); return 2
    cwd = Path.cwd().resolve()
    out = Path(a.out).expanduser()
    out = (out if out.is_absolute() else cwd / out).resolve()
    try:
        out.relative_to(cwd)
    except ValueError:
        print("--out 須位於目前工作目錄內", file=sys.stderr); return 2
    if out == cwd or not out.parent.is_dir():
        print("--out 父目錄不存在或不是檔案路徑", file=sys.stderr); return 2
    if out.exists() and not a.force:
        print("--out 已存在，拒絕覆寫（加 --force 明確覆寫）", file=sys.stderr); return 2
    lines = [f"# {a.title}", "", f"- Artifact: `{a.name}`", f"- Commit: `{a.commit}`",
             f"- 結論: {a.result}", f"- 驗證方法: {a.method or '未填'}",
             f"- 未驗證: {a.unverified}", "", "## 附件"]
    lines += [f"![{x}]({x})" for x in a.attach] or ["（無）"]
    text = "\n".join(lines) + "\n"
    if SECRET.search(text):
        print("密鑰形狀偵測，拒絕產包", file=sys.stderr); return 1
    with open(out, "w" if a.force else "x", encoding="utf-8") as f:
        f.write(text)
    print(f"OK {a.out} name={a.name} commit={a.commit[:7]} attach={len(a.attach)}")
    cmd = ["gh", "pr-artifact", "publish", "<PR-URL>", "--name", a.name,
           "--body-file", a.out]
    for x in a.attach:
        cmd += ["--attach", x]
    cmd += ["--commit", a.commit]
    print(f"發布（逐項核准）: {shlex.join(cmd)}")
    return 0
if __name__ == "__main__":
    sys.exit(main())
