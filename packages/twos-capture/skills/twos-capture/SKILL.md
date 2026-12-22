---
name: twos-capture
version: 0.1.0-junaikey.1
description: Get Twos 快速捕捉與清單管理：Today 待辦、搜尋、標籤、提醒、markdown 批次寫入，整合 JunAiKey 核准門與 Omniesggo 商情派工。使用者提到 Twos、記到清單、今日待辦時使用。
---

# Twos 捕捉（JunAiKey 適配）

查證官方文件：REST API v1（https://www.twosapp.com/developers）、
Bearer 個人 key、五 scopes、1,000 req/hr；MCP `https://www.twosapp.com/mcp`
30 tools + 6 templates（https://www.twosapp.com/mcp-setup，2026-12-20 完全集成裁決）。
連接器 `custom.twos`（安全卡已注入、live 唯讀 200 已驗證），
helper `~/workspace/custom-connectors/custom.twos/bin/twos.py`。
Muse 內正典 = REST helper（與 MCP tools 1:1，保留 --write/--confirm-delete 護環）；
外部 MCP client 優先 OAuth 唯讀三 scopes（read:lists/read:things/search），
client ID/secret 留空，DingJun 親自登入核准；Bearer 範本見
workspace/your_files/twos-mcp/mcp-config-template.json（佔位符，勿填真 key 進文件）。

## 使用流程
1. 讀：`lists` / `today` / `search <詞>` / `tags` / `reminders` 直接執行。
2. 找 id：先 `search` 換 id，永不猜 id；日清單走 `today`。
3. 寫：先向 DingJun 確認內容與目標清單，核准後加 `--write`；多筆用
   `markdown` 一次寫入（`- [ ]` 待辦、`##` 標題、縮排巢狀）。
4. 完成：`complete <id> --write`；刪除逐項核准 + `--confirm-delete`。
5. 失敗先讀回再重試；429 停並回報 Retry-After。

## 系統對應
- 核准門：待 DingJun 裁決事項寫 Today todo，完成勾除。
- Omniesggo：商情/法規/查驗期限寫專屬清單 + reminder；SSOT 仍 Supabase。
- 晨間簡報：讀 Today + reminders 併入彙總。

## 邊界
- 金鑰只經安全卡，絕不索取明文；不寫密鑰/證件/財務明細進 Twos。
- 寫入即真實變更、無背景同步；富格式不完整 round-trip。
- 401=key 撤銷/連接移除、403=缺 scope；先查再談重連，不索取明文 key。
