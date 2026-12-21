---
name: omni-division
version: 0.1.0-junaikey.1
description: 萬能分工（OmniDivision）：跨 AI PM 制分工、水位 50/80/90 派工、額度筆記、交接格式、探針制。派工多個 AI/子代理或評估成員水位時使用。
---

# 萬能分工（JunAiKey 適配）

來源：DingJun1028/ai-team-system（MIT，head 50d35d1，純文件）；DingJun 命名。
實作：junaikey `packages/omni-division`。

- PM 制：DingJun 只對口 Muse；拆任務、派工、驗收、彙整由 PM 做。
- 分工表先行：專長／限制／負責，寫明誰不做什麼，不派給做不到的人。
- 水位：≤50 綠正常、>50 黃調配、>80 橙降頻、≥90 紅休息交棒；派工優先水位最低；無法查核照實標「待回報」，不編數字、不用舊數字冒充。
- 交接：一任務一文件固定欄位，改原狀態；一任務一執行者；新成員探針制。
- 授權更嚴：合併/刪除/寄送/發布/付款/登入/密鑰/部署逐項核准；不用密語、不裝 Jetpost、不建新儀表板表面。
- 與 peer-bridge（互審）、muselink-dispatch（隔離執行）、Twos/Blue/Obsidian 分工互補不取代。
