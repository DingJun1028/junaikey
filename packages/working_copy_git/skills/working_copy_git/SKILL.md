---
name: working_copy_git
version: 0.1.0-junaikey.1
description: Working Copy iOS Git（無公開 API，Git remote 連接層）：clone/同步設定，push 逐項核准。
---

# Working Copy iOS Git

- 先確認事實。Working Copy 無公開 API／CLI，Muse 不能直接操作 iOS App 內的 repo；連接層是雙方共用的 Git remote。連接器文件在 `~/workspace/custom-connectors/custom.working-copy/CONNECTOR.md`，本地助手為 `~/workspace/custom-connectors/custom.working-copy/bin/working_copy.py`。

## 設定（DingJun 在裝置上完成，Muse 給清單）

```bash
python3 ~/workspace/custom-connectors/custom.working-copy/bin/working_copy.py checklist --repo <repo>
python3 ~/workspace/custom-connectors/custom.working-copy/bin/working_copy.py clone-url <url>
```

- Clone：+ 貼 URL（https／ssh 優先），或 Hosting Providers 登入後選 repo；組織限制第三方 App 時 repo 不列出，改手動 SSH 金鑰或貼 URL。
- SSH 金鑰在 App 內產生（ED25519 優先），公鑰 Connect 到 GitHub；私鑰、token、passphrase 永不進對話。組織 repo 存取被擋時，公鑰改手動加到 GitHub.com settings（不受第三方 App 限制）。
- Files app 啟用 Working Copy Location，外部編輯器 in-place 改檔後回 App 檢視 diff 再 commit。

## 協作流程

- Muse 端經 GitHub 連接器改 repo，推上後報 repo／branch／commit，請 DingJun 在 Working Copy Pull；裝置端 push 後 Muse 先讀 remote 最新狀態，不假設已同步。
- Commit 與 Push 分開：離線可 commit，上線再 push。Push、force push、amend 已 push 的 commit、刪 branch／repo、PR 合併逐項核准。
- 衝突：App 內 Resolve 工具逐塊選 ours／theirs，binary 二選一；Auto-Sync 遇衝突自動暫停。
- Auto-Sync（Pro）需定位 Always 且耗電，預設不建議常開；單次同步用 Sync Now 或 Shortcuts 的 Sync Repository。

## Shortcuts 配方

```bash
python3 ~/workspace/custom-connectors/custom.working-copy/bin/working_copy.py shortcut sync
```

- 常用 actions：Get／Write Repository Files、Stage for Commit、Commit／Pull／Push／Sync Repository、Checkout／Create／Merge／Delete Branch、Repository History。捷徑在裝置上執行，Muse 只給配方、不假裝能觸發。
- Obsidian vault 同步：Linked external repository 連到 iCloud Drive 資料夾＋Auto-Sync，免自建捷徑自動化。

## 限制誠實標示

- Pro 功能未解鎖時不能 Push／建 PR／Rebase／Stash／Auto-Sync；先確認 unlock 狀態再規劃流程。
- WebDAV 未加密、15 分鐘閒置自動關閉；不可信網路不用，優先同裝置 localhost。
- AI commit 建議與 Repository Agent 會把 diff 送外部服務（on-device／Private Cloud Compute 除外），敏感 repo 不啟用。
