# Keenable

- `custom.keenable` 連接 Keenable API（`api.keenable.ai`，`X-API-Key: keen_…` header）。免費層：每組織每月 100,000 次（search＋fetch 合計共用）、10 RPS；不綁卡、不開自動儲值、不得計費。
- 狀態：**已註冊連通**（2026-12-23 下午 Asia/Taipei，稽核報告 `~/workspace/proactivity/keenable-audit-2026-12-23/`）：免費 100,000 次/月（search＋fetch 合計）、未綁卡、自動儲值關閉；key 經安全卡入庫（provider `keenable`、host `api.keenable.ai`、api_key header `X-API-Key`），值不進聊天/檔案；verify 與 search＋fetch 各一次通過。
- Helper：`python3 ~/workspace/custom-connectors/custom.keenable/bin/keenable.py usage|verify|search <query>|fetch <https-url>`，金鑰永不印出，surrogate 注入。
- 護欄：本機月計數達 90,000（90%）硬停；402/429 硬停不換帳號、不重試繞過；疑似個資/密鑰樣式拒送。
- 隱私代價：Keenable 預設全記錄查詢/URL/prompt/結果/IP/UA，無固定保存期限，ToS 授予 User Content 永久授權。禁送個資、密鑰、未公開專案內容、敏感文件；查詢先假名化。定位為公開查詢輔助搜索，結果回原站核對，不作唯一信源；API Output 限內部使用、禁轉售/再包裝。
- 相關技能：`~/workspace/custom-skills/keenable-search/SKILL.md`
