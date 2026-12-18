# CLIProxyAPI 路由模式（JunAiKey 安全子集）

DingJun 指示安裝技能並運用 `router-for-me/CLIProxyAPI`；稽核後只借模式、
原生實作，**不安裝本體、不給帳號、不碰 session／OAuth 憑證**。

## 稽核（2026-12-18）

- 上游：MIT、Go 代理伺服器，查證時 main `4bcc50d`。把 Antigravity、
  ChatGPT Codex、Claude Code、Grok Build、Muse Code、Devin 等
  CLI／訂閱帳號包裝成 OpenAI／Gemini／Claude／Codex 相容 API，支援串流、
  工具呼叫、多模態、多帳號 round-robin、OpenAI 相容上游與 Go SDK。
- Management API `/v0/management` 預告 2027-01-01 UTC 退役，遷移 `/v8/management`。
- 高風險核心不採用：訂閱 OAuth 包裝成通用 API、多帳號池分攤額度
  （條款／封號風險、憑證集中 `auths/` 外洩即全池失守）、公開／LAN 共享
  端點、轉售共用額度、贊助商中繼註冊、未審 release 二進位／Docker。

## 採用子集

1. 統一協定層＋模型別名路由提案，綁 SHA-256 供逐項核准（`buildRouteProposal`）。
2. 只用官方 API 金鑰上游（白名單：gemini／meta-model／
   openai-compatible-official／anthropic-official）；金鑰走 Secure Vault／
   環境注入，只登記 metadata。
3. 配額感知：429 硬停（`quotaDecision`），不以換帳號規避額度。
4. 本機閘道檢查清單（`INSTALL_CHECKLIST`）：只綁 127.0.0.1、client／
   management key 分離、版本釘選＋checksum、log 去敏。
5. Management API 一律以 `/v8/management` 為準。

內容疑似含密鑰／session／帳號池字樣直接拒絕（`assertSafeText`）。
真正模型呼叫走既有官方連接器（Gemini／Meta Model）；本模組不連網、
不呼叫模型、不新增未核准通道。

## 若未來核准安裝本體

逐項核准、DingJun 親手；只接官方 API 金鑰上游，訂閱 OAuth 與多帳號池
維持禁用（除非明確裁決並記錄條款／封號風險，Muse 仍不碰憑證值）；
可一鍵停用回退既有官方連接器。

## 驗證

```bash
npm test        # node --experimental-strip-types --test
npm run typecheck
```
