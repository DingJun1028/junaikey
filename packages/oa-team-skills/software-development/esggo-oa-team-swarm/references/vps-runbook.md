# VPS Runbook

## Access（通用辦法，不記錄具體主機）

- SSH 目標一律走本機 SSH config alias：`ssh <VPS_SSH_ALIAS>`；alias 對應的主機位址、使用者與金鑰只存本機 config／密鑰庫，不寫入文件。
- 操作前查證：先以雲端供應商主控台或既有 SSH config 確認目標主機身分與位址，再連線；文件中的舊位址一律視為不可信，不得照抄。
- 健康檢查走 `https://<APP_DOMAIN>/api/health` 佔位，實際域名由部署環境變數注入。
- Deploy path: `/opt/esggo`

## Recovery checks

```bash
sudo systemctl status nginx
docker ps
docker compose -f /opt/esggo/vps/docker-compose.yml ps
curl -I http://localhost:3000
curl -I http://localhost:8642
curl -I http://localhost:8000
```

## Docker rebuild pattern

```bash
cd /opt/esggo
docker compose -f vps/docker-compose.yml build --no-cache
docker compose -f vps/docker-compose.yml up -d
docker exec esggo-core which curl
```

## Environment files

- Runtime env file: `/opt/esggo/vps/.env`
- Required keys: `DATABASE_URL`, `GATEWAY_API_KEY`, `SUPABASE_DB_URL` via GitHub Secret sync
- `DATABASE_URL` must use Supabase session pooler IPv4 endpoint
- Never commit `.env` or `.env.local`

## DNS/Nginx update sequence（通用辦法）

1. 主機位址變更時，先在供應商主控台確認新位址，再更新 DNS A record 指向新位址（值不寫入文件）。
2. 搜尋並更新本機 scripts/docs 中任何硬編碼舊位址，改為 SSH alias／環境變數佔位。
3. On VPS: 更新 nginx site configs 後 `sudo nginx -t && sudo systemctl reload nginx`。
4. 若供應商提供保留固定公開位址的功能，於主控台綁定，避免 stop/start 後位址漂移。

## Handoff rule

If SSH execution is unavailable from this environment, give the user one command and one expected output shape.
Do not repeat generic SSH instruction menus.