# omnicli 規格（收斂入 junaikey CLI，v1.3.7／CLI v0.3.2）

定版：DingJun 2026-12-25 核准「定義 omnicli 規格收斂入 junaikey CLI」。

## 盤點證據（2026-12-25 唯讀）
- 帳號 code search `omnicli` 共 118 處；真概念集中於舊世代 `cli/omnicli/`
  （esggo／esggo-kv／Omniesggo／omni-obsidian-vault 皆有副本）與
  `apps/omni-cli/omni.mjs`（health／status／branches／help）。
- 舊 omnicli 定義：`omni`——「OmniGateway / Omni 生態系統命令控制介面」，
  子指令 gateway status（埠號/延遲/健康）、route list（路由規則）、
  auth check（Bearer 鑑權有效性）；`--dry-run` 預演／`--live` 實查；
  每指令印 `[5T:Traceable] source_origin=omnicli command=...`。
- 其餘引用多為 OmniClipboard／OmniClimax／omniClient 等同字首噪音，非 CLI 概念。
- 本機與正典倉此前未實裝（PATH 無 omnicli、junaikey CLI 無此子指令）。

## 收斂規格：`junaikey omnicli` 萬能指令總入口
| 指令 | 行為 | 邊界 |
|---|---|---|
| `omnicli` | 總覽：七鎖 ok 數、出戰化身、子鑰匙 `omnikey` 狀態、等待決策（非 ok 鎖）、巡檢摘要（doctor） | 唯讀無網路 |
| `omnicli omnikey` | 子鑰匙接線（v0.3.4）：承接母鑰 `junaikey` 七鎖與化身、回報 `omnikey` 技能版本與記帳筆數、明標 `space_status=undecided`、免費護欄與 Gemini fail-closed 停用 | 唯讀無網路；缺 `omnikey` 技能時 fail-closed exit 3；亦支援 `omnikey` bin 別名 |
| `omnicli avatar [--set <facet>]` | OAAK 五化身檢視／切換，持久化 `~/.junaikey/avatar.json`；`JUNAIKEY_AVATAR` 環境變數優先 | 白名單外 exit 2 |
| `omnicli gateway` | 舊 gateway status 收斂，dry-run 預設 | `--live` GET `/health` 原生優先（v0.3.2 對齊），404 fallback 舊 `/gateway/status` |
| `omnicli route` | 舊 route list 收斂，dry-run 預設 | `--live` GET `/routes`；原生無此端點（404）且 `/health` 200 時明標上游 API surface（靜態證據，非實查路由，exit 3） |
| `omnicli auth` | 鑑權 metadata：只回變數是否存在 | 永不讀值輸出；`--live` 以舊 `/gateway/status` Bearer 探測（200 有效／401 無效）；原生僅 `/health` 公開端點時無法驗證，auth_valid=null fail-closed exit 3 |

- 全指令支援 `--json`；文字輸出首行保留舊制 5T Traceable 標記。
- 化身：sovereign 統御本尊（預設）、architect 架構總師、strategist 策略參謀、
  alchemist 鍊金編撰、auditor 5T 審計官（OAAK 定義見 oaak-definition.md）。

## 不收斂／待核准
- OmniGateway `--live` 已接線（2026-12-25 核准，CLI v0.3.1）：證據為舊
  `cli/omnicli/src/gateway.ts`／`index.ts`——base 預設 `http://127.0.0.1:8420`
  （`JUNAIKEY_OMNIGATEWAY_URL` 覆寫，僅 http/https）、Bearer 取
  `JUNAIKEY_OMNIGATEWAY_TOKEN`（只用不輸出、不讀 gateway.json 明文檔）、
  3 秒 timeout、唯讀 GET、不可達/非 200 fail-closed exit 3、回延遲 ms。
  本機 8420 未啟動時實查如實回不可達，不假裝。舊 TDAI 查詢端點不收斂。
- 舊倉 `cli/omnicli` 副本退役：各倉逐項核准，不在本規格範圍。
- 全域安裝（`omnicli`／`junaikey` bin）：另案核准，目前以
  `python3 scripts/junaikey.py omnicli` 呼叫。

- 端點對齊（2026-12-25，CLI v0.3.2）：證據為上游
  TencentCloud/TencentDB-Agent-Memory `MemoryCore/README.md` API surface——
  原生健康端點 `GET /health`（Public，免鑑權，含 stores.ftsAvailable），
  無 `/gateway/status`、`/routes`（舊封裝端點，直連原生 404）。
  gateway `/health` 優先＋舊端點 fallback；route 明標原生 API surface；
  auth 公開端點不可驗證鑑權，不假裝有效。mock 雙端點（原生／舊封裝）
  測試覆蓋。
