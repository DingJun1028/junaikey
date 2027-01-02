# JunAiKey CLI（萬能元鑰 OmniKey 命令列）v0.7.0

七鎖對齊的本機 CLI：零依賴（Python 標準庫）、預設唯讀、預設無網路、
永不輸出任何金鑰值。寫入僅 `learn record`（append-only，與 `skill/scripts/learn.py` 同格式、可互讀）
與 `vault index`（本機 metadata 索引，allowlist、secret 欄位拒寫、不進倉庫）。
欄位命名與 OmniKey 空間同源（lock/state/detail、version/ci/connection）。
使用者路徑一條龍：`status` → `gaps`（修復步驟）→ 修復 → `status` 複驗。

## 指令

| 指令 | 鎖 | 說明 |
|---|---|---|
| `junaikey status [--strict] [--json]` | 七鎖 | 健康總覽；無法驗證者標 `unknown` 不冒充正常，`--strict` 時非 ok exit 1 |
| `junaikey gaps [--json]` | 七鎖 | 缺口彙總＋逐項修復步驟；有缺口 exit 1 |
| `junaikey learn record --skill S --outcome success\|partial\|fail --note '一句話' [--combo C]` | 成長 | 記帳（唯一寫入） |
| `junaikey learn stats [--json]` | 成長 | 熟練度（未習→見習→熟練→精通→絕妙，partial 不計成功） |
| `junaikey vault index [--source F]` | 金鑰庫 | 由 OmniVault metadata 自動建本機索引（自動偵測 ~/.omni-vault、~/.upnote-vault；secret 欄位整批拒寫） |
| `junaikey vault [--json]` | 金鑰庫 | metadata 唯讀：筆數/逾期/14・75 日到期；allowlist 欄位輸出，索引誤含 secret 欄位也永不輸出 |
| `junaikey note [--json]` | 萬能筆記/知識庫 | vault md 篇數與頂層目錄統計（唯讀） |
| `junaikey doctor [--json]` | 最佳實踐 | 環境/路徑檢查，fail-closed 明示；有 FAIL exit 1 |
| `junaikey skills [--tree] [--json]` | 技能樹 | 唯讀依 `faction` 分派五派，顯示常駐被動、技能級熟練度及 learn 連攜候選；未知連攜節點不列出 |
| `junaikey omnicli omnikey [--json]` | OmniKey 子鑰匙 | 唯讀回報母鑰七鎖、化身、子技能版本/缺口、記帳筆數與護欄；缺技能時 fail-closed exit 3 |
| `junaikey version` / `--version` / `--help` | — | 版本與繁中說明 |

Exit code：`0` 成功、`1` doctor/status --strict 發現問題、
`2` 用法錯誤、`3` 資料來源缺失或格式錯誤（fail-closed，不推測）。

## 環境變數

| 變數 | 預設 | 用途 |
|---|---|---|
| `JUNAIKEY_STATE_DIR` | `~/.junaikey` | `learn.jsonl` 目錄（同 learn.py） |
| `JUNAIKEY_SKILLS_DIR` | `~/workspace/custom-skills` | `skills` 唯讀盤點根目錄（包含各 `<slug>/SKILL.md`） |
| `JUNAIKEY_VAULT_DIR` | `~/workspace/obsidian-vault` | 萬能筆記 vault |
| `JUNAIKEY_VAULT_INDEX` | `$JUNAIKEY_STATE_DIR/vault-index.json` | OmniVault metadata 索引 JSON（list 或 `{records:[...]}`；只讀 name/category/service/updated_at/rotate_after/expires_at） |
| `JUNAIKEY_MEMORY_FILE` | `~/MEMORY.md` | 記憶庫主檔 |
| `JUNAIKEY_REPO_DIR` | 自動偵測 | junaikey 倉本機路徑；env 優先，fallback ~/workspace/junaikey 等常見路徑，偵測 workflow 即 ok 並列 required checks（不連網查 CI 真值） |
| `JUNAIKEY_DASHBOARD_SNAPSHOT` | `$JUNAIKEY_STATE_DIR/dashboard-snapshot.json` | 總司令台三欄快照（version/ci/connection/fetched_at/source；>24h 標 stale） |

## 執行

```bash
python3 packages/master-key/cli/junaikey.py status
python3 packages/master-key/cli/junaikey.py doctor --json
# 或經 package.json bin（npm link / 全域安裝後）：junaikey status / omnicli（別名自動進 omnicli 子指令）
```

測試：`python3 packages/master-key/cli/test_junaikey_cli.py`
（指令解析、status/doctor、learn 相容、secret 不輸出負向測試；
已接進 master-key `npm test`，由 packages-test CI 覆蓋）。

邊界：總司令台（Dashboard JS 渲染）與 CI 真值預設不連網驗證，status 明標
`unknown`；金鑰庫索引不存在時標 unknown 並 exit 3，不以推測填充。

<!-- CI trigger: 2027-01-02 -->
