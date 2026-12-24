# omnicli 規格（收斂入 junaikey CLI，v1.3.4／CLI v0.3.0）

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
| `omnicli` | 總覽：七鎖 ok 數、出戰化身、等待決策（非 ok 鎖）、巡檢摘要（doctor） | 唯讀無網路 |
| `omnicli avatar [--set <facet>]` | OAAK 五化身檢視／切換，持久化 `~/.junaikey/avatar.json`；`JUNAIKEY_AVATAR` 環境變數優先 | 白名單外 exit 2 |
| `omnicli gateway` | 舊 gateway status 收斂，dry-run 回報將執行動作 | `--live` 未接線 exit 3 fail-closed |
| `omnicli route` | 舊 route list 收斂，dry-run | 同上 |
| `omnicli auth` | 鑑權 metadata：只回變數 `JUNAIKEY_OMNIGATEWAY_TOKEN` 是否存在 | 永不讀值輸出；`--live` 同上 |

- 全指令支援 `--json`；文字輸出首行保留舊制 5T Traceable 標記。
- 化身：sovereign 統御本尊（預設）、architect 架構總師、strategist 策略參謀、
  alchemist 鍊金編撰、auditor 5T 審計官（OAAK 定義見 oaak-definition.md）。

## 不收斂／待核准
- OmniGateway 實查接線（埠號/延遲/路由真值）：另案核准，未接前不假裝實查。
- 舊倉 `cli/omnicli` 副本退役：各倉逐項核准，不在本規格範圍。
- 全域安裝（`omnicli`／`junaikey` bin）：另案核准，目前以
  `python3 scripts/junaikey.py omnicli` 呼叫。
