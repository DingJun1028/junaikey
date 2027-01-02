---
name: edge_origin_triage
version: 0.1.0-junaikey.1
description: 判定 Cloudflare 邊緣 5xx／逾時是 origin 機器故障還是應用層問題，並在不被 anycast DNS 誤導的前提下量測 origin 死活。
---

# 邊緣錯誤與 origin 存活判定

## 使用時機

站台回 5xx 或連線逾時、多個子網域同時失聯、需要分辨「應用層壞掉」與「機器或 tunnel 壞掉」時使用。先取證再修，不以印象命名根因。

## 取證表（同一輪打完，全部記錄碼與耗時）

- apex 網域、www、每一個代理子網域、走 Pages 的網域，各打一次。
- 直接打 origin 公網 IP 的 80 與 443（繞過邊緣），這一格決定勝負。
- 對 origin IP 做 PTR 反解，確認是哪家雲、哪種機型。

## Cloudflare 錯誤碼語義

- 521 origin 拒絕連線；522 origin 連線逾時；523 origin DNS 失敗；524 origin 讀取逾時；525 TLS 握手失敗；530 tunnel 未連線（錯誤頁 1033）。
- 000 是本機連線未成立（15 秒級逾時常見於封包被丟棄），不是站台回錯誤，不要與 5xx 混談。

## 判定規則

- 邊緣 5xx 加上 origin 直連不通，即機器或網路層故障，不屬應用層。此時改程式、重啟 Worker 都是白工。
- apex 522 但走 Pages 的網域 200，代表邊緣與 Pages 正常，問題只在那台 origin。
- www 530 而其餘子網域 000，代表 tunnel 一直掛在 origin 上，origin 消失時一併斷。
- 只有單一子網域紅、其他同源子網域正常，才回頭懷疑該服務本身。

## anycast DNS 陷阱（最容易誤判的一格）

代理開啟時，DNS 的 A 記錄是 Cloudflare anycast（常見 104.21.x／172.67.x），解析結果不是真機器。因此：

- 不要用 DNS 解析結果推論 origin 死活，會得到「origin 活著」的假訊號。
- 要拿真 origin：讀 Cloudflare API 的 DNS 記錄 content，或在設定檔釘住 IP（例：conf/origins.json），機器換手時同步更新。
- 監控腳本讀設定檔優先、DNS 僅為備援，並在輸出標明來源（config 或 dns）。

## tunnel 狀態查法

GET /accounts/{account_id}/cfd_tunnel?is_deleted=false，逐條看 status（healthy／down／inactive）與連線數。down 代表機器不在線或 cloudflared 未啟動；inactive 代表曾建立但未啟用。

## 監控落點（讓下一次不必重推）

- 端點結果要轉可讀 reason（522 轉 origin_timeout、530 轉 tunnel_not_connected 等），只記 ERR 看不出死在哪一層。
- 快照同時記 edge_5xx 與 origin_alive；兩個一起看才定位得出來。
- token 驗證用私有 repo 讀取，不要用 /user（GitHub Actions 的安裝權杖打 /user 回 403，會把可用權杖誤判成無效，私有 repo 全變 404 假紅）。
- 觸發工作流用 REST POST /actions/workflows/{file}/dispatches（成功回 204）；gh workflow run 走 GraphQL，TLS 不穩時直接失敗。

## 處置順序

1. 進雲廠商 Console 看執行個體狀態（停止、免費層回收、網路中斷三種要分清），此步需本人登入，不得代簽。
2. 重建後公網 IP 若變更，同一輪同步 DNS A 記錄與設定檔裡的 origin IP。
3. cloudflared 需在新機重裝並互動式登入一次（tunnel login 無法自動化）。
4. 臨時止血：apex 改指 Pages 專案（已有走 Pages 的子網域可直接照抄設定），先讓首頁不紅燈。

## 回報紀律

- 分「已證實」與「待本人確認」兩段寫；證據不足時明說不確定，不猜。
- 機器未登入前不得宣稱重建完成；tunnel 未連上不得宣稱站台恢復。
- 同一次故障只回報一次根因，重複告警依根因去重。
