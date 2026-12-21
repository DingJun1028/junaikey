---
name: muselink-dispatch
version: 0.7.0-junaikey.1
description: MuseLink 本機代理派工模式適配：Muse 規劃、本機編碼代理在隔離 worktree 執行、Git diff 客觀審查、逐項核准才合併。派工給 Codex/Claude Code/Cursor/Antigravity 或評估 MuseLink 時使用。
---

# MuseLink 派工模式（JunAiKey 適配）

來源查證（2026-12-18）：Aenvo/MuseLink，MIT，Tauri 2（Rust+TS）桌面應用，
v0.7.0（2026-12-17）新增本機編碼代理雙向協作（Beta）。第三方開源，
非 Meta 官方產品；「官方連接器」指經 Muse 自訂連接器通道接入。
本技能只適配其派工模式，**不安裝 MuseLink 本體、不給帳號、不碰登入**；
安裝本機軟體需 DingJun 逐項核准並親手完成。

## 查證事實（README/CHANGELOG）
- 本機代理協作：受控待領箱 + 僅 127.0.0.1 的本機 MCP，派工給
  Claude Code / Codex / Antigravity / Cursor；任務空間、DAG 相依畫布
  + 級聯熔斷、隔離 Git worktree、客觀 diff 審閱、方案確認/追問、
  中途換代理接手、≤10 MiB 雙向檔案交接、反向交接核准前對 Muse 不可見。
- 安全宣稱：不存 Muse 帳號/密碼/session、不模擬登入、不用非官方 API；
  無作者中繼伺服器/遙測；流量經使用者選的 Tailscale/Cloudflare 加密通道；
  每 Muse 獨立 token（磁碟只存 SHA-256）、資料夾樹範圍、命令執行預設關、
  寫受限沙箱、三檔核准、限時免核准僅記憶體、遠端核准台獨立 PIN 與
  token 隔離（防 prompt injection 自核）。
- 風險註記：執行檔未商業簽名（Windows 未知發行者、macOS ad-hoc 簽名
  未公證）；Funnel 為公開可達（token 認證），Serve 才是 tailnet 內；
  Worker 身份自報未驗證，驗收以獨立採集 Git 差集為準；
  預設授權可選全部固定磁碟，須主動收窄。

## 與 JunAiKey / peer-bridge 重疊
| 能力 | peer-bridge（junaikey #91） | MuseLink v0.7.0 | 判定 |
|---|---|---|---|
| 本機多代理交辦 | delegate/cross-review/fanout 提案 | 待領箱+MCP 派工 | 重疊，MuseLink 有實際執行層 |
| 跨廠互審 | 必須跨廠、作者不得自批 | diff 審閱、換代理接手 | 互補：互審規則用 peer-bridge |
| 隔離執行 | argv 計畫不 spawn | 隔離 worktree 實跑 | MuseLink 補執行層 |
| 核准 | 逐項、綁雜湊、單次、1h | 三檔核准、限時免核准 | JunAiKey 更嚴：不用限時免核准 |
| 相依/熔斷 | loop guard | DAG+級聯熔斷 | 借用模式 |
| 檔案交接 | verifyArtifacts | ≤10MiB 雙向、反向核准前不可見 | 借用模式 |

## 適配規則（不裝本體也能用）
1. 派工分工：Muse 規劃與驗收，本機代理只在隔離 worktree/分支寫程式；
   主工作樹不直接改。
2. 驗收證據：以獨立採集的 Git diff 為準，不採信代理自報身份/自述完成；
   diff 未審不合併，合併逐項核准（綁 commit 雜湊）。
3. 相依與熔斷：多任務先畫相依，上游失敗即熔斷下游，不連鎖執行；
   中途換代理須交接上下文+工作樹狀態並記錄。
4. 追問通道：代理中途提問回 Muse 轉 DingJun，手機回覆後才續行；
   方案未確認不開工。
5. 反向交接：本機代理交回的工作，DingJun 核准前不視為交付、
   不自動合併/發布。
6. 權限最小化：token/資料夾逐項授權、命令執行預設關、高風險 exact「GO」；
   不用限時免核准、不開公開 Funnel（優先 tailnet 內或不連）。
7. 密鑰邊界：不給帳號密碼/session；token 只進安全保管、只登記 metadata；
   本機代理沿用既有登入，不經對話傳遞。

## Available connectors

- [MuseLink](~/workspace/custom-connectors/custom.muselink/CONNECTOR.md)：自訂連接器文件與離線助手（派工提案綁雜湊、安裝檢查清單），不安裝本體、不給帳號、不接觸 session。

## 若未來核准安裝本體
- 先審 release 簽名/SHA256SUMS、收窄授權資料夾（不選全部磁碟）、
  選 Serve（tailnet 內）而非 Funnel、命令執行保持關閉起步、
  關閉限時免核准、token 逐裝置獨立可撤銷。
- 安裝與登入由 DingJun 親手，逐項核准；未核准前本技能僅模式適配。
