# VPS 通用辦法 + agents-cli Notes

## VPS 存取原則（不記錄具體主機）
- 主機身分與位址的正典來源：雲端供應商主控台與本機 SSH config；文件不記錄 IP、主機名、使用者或金鑰檔名。
- 連線一律 `ssh <VPS_SSH_ALIAS>`；操作前先查證 alias 指向的目標，避免連錯主機。
- Deploy path: `/opt/esggo`
- 由私鑰回復公鑰：`ssh-keygen -y -f $HOME/.ssh/<VPS_KEY>`（用 `$HOME` 絕對路徑，勿用 `~`）。

## ⚠ agents-cli / `swarm start` is a PHANTOM — do not install or invoke it
Verified 2026-08-07 by real SSH to VPS + `git ls-remote` + clone:
- `DingJun1028/esggo@v2.1.0` → package `esggo-python`, NO `agents-cli` entrypoint, NO `swarm`.
- `DingJun1028/agents-cli` → clone of Google's `google-agents-cli` (identical README). Root has NO
  `package.json`, so `npm install git+https://github.com/DingJun1028/agents-cli.git` FAILS with
  `ENOENT: .../package.json`. Google's CLI exposes only `setup/scaffold/eval/deploy/publish` — NO `swarm`.
- The prior note claiming "npm publishes agents-cli up to 0.1.3" and "npm install --prefix ~/.local ...
  DingJun1028/agents-cli.git" works is FALSE. Do NOT use it.
- `agents-cli swarm start --agents=30` does NOT exist in any source. Never fabricate one.

## Correct swarm primitives
- Hermes `delegate_task` — up to 10 parallel subagents/batch; extend to 30 across batches.
- Custom orchestrator script + systemd for VPS-resident 30 workers (no prebuilt tool).

## SSH backend self-lock (critical)
- `terminal.backend=ssh` set LIVE locks the agent's own `terminal` tool (recovery cmd also fails
  pre-restart: `getsockname failed`). Keep `backend=local`; drive VPS via `ssh <VPS_SSH_ALIAS> "..."`.
  The 6 ssh keys are read only after a full Hermes restart — see SKILL.md §2.

## Common SSH Typo
- Error: `Could not resolve hostname <host>ssh`
- Cause: `ssh` 與目標黏連未加空格。
- Fix: 用 SSH config alias：`ssh <VPS_SSH_ALIAS>`，不手打位址。
