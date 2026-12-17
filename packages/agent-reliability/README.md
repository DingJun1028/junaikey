# @junaikey/agent-reliability

agent-reliability-core 0.8.2（2026-12-17，PyPI 查證，MIT、
Python stdlib-only 零相依）模式原生實作：

- EditGate：編輯前備份 → 真實驗證證據 → audit → 回滾；
  驗證失敗 gate 留著（no silent success），audit 乾淨才算完成。
- IntegrityGuard：AGENTS.md／memory manifest snapshot、
  竄改偵測、hash 鏈歷史、還原。

JunAiKey 邊界（比上游更嚴）：每檔編輯先提案、人類逐項核准
（綁 SHA-256、單次、1 小時逾期、批次/agent 自核拒絕）才開 gate；
驗證指令 allowlist fail-closed；rollback／history restore 須人類
exact「GO」且只回傳內容、不自動寫檔；密鑰形狀拒絕；稽核只記雜湊。

不 pip 安裝、不連上游、不假造 API、不執行 shell 指令。
TypeBox（不用 Zod）。測試：`npm test`。
