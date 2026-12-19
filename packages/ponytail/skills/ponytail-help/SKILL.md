---
name: ponytail-help
version: 5.4.0-junaikey.1
description: Ponytail 快速參考（JunAiKey 適配）。等級、技能、停用、設定；一次性顯示不改模式。
---

# Ponytail Help（JunAiKey 適配）

上游 DietrichGebert/ponytail 5.4.0（MIT），commit `c018488`，以 Muse 自訂技能適配（無 Claude Code plugin/hooks/band 表面）。

## 等級
| 等級 | 觸發 | 行為 |
|---|---|---|
| lite | `/ponytail lite` | 做被要求的，一句點名更小選項 |
| full | `/ponytail` | 最小完整變更、該測處留測試、結尾點名略過與風險（預設） |
| ultra | `/ponytail ultra` | 另質疑需求，建置前推回 |
| off | `/ponytail off`、「stop ponytail」、「normal mode」 | 停用；`/ponytail` 恢復 |

## 技能
ponytail（懶模式）、ponytail-review（diff 審核）、ponytail-audit（全倉稽核）、ponytail-debt（shortcut 帳本）、ponytail-gain（benchmark 記分板）、ponytail-task-to-pr（任務→已審 PR，僅明呼叫、永不自動合併）、ponytail-help（本卡）。

## 設定（上游宿主適用；Muse 適配以技能等級為準）
預設 full；上游 `PONYTAIL_DEFAULT_MODE` 環境變數 > `~/.config/ponytail/config.json` `{"defaultMode":"lite"}` > full；`off` 關自動啟用。Band 為 Claude Code 專屬（`/ponytail band`），Muse 不適用。更新：上游 `/plugin marketplace update ponytail`；Muse 適配版重稽核上游後同步版本號。文件：https://github.com/DietrichGebert/ponytail
