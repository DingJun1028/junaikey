---
name: obsidian-markdown
version: 1.2.4-junaikey.1
description: Obsidian Flavored Markdown（JunAiKey 適配 obsidianmd/obsidian-skills 官方 v1.2.4，MIT）。寫/改 Obsidian 筆記、wikilink、embed、callout、properties、tags 時使用；限指定 vault，寫入逐項核准。
---

# Obsidian Markdown（JunAiKey 適配）

上游：`obsidianmd/obsidian-skills` v1.2.4（MIT），稽核 commit `43d0e1f`（2026-12-14）。
與 `obsidian-knowledge`（知識層流程）及 `custom.obsidian` 連接器（指定 vault helper）併用，不取代。
邊界：只操作指定 vault `~/workspace/obsidian-vault/`（或 DingJun 明確指定的 vault）；
寫入逐項核准（helper `--write`）、刪除移 `.trash` 雙重確認、機密/證件/財務不入筆記、
未授權 vault 不讀、`.obsidian/` 設定目錄不編輯。繁體中文為主、英文符號輔。

## 筆記結構
1. frontmatter properties 在頂：`title`/`date`/`tags`/`aliases`/`cssclasses`/`source`/`status`。
2. 內部連結用 wikilink `[[筆記]]`、`[[筆記|顯示]]`、`[[筆記#標題]]`、`[[筆記#^block-id]]`；
   外部 URL 用標準 Markdown 連結。連結以檔名解析，alias 只作顯示：`[[檔名|別名]]`。
3. 表格內 wikilink alias 的 `|` 需跳脫 `[[筆記\|顯示]]`；表格上方留空行。
4. Embed：`![[筆記]]`、`![[筆記#章節]]`、`![[圖.png|300]]`（寬度）、`![[檔.pdf#page=3]]`。
5. Callout：`> [!note]`、`> [!warning] 自訂標題`、`> [!faq]-`（預設摺疊）/`+`（展開）；
   常用 note/tip/warning/info/example/quote/bug/danger/success/failure/question/abstract/todo。
6. Tags：`#tag`、`#nested/tag`，須含至少一個非數字字元；或放 frontmatter `tags`。
7. 註解 `%%隱藏%%`；highlight `==文字==`；數學 `$...$`/`$$...$$`；Mermaid 圖表區塊；
   腳注 `[^1]` 與 inline `^[內容]`。
8. Block ID：段落尾加 `^block-id`；清單/引言把 ID 放區塊後空一行。

## JunAiKey 筆記慣例
- 分類：00-收件匣／10-JunAiKey／20-Omniesggo／30-商情法規／40-報告書／90-範本。
- 正典裁決/ADR 寫 10-JunAiKey 並連 [[MOC]]；商情/法規附來源與日期，不捏造。
- 正典用字：JunAiKey（非 Jun.Ai）、ESG GO（非 InfoOne）、5T 協議、奉獻（非犧牲）。
- 寫前先 `obsidian.py search/list/backlinks` 查既有筆記避免重複；寫後回讀驗證。
- 圖片只等比例縮放/裁切，不變形；embed 寬度不放大超過原圖解析度宣稱。
