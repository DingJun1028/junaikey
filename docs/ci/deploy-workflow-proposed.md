# Deploy MCP Server workflow（提案版，待套用）

> ⚠️ 2026-12-12 更新：PR #64 在 package.json 宣告 `@modelcontextprotocol/sdk` 1.32.2，但 package-lock.json 未同步，現行 main 的 `npm ci` 必定失敗（EUSAGE）。
> 套用本提案 workflow 前，須先重生並提交 lockfile（見 docs/ci/actions-audit-2026-12-12.md），否則 Install Dependencies 仍會失敗，與 secrets 是否就緒無關。


> Muse GitHub App 無 `workflows` 權限，無法直接修改 `.github/workflows/deploy.yml`（403）。
> 請在 GitHub 網頁編輯器開啟 `.github/workflows/deploy.yml`，以下方內容整份取代後 commit 到 `fix/deploy-workflow` 分支（或 main）。
> 變更重點：改手動觸發、secrets preflight、移除 TODO debug step、concurrency/permissions/timeout、修 SSH heredoc `${SERVER_PATH}` 未定義、修伺服器 `npm ci --production` 後 vite build 必失敗。

```yaml
name: Deploy MCP Server

# 手動觸發為主：SSH secrets / 伺服器未就緒前，push main 不再自動部署，
# 避免每次合併都產生一封失敗通知。secrets 設定完成且手動部署驗證成功後，
# 可再加回：
#   push:
#     branches: [main]
on:
  workflow_dispatch:
    inputs:
      environment:
        description: 'Deployment environment'
        required: false
        default: 'production'
        type: choice
        options:
          - production
          - staging

permissions:
  contents: read

concurrency:
  group: deploy-${{ inputs.environment || 'production' }}
  cancel-in-progress: false

jobs:
  deploy:
    name: Deploy to Server
    runs-on: ubuntu-latest
    timeout-minutes: 15
    environment:
      name: ${{ inputs.environment || 'production' }}

    steps:
      # 先驗證 secrets 是否齊全（只檢查名稱是否存在，不輸出值），
      # 缺漏時立即失敗並指出缺哪個，不浪費 install/build 時間。
      - name: 🔐 Verify required secrets are configured
        env:
          SSH_PRIVATE_KEY: ${{ secrets.SSH_PRIVATE_KEY }}
          SERVER_IP: ${{ secrets.SERVER_IP }}
          SERVER_USER: ${{ secrets.SERVER_USER }}
        run: |
          missing=""
          [ -z "$SSH_PRIVATE_KEY" ] && missing="$missing SSH_PRIVATE_KEY"
          [ -z "$SERVER_IP" ] && missing="$missing SERVER_IP"
          [ -z "$SERVER_USER" ] && missing="$missing SERVER_USER"
          if [ -n "$missing" ]; then
            echo "::error::Missing required secrets:$missing"
            echo "Set them in Settings > Secrets and variables > Actions"
            echo "(or in the '${{ inputs.environment || 'production' }}' environment)."
            echo "SERVER_PATH is optional and defaults to /opt/junaikey."
            exit 1
          fi
          echo "All required secrets are configured."

      - name: 🚀 Checkout Repository
        uses: actions/checkout@v4

      - name: 🔧 Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - name: 📦 Install Dependencies
        run: npm ci --prefer-offline --no-audit

      - name: 🏗️ Build Project
        run: npm run build

      - name: 🔑 Setup SSH Key
        env:
          SSH_PRIVATE_KEY: ${{ secrets.SSH_PRIVATE_KEY }}
          SERVER_IP: ${{ secrets.SERVER_IP }}
        run: |
          mkdir -p ~/.ssh
          chmod 700 ~/.ssh
          printf '%s\n' "$SSH_PRIVATE_KEY" > ~/.ssh/deploy_key
          chmod 600 ~/.ssh/deploy_key
          ssh-keyscan -H "$SERVER_IP" >> ~/.ssh/known_hosts

      - name: 🚢 Deploy to Server
        env:
          SERVER_IP: ${{ secrets.SERVER_IP }}
          SERVER_USER: ${{ secrets.SERVER_USER }}
          SERVER_PATH: ${{ secrets.SERVER_PATH || '/opt/junaikey' }}
        run: |
          # SERVER_PATH 以環境變數形式傳入遠端，避免 heredoc 引號
          # ('ENDSSH') 造成 ${SERVER_PATH} 在遠端未定義而 cd 到家目錄。
          ssh -i ~/.ssh/deploy_key -o BatchMode=yes -o ConnectTimeout=15 \
            "${SERVER_USER}@${SERVER_IP}" \
            "SERVER_PATH='${SERVER_PATH}' bash -s" << 'ENDSSH'
            set -euo pipefail
            echo "📍 Navigating to deployment directory: $SERVER_PATH"
            cd "$SERVER_PATH"

            echo "🔄 Pulling latest changes from main branch..."
            git fetch origin
            git reset --hard origin/main

            echo "📦 Installing/updating dependencies..."
            # build 需要 devDependencies（vite），不可用 --production/--omit=dev
            npm ci --prefer-offline --no-audit

            echo "🏗️ Building project..."
            npm run build

            echo "🔄 Restarting MCP Server service..."
            sudo systemctl restart mcp-server

            echo "✅ Checking service status..."
            sudo systemctl status mcp-server --no-pager || true

            echo "🎉 Deployment completed successfully!"
          ENDSSH

      - name: 🧹 Cleanup SSH Key
        if: always()
        run: rm -f ~/.ssh/deploy_key

  notify:
    name: Send Notification
    needs: deploy
    runs-on: ubuntu-latest
    timeout-minutes: 5
    if: always()

    steps:
      - name: 📢 Notify Deployment Status
        run: |
          if [ "${{ needs.deploy.result }}" == "success" ]; then
            echo "✅ Deployment notification: SUCCESS"
          else
            echo "❌ Deployment notification: FAILED"
          fi
```
