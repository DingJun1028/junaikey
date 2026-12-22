---
name: shufflekit_cards
version: 0.1.0-junaikey.1
description: ShuffleKit 卡牌管理（無公開 API，CSV/JSON/Sheets 匯入匯出）：驗證與正典檢查。
---

# ShuffleKit 卡牌管理

- 先確認事實。ShuffleKit 無公開 CLI/API，不要捏造端點。連接層是官方 CSV/JSON/Google Sheets 匯入匯出，網站操作走瀏覽器並等 DingJun 核准。

- 連接器文件在 `~/workspace/custom-connectors/custom.shufflekit/CONNECTOR.md`，本地助手為 `~/workspace/custom-connectors/custom.shufflekit/bin/shufflekit.py`。

## 流程

- 以 repo 卡池為正典來源產生匯入檔，不在 ShuffleKit 內改數值後反向覆蓋 repo。ShuffleKit 是排版與印刷層。

- 匯入前先驗證。必填欄、Unique_ID 唯一、單檔 2,000 列上限、正典用字（主堡、奉獻、JunAiKey、萬能元鑰核心、封緘 Seal）。

```bash
python3 ~/workspace/custom-connectors/custom.shufflekit/bin/shufflekit.py validate <file.csv>
```

- 跨池同編號（24 個 Card_ID 重複）時用 Unique_ID 比對，或分池匯入 124 與 68。不要只用 Card_ID。

- 更新既有專案時重新匯入同一檔，ShuffleKit 會原地更新並列出變更，核對後才儲存。匯入前先用 diff 預覽本機差異。

```bash
python3 ~/workspace/custom-connectors/custom.shufflekit/bin/shufflekit.py diff <old.csv> <new.csv>
```

- Google Sheets 路線適合協作編輯。分享連結或發布為 CSV 後貼入，Sync 重讀。ShuffleKit 不登入 Google 帳號。

- 匯出回 CSV/JSON 前清除篩選，匯出只含可見列。匯出檔進 git 版控，作為往返校驗。

- Artwork 欄填卡面圖檔名，匯入後依欄名配圖。圖片只等比例縮放與裁切，不變形、不遮字。

## 方案與限制

- 免費方案卡數上限 120 張為 Feed 資訊，未複核。124 池匯入前先確認上限，必要時分池。

- Hobby 年繳每月 4 美元、今日收取 48 美元。DingJun 已指示不刷，未經重新核准不訂閱、不付款。

- 登入用 Google。Email/Password 曾被拒，不要重送被拒憑證。
