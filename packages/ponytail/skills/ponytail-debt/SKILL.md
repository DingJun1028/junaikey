---
name: ponytail-debt
version: 5.4.0-junaikey.1
description: "Ponytail 捷徑債帳本（JunAiKey 適配）。收集 shortcut:/ponytail: 註解成帳本，標無觸發者；只讀報告。"
---

# Ponytail Debt（JunAiKey 適配）

上游 DietrichGebert/ponytail 5.4.0（MIT），commit `c018488`。刻意捷徑以 `shortcut: <上限>, <升級路徑>` 註記（舊碼或 `ponytail:`），本技能收集成帳本防延期變永久。

掃描（略 .git 與 gitignore 忽略者；使用者指名標記詞則改掃該詞）：
`git grep --no-index --exclude-standard -nE '(#|//|/[*]) ?(shortcut|ponytail):'`
依棧補其他註解前綴；略非延期命中（如鍵盤快捷鍵說明）。

輸出依檔案分組，一列一標記：
`<檔案>:<行>, <簡化了什麼>. ceiling: <上限>. upgrade: <重訪觸發>.`
需 owner 加 `git blame -L<行>,<行>`。無升級路徑/觸發者標 `no-trigger`（靜默腐爛者）。
結尾 `<N> markers, <M> with no trigger.`；無命中 `No shortcut debt. Clean ledger.`
只讀不改；要落檔先問（如 `PONYTAIL-DEBT.md`）。
