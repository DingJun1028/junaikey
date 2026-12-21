---
name: obsidian-knowledge
version: 1.2.4-junaikey.1
description: Obsidian 知識庫（JunAiKey 適配）：指定 vault 知識沉澱、分類、wikilink/MOC，整合 obsidian-skills 官方 v1.2.4 適配技能與 custom.obsidian 連接器；寫入逐項核准、刪移 .trash。
---

# Obsidian 知識庫（obsidian-knowledge）

全面運用 Obsidian 於系統的技能。連接器細節見 `~/workspace/custom-connectors/custom.obsidian/CONNECTOR.md`。

## 何時用
- 知識沉澱：Twos 捕捉、正典裁決、商情/法規/公司查詢、報告書佐證需要長期可搜尋、可連結的筆記時。
- 分工：Twos＝捕捉、Blue＝團隊派工、Obsidian＝知識層、Supabase＝ESG SSOT、JunAiKey＝核准門，五者不互取代。

## 流程
1. 先讀：`obsidian.py search/list/tags/backlinks` 查既有筆記，避免重複建；只限指定 vault。
2. 建筆記：frontmatter（tags/source/date）+ [[wikilink]] 連 MOC 與相關筆記；逐項核准後 `--write`。
3. 分類：收件匣 00 / JunAiKey 10 / Omniesggo 20 / 商情法規 30 / 報告書 40 / 範本 90。
4. Blue 卡附筆記路徑或 obsidian:// 連結；Twos 沉澱後勾除原 todo。
5. 刪筆記：逐項核准 + `--confirm-delete`，只移 .trash 可復原。

## 開放格式（obsidian-skills 官方適配，2026-12-20 更新 v1.2.4）
- 上游 `obsidianmd/obsidian-skills` v1.2.4（MIT，稽核 commit `43d0e1f`）7 技能已適配安裝
  （版本 `1.2.4-junaikey.1`）：`obsidian-markdown`、`obsidian-bases`、`json-canvas` 為可用格式技能；
  `obsidian-cli`、`obsidian-headless`、`defuddle`、`knap` 為邊界/模式技能（見下）。
  上游 scripts/workflows（release 維護用）未複製未執行；無 hooks。
- 採用：Obsidian Flavored Markdown（wikilink/embed/callout/properties）、Bases `.base`（views/filters/formulas）、JSON Canvas `.canvas`（nodes/edges/groups）；寫入前以 JunAiKey `packages/obsidian-skills` 驗證器檢查。
- **obsidian-cli 雲端不可用**（官方明載 Muse 在 Meta 雲端運行，需本機桌面 app）；不宣稱連通。
- obsidian-headless 需付費 Sync/Publish 與帳號登入，未安裝未啟用，逐項核准；
  defuddle/knap 只借模式不裝本體（不 npm 全域安裝），以既有 browser/本機工具達成。

## 邊界
- 不讀未指定/未授權 vault（含 omni-obsidian-vault 倉庫）；.obsidian 設定目錄不碰。
- 不寫密鑰/證件/財務入筆記；商情筆記附來源與日期，不捏造。
- 無官方雲端 API；裝置端 Local REST API/MCP 需 DingJun 親自裝外掛，未驗證不宣稱連通。
