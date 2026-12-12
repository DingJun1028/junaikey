# GitHub Actions 盤點（2026-12-12）

盤點範圍：`.github/workflows/` 全部、`package.json` scripts 與 workflow 呼叫對照、
lockfile 同步、測試 Windows 專用路徑、Continue agent 引用。基準：main `4cbda82`（PR #64 合併後）。

## 失敗清單與根因分類

| Workflow | 狀態 | 根因分類 | 說明 |
| --- | --- | --- | --- |
| Deploy MCP Server（`.github/workflows/deploy.yml`，唯一 workflow） | push main 自動觸發、持續失敗 | 1. lockfile/manifest 不同步（現行主因） | PR #64 在 `package.json` 加入 `@modelcontextprotocol/sdk: 1.32.2`，但 `package-lock.json` 的 root dependencies 與 `node_modules/@modelcontextprotocol/sdk` 條目皆缺，`npm ci` 必定以 EUSAGE 失敗。SDK 1.32.2 另需 express ^5.2.1（根目錄為 ^4.18.2，解析 4.21.2）、zod ^3.25 \|\| ^4.0（lock 已解析 3.25.76，符合），重生 lockfile 時會產生巢狀相依，須以 npm 實際解析為準，不可手寫。 |
| 同上 | 同上 | 2. 部署金鑰未就緒（待使用者） | SSH secrets（`SSH_PRIVATE_KEY` / `SERVER_IP` / `SERVER_USER`，`SERVER_PATH` 選填）與伺服器端設定未確認；workflow 本體修復版在 `docs/ci/deploy-workflow-proposed.md`，因 Muse GitHub App 無 `workflows` 權限（403），須使用者以 GitHub 網頁編輯器整份貼上。現行 workflow 另有已知 bug：SSH heredoc 內 `${SERVER_PATH}` 未定義、伺服器端 `npm ci --production` 後 `npm run build`（vite 為 devDependency）必失敗、push 自動觸發造成每次合併寄失敗信。提案版已修上述各項並改手動觸發 + secrets preflight。 |

## 已查證無問題（四類根因對照）

- **工作流呼叫不存在的 npm script**：無。workflow 僅呼叫 `npm run build` 與 `npm test`，根目錄 `package.json` 皆有定義（`build: vite build`、`test: jest --coverage`）。`packages/meta-model/package.json` 的 `test` / `typecheck` 未被任何 workflow 呼叫（其 engines 為 Node >=22.6，workflow 為 Node 20，若日後納入 CI 須留意）。
- **測試引用 Windows 專用路徑**：無。10 個測試檔（根目錄 server/tag-server、src 6 個、packages/meta-model 2 個）未發現 `X:\` 或 UNC 路徑；命中皆為 `https://` 誤判。
- **已下架 Continue agent**：無引用。`.github/` 與全 repo 無 `continue.dev` / `.continue` 設定；workflow 內的 `continue-on-error: true` 為 Actions 語法，與 Continue agent 無關。
- **Code Scanning / CodeQL**：無對應 workflow；`docs/wiki/OPTIMIZATION_SUMMARY.md` 提及 CodeQL scan completed 屬文件敘述，非現行 CI。若日後啟用私有 repo Code Scanning 需 GitHub Advanced Security 授權，不得以跳過檢查假裝成功。

## 本 PR 內容

- 新增 `scripts/check-lockfile-sync.mjs`：零相依檢查 `package.json` 與 `package-lock.json` 是否同步，不同步時 exit 1 並列出差異，防 PR #64 型態再發。建議日後在 workflow 的 Install 前加一步 `node scripts/check-lockfile-sync.mjs`（workflow 本體待使用者貼上時一併加入）。
- 本盤點文件；`docs/ci/deploy-workflow-proposed.md` 加註現行 lockfile 阻擋。

## 待使用者（不得以跳過檢查代替）

1. **重生 lockfile**：在本機或核准的環境執行 `npm install --package-lock-only --ignore-scripts`（或完整 `npm install`），確認 diff 後提交至本分支或新 PR；再跑 `node scripts/check-lockfile-sync.mjs` 與 mcp 相關測試確認 SDK 1.32.2 相容。在此之前 `npm ci` 仍失敗，Deploy 不可能成功。
2. **貼上 workflow**：以 GitHub 網頁編輯器將 `docs/ci/deploy-workflow-proposed.md` 的 YAML 整份取代 `.github/workflows/deploy.yml`。
3. **設定部署 secrets 與伺服器**：`SSH_PRIVATE_KEY` / `SERVER_IP` / `SERVER_USER`（名稱如上，值不經對話傳遞）、deploy 使用者公鑰、伺服器 checkout 目錄、Node 20、`mcp-server` systemd unit 權限。
4. 上述就緒後，Actions 手動 Run workflow 驗證；成功後再決定是否加回 push 觸發。
