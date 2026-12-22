---
name: github-pr-artifacts
version: 0.1.0-junaikey.1
description: GitHub PR Artifacts 證據模式：Markdown/HTML 證據綁定 commit。
---

# GitHub PR Artifacts 證據模式

官方：Pull request artifacts public preview（2026-12-15）。PR 有 Artifacts 分頁，Markdown／HTML 證據綁定特定 commit，取代散落留言截圖。
來源：https://docs.github.com/en/pull-requests/reference/pull-request-artifacts
https://blog.github.com/changelog/2026-12-15-pull-request-artifacts-public-preview/

## 啟用（DingJun 親手）
GitHub 右上頭像 → Feature preview → Pull Request Artifacts → Enable。未啟用看不到分頁；啟用不自動產生報告。

## 何時用
每個待合併 PR 的核准證據固定掛 Artifacts，不塞留言串：
- 真機／手機截圖 QA（visual_delivery_qa 產出）
- CI 根因與修復前後結果（github_ci_root_cause_triage 產出，標 commit 是修復前或含修復）
- 測試／效能報告、before-after、code tour

## 證據包規格
- 名稱穩定：`evidence-qa`／`evidence-ci`／`evidence-visual`；同名發布＝更新同一 artifact，不另建。
- 必綁完整 40 字元 head commit OID；新 push 後舊證據視為 outdated，須重跑重發，不得拿舊截圖核准新 commit。
- Markdown 為主，截圖／影片以 --attach 附上；HTML 僅自包含報告，視為生成程式碼審查，不嵌密鑰／外部追蹤。
- 內容：結論、commit、驗證方法、通過/失敗數、未驗證項、截圖清單。密鑰形狀掃描乾淨才可發布；不含 token、個資、財務細節。

## 發布路徑（逐項核准，發布＝對外寫入）
1. gh 擴充（官方）：`gh extension install github/gh-pr-artifact`（安裝另核准）→
   `gh pr-artifact publish <PR-URL> --name evidence-qa --body-file report.md --attach shot.png --commit <full-oid>`
   HTML：`gh pr-artifact publish <PR-URL> report.html`
2. REST：`PUT /repos/{owner}/{repo}/pulls/{pr_number}/artifacts/{name}`（public preview，形狀可能變）。
3. GitHub MCP Server v2.3.0+ 且開啟 `pull_request_artifacts` feature（預設關，含 Insiders）；未確認開啟前不宣稱可用。

## 護環
- 發布、刪除 artifact 逐項核准；合併仍逐 PR 核准，artifact 不是合併授權。
- 證據與 head commit 不符＝未驗證，明說 outdated。
- 本機產包：`bin/evidence_pack.py` 產生 report.md 並做密鑰掃描與 commit 格式驗證（離線、不發布）。
