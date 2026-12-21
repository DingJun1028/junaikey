---
name: jcode-swarm
version: 0.1.0-junaikey.1
description: jcode 多 agent harness 模式（JunAiKey 適配，稽核 2026-12-22）。不執行 curl|bash、不給帳號/訂閱 OAuth、不匯入其他 CLI 憑證；只借用共享 daemon、Swarm 衝突警示、headless 低 RAM 並行模式對應既有子任務分流。本體安裝逐項核准。
---

# jcode Swarm 模式（JunAiKey 適配，未裝本體）

上游：`1jehuang/jcode`（MIT，Rust，稽核 2026-12-22：23,390 stars、master、size ~493MB）。
定位：重度多 agent 開發 harness——共享背景 daemon、並行 session、Swarm 協作與檔案衝突警示、MCP、語意記憶圖、TS SDK。
效能宣稱（上游自測，2026-12-20 腳本測試）：10 headless session 合計 62.02 MiB、每增一 session 中位 0.67 MiB；非本機實測，不作保證。

## 稽核結論（風險）
1. **安裝**：官方 `curl -fsSL https://jcode.sh/install | bash`（Windows `irm ... | iex`）——未審腳本直跑，禁止；prerelease/live-update 亦同。
2. **帳號/OAuth**：支援 Claude/OpenAI/Gemini/Copilot 訂閱 OAuth 登入，並以 Claude Code 身分行（identity line + User-Agent + beta headers）直打 Messages API——屬訂閱 OAuth 冒充路線，違反 JunAiKey 正典（不得計費、不用訂閱 OAuth/帳號池）。另有雲端訂閱（cloud agent VMs/token plans）付費面。
3. **憑證匯入**：可偵測並（經詢問後）讀取其他 CLI 憑證檔（`~/.claude/.credentials.json`、`~/.codex/auth.json`、OpenCode/pi/Gemini/Copilot 等）——禁止匯入/共用。
4. **Telemetry**：普通用量統計預設收集（install/upgrade/auth_success、provider/model、功能族、session 成敗；不含 prompt/程式碼）；完整 transcript 分享與 OAuth email 收集預設關、需明示同意。停用：`JCODE_NO_TELEMETRY` / `DO_NOT_TRACK`。
5. **成熟度**：單一作者主導、release 極頻繁、open issues 1,212（2026-12-22）；第三方稽核指 master CI 失敗率高——只作模式參考，不作生產依賴。

## 護環（不可逾越）
1. 不執行 curl|bash / irm|iex；本體安裝須 DingJun 逐項核准，且只走官方 GitHub release 二進位、核對 checksum 後本機隔離目錄試跑。
2. 不給任何帳號、不登入訂閱 OAuth、不匯入其他 CLI 憑證；若試跑，只用官方 API key 路線（key 經 Secure Vault/環境變數，額度護欄先行）或本機模型。
3. 試跑前設 `JCODE_NO_TELEMETRY=1`、`DO_NOT_TRACK=1`；transcript 分享與 Connected accounts email 保持關閉。
4. 不啟用雲端訂閱/token plan、不綁卡；免費額度內使用須先查證額度，未知 fail-closed。
5. Swarm 並行只在隔離 worktree/分支進行，合併仍逐 PR 核准；衝突警示不取代人工審查。

## 借用模式（對應既有機制，零安裝即可用）
- **共享 daemon 低增量 session** → 子任務分流：主對話編排 + 子任務並行，free_router 預留計數、Groq 白名單承載推理（額度內免費不等於無限免費）。
- **Swarm 衝突警示** → 並行子任務先宣告檔案/分支範圍，重疊即停下回報，不同時改同一檔。
- **headless 批次** → 無人值守巡檢/修復開 PR、待核准清單彙總，不自動合併/刪除/寄送。
- **語意記憶圖** → Obsidian 正典 + memory topics，不另建第二記憶庫。

## 驗收（本體試跑核准後）
隔離目錄單一倉庫雙 agent headless 試跑：RAM 實測對照 62.02 MiB 宣稱、telemetry 關閉證據、無憑證匯入、衝突警示實際觸發一次；未過不擴大。
