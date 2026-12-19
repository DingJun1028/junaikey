# Superpowers（JunAiKey 適配）

- 上游：obra/superpowers v7.1.0（MIT，Jesse Vincent），稽核 commit `522986d`（2026-12-11）
- 適配版本：`7.1.0-junaikey.1`，15 支技能（見 `skills/`）：總綱、brainstorming、writing-plans、executing-plans、test-driven-development、systematic-debugging、using-git-worktrees、subagent-driven-development、dispatching-parallel-agents、requesting-code-review、receiving-code-review、verification-before-completion、finishing-a-development-branch、writing-skills、diagnosing-superpowers
- 定位：管流程——brainstorming→設計核准→plans→TDD→review→verification；修 bug 先 systematic-debugging
- 限制：Muse 無 Claude Code plugin/hooks 表面；上游內容觸發執行風險檢查，未複製/未執行上游檔案、scripts、hooks，以原創文字適配方法論
- 護環：使用者指令與核准邊界優先；合併/刪除/寄送/付款/密鑰/部署逐項核准；與 Ponytail 並存
- 同步：2026-12-20 自本機 `custom-skills/superpowers*` 同步，skill_search 可發現、密鑰掃描乾淨
