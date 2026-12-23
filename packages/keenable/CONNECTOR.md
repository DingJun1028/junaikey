# Keenable

- `custom.keenable` 連接 Keenable API（host `api.keenable.ai`，api_key header `X-API-Key`；key 值不入文件）。
- 狀態：**已註冊連通**（2026-12-23 下午 Asia/Taipei，稽核報告 `~/workspace/proactivity/keenable-audit-2026-12-23/`）：免費 100,000 次/月（search＋fetch 合計）、未綁卡、自動儲值關閉；key 經安全卡入庫（provider `keenable`、host `api.keenable.ai`、api_key header `X-API-Key`），值不進聊天/檔案；verify 與 search＋fetch 各一次通過。
- Helper（local-only，不隨倉庫散布、fresh checkout 無此檔）：`python3 ~/workspace/custom-connectors/custom.keenable/bin/keenable.py usage|verify|search <query>|fetch <https-url>`，金鑰永不印出，surrogate 注入。取得方式：Muse 環境以 custom connector 註冊 Keenable（key 經安全卡入庫）後 helper 置於上述本機路徑；非 Muse 環境自行註冊取得自己的 key，以環境變數或密鑰管理注入自有 client 呼叫 `https://api.keenable.ai`（`/v1/search`、`/v1/fetch`），並自行實作本檔護欄；helper 依賴 surrogate 注入與本機計數，刻意不入倉。
- 護欄：本機月計數達 90,000（90%）硬停；402/429 硬停不換帳號、不重試繞過；疑似個資/密鑰樣式拒送。
- 隱私代價：Keenable 預設全記錄查詢/URL/prompt/結果/IP/UA，無固定保存期限，ToS 授予 User Content 永久授權。禁送個資、密鑰、未公開專案內容、敏感文件；查詢先假名化。定位為公開查詢輔助搜索，結果回原站核對，不作唯一信源；API Output 限內部使用、禁轉售/再包裝。
- 相關技能：repo 相對路徑 `packages/keenable-search/skills/keenable-search/SKILL.md`（本機正典 `~/workspace/custom-skills/keenable-search/SKILL.md`，local-only）
