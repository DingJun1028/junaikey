---
name: funnow_booking
version: 0.1.0-junaikey.1
description: FunNow 即時預訂（無公開 API，官方網站瀏覽器路徑）：搜尋/比價，預訂付款逐項核准。
---

# FunNow 即時預訂

- 先確認事實。FunNow 無公開消費者 CLI/API，不要捏造端點、不用 cookie 或 App 內部 API。連接層是官方網站瀏覽器路徑，台灣站 funnow.com.tw、全球站 myfunnow.com。
- 連接器文件在 `~/workspace/custom-connectors/custom.funnow/CONNECTOR.md`，本地助手為 `~/workspace/custom-connectors/custom.funnow/bin/funnow.py`。

## 流程

- 先收齊需求：品類、地點、日期時間、人數、預算。缺項只問缺的，不重問已知。

```bash
python3 ~/workspace/custom-connectors/custom.funnow/bin/funnow.py brief --category 餐廳 --area 台北 --when "2026-12-15 19:00" --party 2 --budget 2000
```

- 瀏覽器開官方站搜尋即時空位、價格、評分、折扣與取消條款。搜尋摘要不作即時保證，呈現時註明查證時間。
- 候選整理成比價表，附官方預訂連結，推薦一句話說明理由。

```bash
python3 ~/workspace/custom-connectors/custom.funnow/bin/funnow.py compare <candidates.json>
```

- 預訂與付款逐項核准：呈現店家、方案、時段、人數、總額、取消與退款條款，DingJun 明確同意才送出。不加購、不訂閱、不刷未核准金額。
- 登入走 Secure Vault 安全卡。密碼、token、cookie 不進對話、文件或程式。
- 取消與改期先讀訂單與條款、呈現費用等核准。送出結果不明時先查訂單狀態，不重複送出。
- Muse 台灣原生 FunNow 整合上線後，優先改用原生路徑並更新本技能。
