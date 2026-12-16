# @junaikey/visual-qa — chrome-devtools-mcp 視覺 QA

DingJun「加入」（2026-12-16）：驗收交給 agent——agent 自己截圖逐槽檢查裁切與比例，不必等人工貼圖回報。

## 設定（repo 根 `.mcp.json`）

```json
{"mcpServers":{"chrome-devtools":{"command":"npx","args":["-y","chrome-devtools-mcp@latest","--no-performance-crux","--no-usage-statistics","--isolated"]}}}
```

- `--no-performance-crux`：擋 performance trace URL 送往 Google CrUX API（內部/staging 主機尤其）。`assertCruxBlocked()` 缺此旗標即拒絕啟動，fail-closed。
- `--no-usage-statistics`：關使用統計。`--isolated`：隔離 profile，不碰日常瀏覽資料。
- 需求：Node 20.19+、stable Chrome（官方 README）。工具：`take_screenshot`／`take_snapshot`／`navigate_page`／`list_console_messages` 等。

## 流程

1. `screenshotPlan(slug)`：mobile 450×920 + desktop 1440×900，各全頁＋首屏，agent 以 `take_screenshot` 逐張拍。
2. 逐槽收集 `ImageSlot`（natural/rendered 尺寸、object-fit、是否空白），`visualQaVerdict()` 判定。
3. 規則：圖片只等比例縮放（contain）或裁切（cover）；`fill` 拉伸變形、空白槽、比例偏離 >1%（非 contain/cover）皆 fail；零槽位不算通過——沒驗到不能宣稱完成。
4. 失敗槽逐一定點修正、其餘保留，修後重拍複驗才交付。

## 邊界

- 截圖驗收是證據，不是核准：合併/發布仍逐項等 DingJun 核准。
- 未實跑 Chrome 截圖（本機無瀏覽器驗證環境時明說未驗證）；模組邏輯以測試覆蓋。

測試：`npm test`（tsc + node test）。
