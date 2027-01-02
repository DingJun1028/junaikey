# AITable REST 備忘

## 端點

| 方法 | 路徑 | 用途 |
| --- | --- | --- |
| GET | `/fusion/v1/spaces/{spaceId}/nodes` | 列出節點（Datasheet／Folder／Form／Dashboard），取 `dst...` |
| GET | `/fusion/v1/datasheets/{dstId}/fields` | 欄位清單與型別 |
| GET | `/fusion/v1/datasheets/{dstId}/records` | 讀記錄，支援 viewId、fieldKey、cellFormat、pageSize、pageNum、maxRecords、filterByFormula、sort、fields |
| POST | `/fusion/v1/datasheets/{dstId}/records` | 新增，body `{"records":[{"fields":{...}}]}` |
| PATCH | `/fusion/v1/datasheets/{dstId}/records` | 更新，body `{"records":[{"recordId":"rec...","fields":{...}}]}` |
| DELETE | `/fusion/v1/datasheets/{dstId}/records` | 刪除，query `recordIds=recA,recB` |

認證：`Authorization: Bearer {token}`，`Content-Type: application/json`。

## 回應信封

```json
{"success": true, "code": 200, "message": "SUCCESS",
 "data": {"total": 1, "pageSize": 100, "pageNum": 1,
          "records": [{"recordId": "rec...", "createdAt": 1600000000000,
                       "updatedAt": 1600000000000, "fields": {}}]}}
```

## 已知坑

- `fieldKey=name` 與 `fieldKey=id` 不能混用；同一輪讀寫要固定同一種。
- `cellFormat` 預設為 `json`；改成 `string` 會拿到顯示字串，數字與選項都變字串。
- 日期時間以毫秒為單位；帶時區的寫入先用 `fields` 確認欄位設定。
- 成員欄位需成員 id，不接受顯示名。
- 附件欄位要物件（含 token 或 url），純網址字串會被拒。
- 公式與 lookup 欄位唯讀。
- 批次以 10 筆為限，超過請切塊。
- 刪除沒有「整表清空」端點；只能以 recordIds 逐批刪。
- 429 會出現在密集寫入時，退避後重試即可；連續重試仍失敗要停手。
