# CLIProxyAPI 深度集合運用（2026-12-18 最高實踐決）

來源：`router-for-me/CLIProxyAPI`（MIT，Go，查證 main `4bcc50d`）。
判定不變：**不安裝本體、不給帳號、不碰 session/OAuth、多帳號池禁用**；
深度集合只把安全子集優先安裝運用，模型呼叫仍走既有官方連接器。

## 優先序
1. 官方連接器直連（Gemini / Meta Model）。
2. 別名註冊表路由決策（`src/deep-integration.ts`：`ALIAS_REGISTRY` / `decide`）。
3. 本機閘道（未逐項核准不裝；範本 `configTemplate()` 只綁 `127.0.0.1`、
   client/management key 分離、無真金鑰、`/v8/management` 為準）。

## 決策規則
- 萬能分工水位：50 正常、80 警示、90 停新工、429 硬停、exhausted 停新工。
- fallback 只在已核准官方供應商之間、且需逐項核准；不換帳號規避額度。
- 稽核只記 alias/provider/model/quota_state/decision 雜湊，不記 prompt/憑證。
- 密鑰/session/帳號池字樣一律拒絕（`assertSafe`）；`selftest()` 驗證。

## 邊界
- 訂閱 OAuth 包裝、多帳號 round-robin、公開/LAN 共享、贊助商中繼、
  未審二進位執行：一律不做。
- 安裝本體需 DingJun 逐項核准並親手完成；核准後仍禁用訂閱 OAuth／
  多帳號池，除非另行裁決並記錄風險承擔。
