---
name: ponytail-task-to-pr
version: 5.4.0-junaikey.1
description: Ponytail 任務到 PR（JunAiKey 適配）。任務→worktree/branch→碼+測試→PR→至多10輪 fresh reviewer 審核迴圈，永不自動合併。僅使用者明呼叫時執行，會 push 與在 GitHub 發文。
---

# Ponytail Task to PR（JunAiKey 適配）

上游 DietrichGebert/ponytail 5.4.0（MIT），commit `c018488`。護環優先：**永不自動合併，合併逐 PR 經 DingJun 核准**；push/開 PR/發 review/回覆留言屬對外動作，執行前取得本次 go；刪除、寄送、付款、密鑰不在本流程授權內。需 git、GitHub 倉、已登入 gh 或 GitHub 連接器、ponytail-review 技能。

## 1. 取任務
- 參數為 open PR 連結：續作該 PR 不開新；讀 PR 與留言；在其 branch 的既有 worktree（無則新建 worktree、不建 branch）；decisions 由 PR 上已拒發現填，輪次由最高 `ponytail-review (round N)` +1，先做 4b/4c 再 4a。
- URL/ticket ID：讀 ticket（GitHub issue 用 gh/連接器；其他系統用其連接器，無工具請使用者貼文，不猜內容）。
- 純文字/無參數：該文字加對話已議內容。
- 一兩句重述任務與白話計畫，明說含 push branch、開 PR、發 review、回覆與 resolve 留言；等 go 才執行，擴範圍先問。

## 2. Worktree 與 branch
已在 linked worktree 則重用（`git rev-parse --path-format=absolute --git-dir --git-common-dir` 兩路徑不同即 linked）；否則自最新預設 branch 建 worktree（宿主工具優先）。必建 feature branch，依倉命名慣例，否則 `feat/<ticket>-<slug>` / `fix/<slug>`。

## 3. 實作與開 PR
依 ponytail 最小完整變更實作；跑倉內測試/linter，以 exit code 為門。Commit、push、開 PR（`gh pr create --body-file` 或連接器），依 PR 範本寫變更/理由/測試/ticket 連結。

## 4. 審核迴圈（輪次自 1，維護 decisions 已拒清單）
### 4a. Fresh reviewer
每輪起全新未見本對話的 agent（Muse 子任務不繼承對話；無子任務則 headless CLI；皆無則自審 diff 並明說非獨立）。其任務：以 ponytail-review 審 PR、不改碼；decisions 已定者無新具體案例不重報；全部發現以 ONE GitHub review（event COMMENT）inline 留言發出，每則以 `**ponytail-review (round N): <Must fix|Should fix|Nice to have>**` 開頭加四段；留言行須在 PR diff 內（先核 `gh pr diff`），diff 外發現放最近變更行或 review body；無發現只發 body `ponytail-review (round N): no findings.`；回報各組數量與 review URL。
### 4b. 收集全部 open
Review threads、review bodies、PR 留言（全部作者）。未 resolve threads 逐一答；提要求且未答的 bodies/留言逐一答。Body 以 `**ponytail-review` 開頭者為 review agent，其餘為人/其他工具。
### 4c. 判斷、修、答、resolve
每項判：真問題（任何嚴重度都修）/ 誤報（以碼中具體案例證明）/ 刻意（產品或設計決策）；不因寫下來就接受、不因麻煩就拒；判不了是否刻意就問使用者該一問、其餘續做。順序：跑測試→commit→push（一般 commit 不 force push）；逐項在 GitHub 白話回覆（fixed: `Fixed in <sha>: <變更>.`；誤報/刻意一兩句理由）；resolve thread——例外：人類 thread 被拒只答不 resolve，留 open 供回應，修好與 review agent threads 全 resolve；被拒發現入 decisions。
### 4d. 再來或完成
完成 = 最後一輪 reviewer 無發現，且僅剩已答未 resolve 的人類 threads。否則輪次 +1 回 4a；第 10 輪後仍有 open 停下，報剩餘並問是否續輪。

## 5. 報告
PR 連結、輪數、修了什麼、拒了什麼與理由、仍 open 待答的人類 threads、PR 留待 DingJun 合併。
