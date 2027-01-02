# aitable-records

AITable（Aitable.ai）datasheet 記錄讀寫技能包。

## 內容

- `skills/aitable-records/SKILL.md`：定位、憑證、讀寫、型別對映、錯誤語義、安全規則、首次驗證流程。
- `skills/aitable-records/scripts/aitable.py`：僅標準庫的 CLI（nodes／fields／list／create／update／delete／self-test），寫入預設 dry-run、刪除需 `--yes`、批次自動切塊、429 與 5xx 退避重試。
- `skills/aitable-records/references/api-notes.md`：端點表、回應信封、已知坑。

## 憑證

只從環境變數讀：`AITABLE_API_TOKEN`（或 `AITABLE_API_KEY`）、`AITABLE_SPACE_ID`（可省）、`AITABLE_BASE_URL`（預設 https://aitable.ai）。金鑰不進 repo。

## 與既有程式碼的關係

`src/omni-cosmic-universe/AITableService.ts` 與 `AITableIntegration.tsx` 是前端展示用的整合層（記憶體 mock，未接真 API）。本技能包走真 REST，兩者互補：UI 示範用前者，代理操作資料用後者。

## 來源

AITable 官方 API 文件（developers.aitable.ai，2027-01-02 讀取）：base `https://aitable.ai`、`/fusion/v1/spaces/{spaceId}/nodes`、`/fusion/v1/datasheets/{dstId}/fields`、`/fusion/v1/datasheets/{dstId}/records`（GET／POST／PATCH／DELETE），Bearer 認證。
