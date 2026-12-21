---
name: altare_free_deploy
version: 0.1.0-junaikey.1
description: Altare Always Free 建置與部署（JunAiKey 適配）：額度查核、超額防護、核准邊界。
---

# Altare Always Free 建置

## 適用

- DingJun 指定以 Altare（docs.altare.gg）Always Free 建置／部署專案時。

## 流程

1. 先查官方文件現行額度（Plans／Resources），標明文件間數字不一致，以 console 實際額度為準。
2. 專案分級：公開靜態站／鏡像／原型可上免費層；敏感資料、客戶資料、密鑰不上。
3. 額度預算表：memory／CPU／disk／servers／U3／KV／DB／Functions 逐項對額度，留 30% 餘裕。
4. 超額防護：不綁卡、設 spend cap（U3 Storage Settings）、關自動 snapshot／extra ports 等 bolts 付費項，cron 不密於 5 分鐘。
5. 安裝 altr CLI 前先下載 install.sh 審閱，不直接 curl|sh；登入與建資源逐項核准，token 只進 Secure Vault。
6. 部署後回讀驗證：公開 URL、額度用量、備份／snapshot 狀態；誠實標示無 SLA、Email／AI 不含。

## 禁止

- 未核准建帳號、登入、付費、綁卡、綁網域。
- 把免費層當生產唯一備援；重要服務保留 GitHub Pages／Supabase 等既有正典部署，Altare 作鏡像／實驗。
