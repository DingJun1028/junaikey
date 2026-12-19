# Ponytail（JunAiKey 適配）

- 上游：DietrichGebert/ponytail v5.4.0（MIT），稽核 commit `c01848810e995f356b91dfcf5d1d24fa8c5dda67`（2026-12-14）
- 適配版本：`5.4.0-junaikey.1`，7 支技能：ponytail、ponytail-review、ponytail-audit、ponytail-debt、ponytail-gain、ponytail-help、ponytail-task-to-pr（見 `skills/`）
- 定位：管實作最小——full 預設、最小完整變更、YAGNI、結尾點名略過項；task-to-pr 至多 10 輪 fresh reviewer、永不自動合併
- 限制：Muse 無 Claude Code plugin/hooks/band 表面，上游 hooks/scripts/band 未執行未安裝，功能以技能流程適配
- 護環：合併/刪除/寄送/付款/密鑰/部署逐項核准；與 Superpowers 並存（Superpowers 管流程、Ponytail 管實作最小）
- 同步：2026-12-20 自本機 `custom-skills/ponytail*` 同步，skill_search 可發現、密鑰掃描乾淨
