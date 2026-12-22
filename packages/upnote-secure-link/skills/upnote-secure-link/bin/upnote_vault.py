#!/usr/bin/env python3
"""UpNote vault 相容入口（非正典）：轉交 omni-vault 正典 omni_vault.py。

正典判定（2026-12-22）：omni-vault SKILL.md 明文「本檔為正典，
衝突以本檔為準」，upnote-secure-link 路徑保留相容。
本檔不含任何加密實作；找不到正典即 fail-closed，不自行降級。
"""
import os, sys
from pathlib import Path

def _canon() -> Path:
    here = Path(__file__).resolve()
    candidates = [
        # repo packages 佈局: packages/upnote-secure-link/skills/upnote-secure-link/bin/
        here.parents[4] / "omni-vault/skills/omni-vault/bin/omni_vault.py",
        # 本機 custom-skills 佈局: custom-skills/upnote-secure-link/bin/
        here.parents[2] / "omni-vault/bin/omni_vault.py",
    ]
    env = os.environ.get("OMNI_VAULT_CANON")
    if env: candidates.insert(0, Path(env).expanduser())
    for c in candidates:
        if c.is_file(): return c
    print("canonical omni_vault.py not found (fail-closed)", file=sys.stderr)
    sys.exit(1)

if __name__ == "__main__":
    canon = _canon()
    os.execv(sys.executable, [sys.executable, str(canon), *sys.argv[1:]])
