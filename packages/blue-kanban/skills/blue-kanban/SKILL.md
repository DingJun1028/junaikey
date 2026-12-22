---
name: blue-kanban
version: 0.1.0-junaikey.1
description: Blue 看板（JunAiKey 適配）：workspace/record/list 讀寫與 Board 檢視，寫入逐項核准。
---

# Blue 看板（blue-kanban）

全面運用 Blue（Blue.app，舊稱 Blue.cc）於系統的技能。連接器細節見 `~/workspace/custom-connectors/custom.blue/CONNECTOR.md`。

## 何時用
- Omniesggo 派工看板：ROOT｜根源佐證 / CORE｜核心派工 / PEAK｜查驗高峰 / ENTROPY｜熵減待修復 四欄（Board 以 List Select 欄分欄，拖卡=改欄位值）。
- 商情 HIGH、法規期限、entropy 異常、報告書進度需要協作派工面時。
- JunAiKey 核准門待辦的可視化（Twos=個人捕捉，Blue=團隊看板，Supabase=SSOT，三者不互取代）。

## 流程
1. 先讀：`blue.py workspaces` 換 workspace/list id，永不猜 id。
2. 建卡：標題含來源座標（如 API-INT-23、hash 前綴），duedAt 設期限，tags 標 esg/法規/商情；逐項核准後 `--write`。
3. 移欄=改 List 值；ENTROPY 欄卡片修復後移回 CORE 並附佐證連結，不直接刪。
4. 刪卡/刪欄：逐項核准 + `--confirm-delete`；鎖定/WIP 欄寫入失敗先讀回確認，不重複建卡。
5. 429 立停；錯誤看 `errors[].extensions.code`。

## 邊界
- 金鑰安全卡注入，PAT 權限同本人，季輪換；不寫密鑰/證件/財務入卡。
- live 已驗證（2026-12-18，org esgsunshine，32 workspaces，沙箱卡已建）；寫入仍逐項核准。
- Blue 取代 Aitable（DingJun 2026-12-18 裁決）；既有 Aitable 整合盤點後退役、不直接刪。
- 四欄正式板備妥未寫入：`blue.py board-plan` 看步驟，落點 A 專板（建議）/B ESG GO/C 自動化專區待裁決，文件 `workspace/your_files/blue-sandbox/Blue四欄正式板備妥-2026-12-18.md`。
