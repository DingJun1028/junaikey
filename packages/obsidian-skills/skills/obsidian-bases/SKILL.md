---
name: obsidian-bases
version: 1.2.4-junaikey.1
description: Obsidian Bases .base 檔（JunAiKey 適配 obsidianmd/obsidian-skills 官方 v1.2.4，MIT）。建/改資料庫式筆記檢視、filters、formulas、summaries、table/cards/list/map/kanban views 時使用；限指定 vault，寫入逐項核准。
---

# Obsidian Bases（JunAiKey 適配）

上游：`obsidianmd/obsidian-skills` v1.2.4（MIT），稽核 commit `43d0e1f`。
邊界同 obsidian-markdown：指定 vault、寫入逐項核准、刪移 `.trash`、機密不入筆記。

## .base 結構（YAML）
- `filters`：全域篩選；單字串或遞迴物件（`and`/`or`/`not` 恰一鍵）。
- `formulas`：計算屬性，檢視中以 `formula.名稱` 引用。
- `properties`：顯示名設定；筆記屬性在此必須寫 `note.名稱`（裸名會被忽略），
  formula 寫 `formula.名稱`，檔案屬性 `file.ext` 等。
- `summaries`：自訂彙總公式，如 `values.mean().round(3)`。
- `views`：`type` 為 table/cards/list/map/kanban，含 `name`、`limit`、`groupBy`、
  `sort`（property+direction ASC/DESC）、view 專屬 `filters`、`order`（顯示欄）、`summaries`。

## 篩選與公式
- 運算子：`== != > < >= <= && || !` 與算術 `+ - * / %`。
- 常用：`file.hasTag("x")`、`file.hasLink("筆記")`、`file.inFolder("資料夾")`。
- 屬性三類：note（frontmatter，`note.author` 或裸 `author`，properties 區除外）、
  file（`file.name/basename/path/folder/ext/size/ctime/mtime/tags/links/backlinks/embeds`）、
  formula（`formula.名稱`）。`this` 指 base 本身/嵌入檔/側欄作用檔。
- 函式：`date()`、`now()`、`today()`、`if(cond,a,b)`、`duration()`、`file(path)`、`link(path,顯示)`。
- 日期相減得 Duration，取 `.days/.hours/...` 數值欄再運算（Duration 本身不支援 round/floor）。

## 流程與驗證
1. 先查指定 vault 既有筆記 properties，避免引用不存在欄位。
2. 寫 YAML 注意引號：含特殊字元字串加引號；formula 引用先定義。
3. 寫入逐項核准；寫後驗 YAML 可解析、formula 引用齊全，並請 DingJun 在 Obsidian 開啟確認渲染
   （Bases 需在核心外掛啟用）；未實開不宣稱渲染成功。
4. 用途範例：10-JunAiKey 裁決索引、30-商情法規追蹤表、40-報告書佐證清單；
   ESG 資料 SSOT 仍 Supabase，Bases 只是知識檢視層。
