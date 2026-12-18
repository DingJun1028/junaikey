# CLIProxyAPI 連接器啟動狀態（2026-12-18）

- 連接器 `custom.cliproxyapi` 安全子集已啟動：2026-12-18T20:34:56+08:00（Asia/Taipei）
- 健康檢查：`healthy`，安全檢查 5/5 PASS；`selftest` PASS（本機離線助手實測）
- 邊界不放寬：不安裝訂閱 OAuth 本體、不給帳號、不碰 session、不做多帳號池、連接器不連網
- 模型呼叫仍走既有官方連接器；429 硬停，不換帳號規避
- 本機狀態機：`activate`／`health`／`deactivate`，只寫本機 `state.json`（無密鑰）
- 程式常數：`src/connector-state.ts`（`CONNECTOR_ACTIVATION`／`assertActivationSafe`）
- 未安裝上游本體；安裝需逐項核准並親手完成，核准後仍只綁 127.0.0.1
