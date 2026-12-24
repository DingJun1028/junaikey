# TypeScript Snapshot Precheck（JunAiKey 適配）

Agent 修改落地前，用 TypeScript 7.1 snapshot API 在記憶體中預檢 proposed edit：只送變更檔的 filesystem layer，比對 base 與 proposed 的 diagnostics，新增診斷即擋下，不寫磁碟。

- 技能正文：`skills/typescript-snapshot-precheck/SKILL.md`
- 預檢腳本：`skills/typescript-snapshot-precheck/scripts/precheck.mjs`（在目標專案目錄執行，需該專案已裝 typescript >=7.1）
- 查證：2026-12-25，npm `typescript` latest 7.1.2，官方公告 devblogs.microsoft.com/typescript/announcing-typescript-7-1
