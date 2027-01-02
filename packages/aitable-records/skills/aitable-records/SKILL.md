---
name: aitable-records
version: 0.1.0-junaikey.1
description: 透過 AITable（Aitable.ai）官方 REST API 讀寫 datasheet 記錄，含 space 節點定位、欄位型別對映、分頁與批次上限、錯誤語義與安全寫入流程。
---

# AITable 記錄讀寫

## 使用時機

需要在 Aitable.ai 的 datasheet 上查詢、新增、更新或刪除記錄時使用。改結構（欄位、視圖）不在本技能範圍，走 UI 或另一支 API 另案處理。

## 憑證與設定（只用環境變數，不落檔）

| 變數 | 用途 |
| --- | --- |
| `AITABLE_API_TOKEN`（或 `AITABLE_API_KEY`） | Bearer 權杖，必填 |
| `AITABLE_SPACE_ID` | 預設 space，`spc...` 開頭，可省 |
| `AITABLE_BASE_URL` | 預設 `https://aitable.ai`，私有部署才改 |

權杖不得寫進程式、commit、日誌或回覆。腳本只在標頭使用，錯誤訊息不含權杖內容。

## 定位物件

1. 取 space 清單：`aitable.py nodes --space spcXXXX [--type Datasheet]`，回傳節點含 `id`（`dst...`）與 `name`。
2. 取欄位：`aitable.py fields --datasheet dstXXXX --field-key name`，先確認欄位名稱與型別再寫入。
3. `fieldKey` 決定 payload 用欄位名還是欄位 id：`name`（預設）或 `id`。同一次操作要一致，否則寫入靜默落空。

## 讀取

```
aitable.py list --datasheet dstXXXX [--view viwXXXX] [--filter '{狀態}="進行中"'] \
  [--sort '[{"field":"建立時間","order":"desc"}]'] [--fields 名稱,狀態] \
  [--page-size 100 --page 1] [--all] [--cell-format json|string]
```

- `cellFormat` 預設 `json`（結構化）；`string` 只得顯示字串，後續比對會失真。
- 自動翻頁用 `--all`，內建 200 頁上限，避免無限迴圈。
- 回應信封：`success`、`code`、`message`、`data.total`、`data.records[].recordId`、`fields`。

## 寫入（一律先 dry-run）

新增：`aitable.py create --datasheet dstXXXX --records payload.json [--dry-run]`
```json
{"records": [{"fields": {"名稱": "範例", "狀態": "待處理", "金額": 1200}}]}
```

更新（每筆必帶 `recordId`）：`aitable.py update --datasheet dstXXXX --records patch.json`
```json
{"records": [{"recordId": "recXXXX", "fields": {"狀態": "完成"}}]}
```

刪除（預設只演練，加 `--yes` 才執行）：`aitable.py delete --datasheet dstXXXX --ids recA,recB [--yes]`

批次上限 10 筆／請求（`--batch` 可調但不得超過），腳本自動切塊。

## 欄位型別對映

- 文字（SingleText／Text）：字串。
- 數字（Number／Currency／Rating）：數值，不要帶單位字串。
- 日期（DateTime）：毫秒時間戳或文件允許的日期字串，寫前先用 `fields` 確認格式。
- 單選（SingleSelect）：選項字串；多選（MultiSelect）：字串陣列。
- 勾選（Checkbox）：布林。
- 成員（Member）：成員物件陣列，需 id，不能只給名字。
- 附件（Attachment）：物件陣列（`name`、`size`、`mimeType`、`token` 或 `url`），不是純網址字串。
- 公式（Formula／Lookup）：唯讀，寫入會被忽略或報錯。

## 錯誤語義

- HTTP 401／403：權杖失效或無該 space 權限，不是資料問題。
- 404：datasheet id 錯或不在該 space。
- `success:false` 帶 `code` 與 `message`：以上游訊息為準，不自行改寫成通用錯誤。
- 429／5xx：腳本以 1.5s、3s 退避重試兩次；仍失敗即停，不無限重送。
- 寫入回 `records` 少於送出筆數：代表部分失敗，要以回傳的 recordId 清單核對，不可假設全部成功。

## 安全規則

- 任何寫入先 `--dry-run` 看 payload，再實際送。
- 刪除一定先演練、確認 recordId 清單與筆數，再 `--yes`。
- 不以 `--filter` 空條件搭配刪除（本腳本也要求顯式 ids）。
- 不把權杖、space 權限細節貼進回覆或記憶。

## 驗證步驟（新環境第一次接）

1. `aitable.py nodes --space ...` 取到 datasheet id。
2. `aitable.py fields --datasheet ...` 核對欄位名稱。
3. `aitable.py list --datasheet ... --page-size 3` 讀三筆。
4. `aitable.py create --datasheet ... --records x.json --dry-run`。
5. 實寫一筆 → 以 `--filter` 讀回 → 確認後再批次。
