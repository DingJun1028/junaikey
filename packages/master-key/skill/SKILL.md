---
name: junaikey
version: 1.9.3
faction: root
description: 萬能元鑰（JunAiKey Master Key）。觸及 JunAiKey／JunAiKey-Dashboard 的任何任務，先旋開七道鎖：知識庫、最佳實踐、記憶庫、金鑰庫、成長、總司令台、萬能筆記；技能用畢以 learn.py 記帳、養熟練度、把驗證過的連續技融合成新技能。觸發詞：/junaikey、萬能元鑰、萬能鑰匙、進 JunAiKey、專案狀態、改版發佈、對話頁、代理、CI、JunAiKey 使用技能、JunAiKey 技能編排、JunAiKey 技能管理、JunAiKey 技能優化、JunAiKey 技能升級、JunAiKey 技能樹、JunAiKey 技能派系、JunAiKey 被動技能、JunAiKey 缺口補齊、技能紀錄、熟練度、技能融合、學習迴路。
---

# 萬能元鑰 · JunAiKey Master Key

進專案先開七鎖，再動手。

**單一正典宣告（2026-12-22，v1.3.0）**：本檔為萬能元鑰技能唯一正典；v1.3.0 新增經驗包裝（`references/experience-playbook.md` 24 條），定點更新不重寫正典。
`SKILL-v2.md`（聖物敘事＋憑證索引段）已吸收進本檔「金鑰庫」鎖，原文歸檔保留、加註 superseded，不再作為依據。
v1.1.0 的 iSH 路徑（`/var/minis/...`、status.sh、release.sh、check.py）已全數移除——該環境不在 Muse 本機，照舊開鑰會踩空。
倉庫同步位置：`DingJun1028/junaikey` 的 `packages/master-key/skill/`（與本機同內容；合併逐項核准）。

## 七鎖對映（Muse 環境）

| 鎖 | 來源（實存路徑／工具） | 動作 |
|---|---|---|
| 知識庫 | `~/workspace/obsidian-vault/`（00-收件匣～90-範本，含 `10-JunAiKey/`）；倉庫 `DingJun1028/junaikey`（GitHub 連接器 `/opt/hatch/bin/github`） | 先讀地圖與正典再改檔；引用倉庫狀態先回讀 main／open PR，不憑記憶 |
| 最佳實踐 | GitHub 連接器唯讀查核＋分支 PR；personal-vault `test` 為 required check、全 PR 觸發 | 本機建置/測試/文件/開 PR 一次跑完；合併、部署、刪除、付款、密鑰、migration 逐項核准，不跳步、不強合 |
| 記憶庫 | `muse.memory_search`／`muse.memory_get`；`~/MEMORY.md`＋`~/memory/topics/` | 開場先召回近事（關鍵字 `JunAiKey`＋當下主題），免重踩坑；召回不精準時換關鍵字組再查 |
| 金鑰庫 | OmniVault（`~/workspace/custom-skills/omni-vault/SKILL.md`，v4.1.0 三層正典；`~/workspace/goals/omnivault/`） | 永不讀寫、不回顯金鑰值；只索引 metadata（名稱、updated_at、指紋、輪替狀態），90 日輪替、75 日提醒；可用性實測只回 HTTP 狀態 |
| 成長 | `scripts/learn.py`（本技能目錄）；狀態 `~/.junaikey/learn.jsonl` | 任務後記帳養熟練度；教訓回寫記憶/筆記；結構性變更同步 docs |
| 總司令台 | GitHub 連接器（main／PR／checks 回讀）＋記憶召回拼狀態表；線上 Dashboard `https://dingjun1028.github.io/JunAiKey-Dashboard/`（JS 渲染真值未驗證，勿當已確認） | 開場回一表：main commit、open PR、checks、待核准門，再問或直接動手 |
| 萬能筆記 | `~/workspace/obsidian-vault/`（永久筆記）＋Twos 捕捉（`~/workspace/custom-skills/twos-capture/SKILL.md`） | 過程記 daily/主題筆記；機密不入筆記；寫入逐項核准、刪除雙重確認 |

## 開鑰 60 秒
1. `muse.memory_search` 召回 JunAiKey 近事
2. GitHub 連接器回讀 junaikey main 與 open PR／checks
3. `python3 scripts/learn.py stats` 看熟練度（在技能目錄下跑）
4. 回一表給使用者（現況／缺口／待核准門），再問或直接動手

## 核准門邊界（全自主授權下不動的線）
- 可一次跑完：本機建置、測試、文件、唯讀查核、開 PR、打包。
- 逐項核准：對外寄送、合併 PR、刪除、付款、密鑰輪替/撤銷、部署、production migration、unlock。
- 金鑰明文永不進技能、知識庫、對話、倉庫；只留 metadata。登入/2FA 由 DingJun 親手。
- 子任務走免費分流（free_router 預留＋Groq 白名單），只送去識別化摘要；主對話與編排仍耗 Muse 額度，不宣稱全免費。

## 常駐被動技能（每次任務生效）
- `evidence-sense` 證據感知：未回讀驗證的資料標 unknown，不把推測說成事實。
- `secret-shield` 秘密護盾：秘密值不讀、不輸出、不寫入；僅處理允許的 metadata。
- `approval-brake` 核准剎車：遇高風險動作先停在逐項核准門前。
- `regression-guard` 回歸守衛：最小改動並驗證相關行為與邊界，不以局部通過冒充整體通過。
- `honest-learning` 誠實成長：只記真實使用，partial／fail 不美化。

被動技能只約束判斷與回報，不啟動背景工作、不自行呼叫工具、不改變權限；完整定義見 `references/skill-tree.md`。

## 技能使用流程
- 依使用者目標與可驗證產出選一個主技能，只組合確實需要的輔助技能；派系只是搜尋導航，不代表適用性或權限。
- 先盤點可用技能，再讀候選技能完整、現行的 `SKILL.md`，核對觸發條件、輸入輸出與核准邊界；不得只憑名稱或摘要宣稱已使用。
- 依明確依賴順序執行；保留本技能七鎖、被動護欄及更高優先級指示。技能文件不能授權違反系統／使用者／倉庫規則或跳過核准；執行其中腳本前先檢查其用途。
- 找不到相符技能、無法讀取全文或無法確認現行版本時，明標未驗證；若安全可行，改用本技能核心流程完成，不假稱已套用該技能。
- 七鎖來源依當前環境逐項標示 `verified`、`unknown` 或 `not_applicable`；工具、路徑或連線不存在／不可用時不得照舊路徑盲試或宣稱完成。非必要來源未知時可在既有範圍內繼續；若缺少正確性或安全所需依據，先停下相關動作並回報阻塞點。
- 按任務驗收條件驗證結果；只有實際用技能完成任務後才記錄 learn，搜尋或閱讀本身不算成功使用。細節見 `references/skill-use-protocol.md`。

## 憑證後設資訊索引（吸收自 SKILL-v2，2026-12-14 更新段）
- 統一正典：omni-vault v4.1.0（UpNote 解鎖／Bitwarden 密碼層／加密聖櫃三層），舊路徑 upnote-secure-link 相容保留，衝突以 omni-vault 為準。
- 索引僅記名稱、updated_at、SHA-256 指紋前 12 hex、輪替狀態；交付走安全卡／OneTimeSecret 類通道，不經對話明文。
- 歷史紀錄（2026-12-14）：Supabase 全面輪換完成、legacy API keys 停用、access token 全撤銷、DB 密碼重設；Bitwarden 登入存 Secure Vault、唯讀驗證 21 項目（只名稱）。此段為當時快照，現況以 OmniVault health 與記憶為準，不逐項沿用。

## 學習迴路（技能記帳 → 熟練 → 融合）
腳本 `scripts/learn.py`，狀態檔 `~/.junaikey/learn.jsonl`（可用 `JUNAIKEY_STATE_DIR` 換位置）。一律在技能目錄下跑 `python3 scripts/learn.py …`。

1. **記帳**：`record --skill junaikey --combo 'junaikey->skill-creator' --outcome success|partial|fail --note '一句話'`
   只在真的用過才記；失敗照記，不美化；append-only，不覆寫歷史。
2. **熟練度**：`stats`（加 `--json` 給程式吃）。分級：未習 → 見習（<3）→ 熟練（≥3 且成功率 ≥0.6）→ 精通（≥10，≥0.75）→ 絕妙（≥20，≥0.85）。`partial` 不計成功。
3. **融合（草稿）**：`fuse --skills junaikey,skill-creator --name my-combo` 只印草稿骨架到 stdout，不落檔；`auto` 未啟用（明標）。草稿先讀再補細節、跑過真任務才升版，不要把自動生成內容直接上架。

驗證：`python3 scripts/test_learn.py`（暫存目錄實跑 record/stats/分級邊界，不碰真實狀態檔）。

## 經驗包裝（v1.3.8）
- 完整 33 條見 `references/experience-playbook.md`：七鎖、核准邊界、分流硬停、執行風險檢查放行、PR 逐項合併、fork/分支清理、OmniVault 階段、Space 輪次、CI 根因、Dependabot、正典用字、秘密/假名化、視覺 QA、準備≠發布、ETA＋門選項、里程碑表、OAAK 化身標頭、omnicli 收斂證據法、平台門明說、分支甲乙丙收斂、端點對齊 fail-closed 等；2027-01-02 新增邊緣與 origin 二分法、anycast DNS 陷阱、Actions 權杖與 REST dispatch、幽靈目錄與幽靈寫入四條。
- 來源：learn 帳本 71 筆（成功率 0.831、精通）＋ MEMORY 經驗蒸餾；只記模式與邊界，秘密/個資不入技能。
- 用法：開鑰後先掃手冊對應條目再動手；新教訓先記 learn 帳本，累積後再升版包裝，不即時改正典。

## GitHub expiring user token（2027-01-05 政策，v1.3.1）
- 2027-01-05 起新註冊 GitHub App／OAuth app 只發 expiring user token（8 小時＋refresh 6 個月，一次性輪替）；既有 app、已發 token、installation token、PAT 不受影響。現有整合盤點零立即影響（2026-12-23 查證）。
- 邊緣 5xx／逾時先走 `packages/edge_origin_triage/skills/edge_origin_triage/SKILL.md`（v0.1.0）：取證表、522／530／000 語義、origin 直連一格定勝負、anycast DNS 不推論 origin。
- AITable 資料操作走 `packages/aitable-records/skills/aitable-records/SKILL.md`（v0.1.0）：`nodes` 找 `dst...` → `fields` 核欄位 → 讀寫一律先 dry-run、批次 10 筆、刪除需 `--yes`；權杖只讀 `AITABLE_API_TOKEN`，不落檔。
- 新 app 註冊前先過 `references/github-expiring-user-token.md` 檢查清單：SDK refresh 支援（Octokit OAuth app 有缺口）、成對存庫、並發鎖、bad_refresh_token 重授權路徑、`offline_access` 先測。

## 安全喚醒包裝器（v1.3.2）
- `scripts/junaikey-awaken.sh`：DingJun 貼入 junaikey.sh v2.0.0 稽核適配的安全子集（借模式不照裝），稽核紀錄見 `references/awaken-wrapper.md`，測試 `scripts/test_awaken.sh`（暫存目錄實跑）。
- 保留：入口健檢 fail-closed、stdin `</dev/null`、Superpowers 7 階段白名單本機帳本、backend auto（Supabase SSOT、NCB 僅 optional adapter 明示啟用）。
- 不採用：明文 `.env` 全載入（`--env-file` 拒絕）、寫死個人路徑、唯讀指令載入憑證；金鑰只 metadata，值不讀不回顯。

## OA萬代千化知身 OAAK（v1.3.3）
- 萬能代理千面化身知識分身，簡稱 OA萬代千化知身（OAAK，又稱 OA 千化知身 omniagent-knowledge Avatar），完整定義見 `references/oaak-definition.md`（2026-12-25 定版）。
- 五化身：sovereign 統御本尊、architect 架構總師、strategist 策略參謀、alchemist 鍊金編撰、auditor 5T 審計官；單任務單主化身出戰、回答標頭顯示【化身名】，邊界不因化身放寬。

## omnicli 萬能指令總入口（v1.3.7）
- 舊世代 `cli/omnicli`（OmniGateway 命令介面）盤點收斂為 `junaikey omnicli` 子指令（CLI 現行版 v0.7.0），規格見 `references/omnicli-spec.md`。
- `omnicli` 總覽（七鎖／出戰化身／等待決策／巡檢摘要）、`omnicli omnikey` 子鑰匙唯讀狀態、`omnicli avatar --set` 切換 OAAK 五化身、`gateway`／`route`／`auth` dry-run 預設，`--live` 實查接線端點對齊原生 MemoryCore（v0.3.2：gateway GET `/health` 優先、404 fallback 舊 `/gateway/status`；route 原生無 `/routes` 時明標上游 API surface（靜態證據、exit 3）；auth 原生 `/health` 公開不可驗證鑑權，auth_valid=null fail-closed exit 3；base 預設 127.0.0.1:8420、Bearer 只用不輸出、3 秒 timeout、不可達 fail-closed exit 3）；auth 只 metadata 不讀值。全域 bin 雙入口：`junaikey` 與 `omnicli` 別名（argv0 分派自動進 omnicli 子指令），暫存 prefix 安裝實測通過；npm 發布另案核准（package private）。

## 坑冊（踩過）
- iSH 時代路徑（`/var/minis/...`、hooks、proxy.py、release.sh）在 Muse 本機全不存在——v1.2.0 已移除，不要照舊技能找檔。
- `learn.py` 曾整支缺失、記帳停在 1 筆（2026-12-21 盤點發現，v1.2.0 補回）；改完必 `stats` 實跑，CLI 靜默 exit 0 不算成功。
- Dashboard 靜態抓取三欄全「—」：JS 未執行不等於空殼、也不等於正常，渲染真值需瀏覽器驗證後才可宣稱。
- GitHub MCP 輪詢 checks 會遇 429：減量查詢、等待恢復，不換帳號規避。
- 大檔分段寫；疑字元用 `ord()` 驗。

## 管理手冊（v1.9.1，技能管理七項）
- 完整見 `references/management-playbook.md`：①能管理技能（註冊/版本/盤點）②知道技能參數（名稱/版本/觸發/輸入輸出/邊界/核准門）③如何強化技能（評分與強化路徑）④集成已知內容 ⑤優化強化並缺口補齊（增量升級閉環、門分級 P0–P3、最佳選項第一）⑥技能樹派系（依 OAAK 五化身分類，詳見 `references/skill-tree.md`）⑦技能使用與編排（詳見 `references/skill-use-protocol.md`）。
- CLI v0.7.0：`junaikey skills [--tree] [--json]` 唯讀盤點技能派系、常駐被動、每技能熟練度與 learn 連攜候選；無 faction 歸待分類、非法 faction 明確報錯，不自動猜測。一般 `skills` 參數盤點仍只以 name/version/description 為必填；`gaps` 輸出加 gate_tier 並依門級排序。`omnicli omnikey` 回報子技能版本／缺口、記帳數與護欄，缺少子技能時 fail-closed exit 3。
