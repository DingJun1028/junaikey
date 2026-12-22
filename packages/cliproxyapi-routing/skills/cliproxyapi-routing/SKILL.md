---
name: cliproxyapi-routing
version: 0.1.0-junaikey.1
description: CLIProxyAPI 本機閘道＋免費模組分流（JunAiKey）：本體 v8.1.31 已核准安裝僅綁 127.0.0.1:8317、官方 API 金鑰模式、不得計費免費白名單/最愛/試錯換置、配額感知故障切換。運用 router-for-me/CLIProxyAPI 時使用；不給帳號、不碰 session/OAuth 憑證、禁用訂閱 OAuth/多帳號池。
---

# CLIProxyAPI 路由模式（JunAiKey 適配）

來源查證（2026-12-18）：`router-for-me/CLIProxyAPI`，MIT，Go 代理伺服器，
查證時 main `4bcc50d`。上游把 Antigravity、ChatGPT Codex、Claude Code、
Grok Build、Muse Code、Devin 等 CLI／訂閱帳號，包裝成
OpenAI／Gemini／Claude／Codex 相容 API；支援串流、工具呼叫、多模態、
多帳號 round-robin、OpenAI 相容上游（如 OpenRouter）與 Go SDK。
Management API `/v0/management` 預告 2027-01-01 UTC 退役，遷移 `/v8/management`。

## 稽核判定（2026-12-18 原判定；同日 DingJun 核准安裝本體，見文末現況）

高風險核心（**不採用**）：
- 訂閱帳號 OAuth 包裝成通用 API、多帳號池 round-robin 分攤額度：
  可能違反各供應商服務條款、觸發限流／封號，且憑證集中存放（`auths/`）
  一旦外洩即全池失守。Muse 不給帳號、不碰 session、不讀寫 OAuth 憑證檔。
- 對外公開／LAN 共享代理端點、轉售或共用額度、贊助商中繼站註冊：
  不做；不點贊助連結、不付費、不註冊。
- 未審查的 release 二進位／Docker 直接執行：不做。安裝本體屬本機軟體
  安裝，需 DingJun 逐項核准並親手完成，核准前僅模式適配。

安全子集（**採用**，對應 JunAiKey 既有機制）：
1. **統一協定層**：對內只暴露一種相容介面（OpenAI Chat/Responses 或
   Anthropic Messages），供應商差異收在轉譯層；能力矩陣明標
   streaming／tools／multimodal／WebSocket 各供應商是否支援，不假設全通。
2. **只用官方 API 金鑰**：上游一律官方 API（Gemini／Meta Model／
   OpenAI 相容官方端點），金鑰走 Secure Vault／環境注入，只登記
   metadata 與輪替日，永不進對話、repo、設定檔範例。
3. **模型別名與路由表**：別名→（供應商、模型、協定、能力、成本級距）
   單一正典；路由決策可稽核（為何選此供應商），不做黑箱切換。
4. **配額感知、誠實故障切換**：429 為硬停止訊號，該供應商本輪停用；
   切換只在已核准的官方供應商之間、且明示切換與成本差異；
   不以多帳號池規避額度，額度不足就回報，不繞。
5. **本機閘道邊界**（若未來核准自架）：只綁 `127.0.0.1`、client API key
   與 management key 分離、management 不對外、設定檔不含真金鑰進版控、
   版本釘選＋校驗 checksum、log 不記錄 prompt／憑證。
6. **用量統計外置**：上游自 v6.10.0 移除內建統計；JunAiKey 以既有
   成本／額度筆記為準（萬能分工四行），不另裝統計面板本體。
7. **管理 API 版本遷移**：若引用上游文件，`/v0/management` 視為
   2027-01-01 退役，設計一律以 `/v8/management` 為準，不寫死舊路徑。

## 與既有機制對照
| 能力 | JunAiKey 既有 | CLIProxyAPI 借用點 |
|---|---|---|
| 供應商路由 | Gemini／Meta Model／ScaleDown 連接器、Decision 2 路由 | 統一協定＋別名表格式 |
| 核准門 | 逐項、綁雜湊（mcp-param-gate） | 無；核准不放寬 |
| 額度 | 萬能分工水位 50/80/90、429 硬停 | 配額視窗（5h/7d）呈現方式 |
| 本機代理 | MuseLink 派工（不裝本體） | 本機閘道檢查清單 |
| 密鑰 | OmniVault metadata、90 天輪替 | 無；不碰 auths/ 憑證池 |

## 運用方式（現行）
- 離線助手產路由提案（綁 SHA-256 供逐項核准），不連網、不需憑證：
  `python3 ~/workspace/custom-connectors/custom.cliproxyapi/bin/cliproxyapi.py route-plan --alias coding --provider gemini --protocol openai --model <官方模型名>`
- 提案內容疑似含密鑰／session／帳號池字樣直接拒絕。
- 真正呼叫模型仍走既有官方連接器；本技能不新增未核准的模型通道。

## 本體邊界（已核准安裝；升級/注入仍逐項核准）
- 先審 release 簽名／checksum、釘版本；只綁 127.0.0.1，不開 LAN／公開。
- 只接官方 API 金鑰上游；訂閱 OAuth 與多帳號池維持禁用，除非
  DingJun 明確裁決並承擔條款／封號風險（裁決須記錄，Muse 仍不碰憑證值）。
- client／management key 分離、log 去敏、設定不進版控、可一鍵停用回退
  至既有官方連接器。

## Available connectors

- [CLIProxyAPI](~/workspace/custom-connectors/custom.cliproxyapi/CONNECTOR.md)：本機閘道健康檢查、路由提案與免費分流器，不給帳號、不接觸 session。

## 深度集合運用（2026-12-18 最高實踐決）
- 優先序：官方連接器直連 > 別名註冊表路由決策 > 本機閘道（已核准安裝、僅 127.0.0.1）。
- 指令：`activate`／`health`／`deactivate`（本機狀態機；啟動只寫無密鑰 `state.json`，health 實測本體）、`registry`（別名正典/能力矩陣）、`decide --alias <a> --quota-state 50|80|90|429|exhausted`（萬能分工水位；429 硬停、fallback 需核准、不換帳號規避）、`config-template`（127.0.0.1、key 分離、無真金鑰）、`selftest`。
- 稽核只記 alias/provider/model/quota/decision 雜湊，不記 prompt/憑證。

## 免費模組分流器（2026-12-18 安全護環）
- 工具：`~/workspace/custom-connectors/custom.cliproxyapi/bin/free_router.py`
  `route --task <t>`／`fav add|remove|list <module>`／`status`／`reset`／`selftest`
- 僅官方免費：muse-native（Muse 最新模型，不另計費）、cliproxyapi-local
  （本機閘道）；gemini-flash-free、gemini-helium-free 為免費層候選，須
  DingJun 確認計費關閉並逐項核准（`--enable-candidate ... --approved`）
  才啟用。Helium（2026-12-19 官方查證）：僅 Standard 免費層、禁
  Batch/Flex/grounding；免費層內容用於改進 Google 產品，僅公開非敏感
  任務，禁 JunAiKey 私有／密鑰／個資；須獨立未綁計費專案，2027-01-12
  快取寫入計費變更前複查。
- 計費排除：gemini-decision-2（輸入收費）、Meta Model API（免費未查證）。
- 自動試錯換置：探測失敗自動換下一個已核准免費模組；429 硬停該供應商
  本輪、不換帳號規避；404 停用待修正；錯誤寫 `error-log.jsonl` 附修正
  規則，下輪自動套用；無可用免費模組回報、不轉付費。
- 最愛優先排序，存 `favorites.json`；決策綁 SHA-256 可稽核。

## 現況定版（2026-12-19 撥亂反正）
- 本體 v8.1.31 已安裝（官方 release、checksum 三方一致、no-plugin），僅
  `127.0.0.1:8317`；Management/control panel/discovery/plugins/pprof/
  request-log 停用；OAuth 目錄空（0 auth entries）；上游官方金鑰未注入
  （0 clients），模型呼叫仍走官方連接器。啟停：`~/workspace/tools/cliproxyapi/start.sh|stop.sh`
  （程序不隨 VM 重啟自動恢復，`health` 實測 body_running）。
- junaikey #99 安全子集／#100 深度集合／#101 連接器啟動／#102 免費分流器
  已合併（main `a12be92`）；舊稽核「下一門」兩項皆已完成，不再待裁決。
- 免費分流器：`enable <module> --approved` 持久化核准（reset 不清除核准）；
  已啟用 muse-native、groq-gpt-oss-120b、groq-qwen3.8-27b、cliproxyapi-local
  （4/9）；其餘候選未核准不分流；route 依能力過濾（routing-only 閘道
  不冒充 coding 等任務）；429 硬停不換帳號、錯誤入 error-log 附修正。
- 空間 `mian-fei-mo-zu-fen-liu-qi` 與上述 4/9 一致（決策演練、不呼叫模型）。

## 子任務免費 API 模式（2026-12-20 DingJun 裁決）
- 目前任務都歸子任務；parent 僅編排、派工、彙總與核准門。
- 子任務實質推理/批次生成先 `free_router.py route --task <類型>` 預留計數，再依 chosen 呼叫 Groq 免費白名單；結果須以工具/檔案/官方來源驗證。
- 設定正典：`~/workspace/custom-connectors/custom.cliproxyapi/subagent-free-api-mode.json`。
- 誠實限制：主對話與子任務編排本體仍為 Muse，仍耗 Muse 額度；免費 API 只取代可委派的推理呼叫，不取代 Muse 本體。429/額度硬停不換帳號規避，不得計費，敏感內容不外送。
- 同步鈎子（2026-12-20 DingJun 裁決）：route 背景計數後發送無密鑰 `router-snapshot.json`/`router-events.jsonl`；Muse hook `free-router-space-sync`（30 秒輪詢、變更才 wake、失敗 5 分鐘節流）接聽後寫入萬能分流同步 Space 並回讀驗證；Space 點入/focus/回前景先 refetch、可見時 20 秒 refetch、落後明示。禁止再把計數寫死成靜態快照冒充即時。
