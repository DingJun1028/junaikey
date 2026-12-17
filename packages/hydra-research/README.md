# @junaikey/hydra-research

Perplexity Hydra 1 Flash（321B MoE、MIT 權重、perplexity-ai/hydra-1-flash，官方 model card 查證 2026-12-17）多 agent 網頁研究協調模式的 JunAiKey 原生實作：預設 4 peer 分工/任務認領、共享訊息板（finding 附 https 證據、synthesis 引用板上證據子集、密鑰拒絕入板）、搜尋/JS 程式提案→人類逐項核准（AI 自核 fail-closed、SHA-256 綁定、單次、1 小時逾期）。

邊界對照：上游 quickstart 含 `--allow-shell`；JunAiKey shell 預設拒絕，session 旗標不足，須逐項人類核准＋exact「GO」，harness 指令僅產生計畫不執行。本模組未下載權重、未執行 shell、未連 Hydra 模型/API（未驗證）；密鑰若要用由 DingJun 建置經環境注入，永不入聊。TypeBox，不用 Zod。
