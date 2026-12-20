---
name: json-canvas
version: 1.2.4-junaikey.1
description: JSON Canvas .canvas 檔（JunAiKey 適配 obsidianmd/obsidian-skills 官方 v1.2.4，MIT）。建/改 Obsidian Canvas、心智圖、流程圖、節點/邊/群組時使用；限指定 vault，寫入逐項核准。
---

# JSON Canvas（JunAiKey 適配）

上游：`obsidianmd/obsidian-skills` v1.2.4（MIT），稽核 commit `43d0e1f`；規格 JSON Canvas 1.0。
邊界同 obsidian-markdown：指定 vault、寫入逐項核准、刪移 `.trash`、機密不入畫布。

## 結構
`.canvas` 為 JSON：`{"nodes": [], "edges": []}`。陣列順序即 z-index（後者上層）。
- Node 必填：`id`（16 字元小寫 hex 唯一）、`type`（text/file/link/group）、
  `x`/`y`/`width`/`height`（整數 px，左上角座標，可負）；選填 `color`
  （預設 `"1"`紅/`"2"`橙/`"3"`黃/`"4"`綠/`"5"`青/`"6"`紫，或 hex）。
- text node：`text`（Markdown）；file node：`file`（vault 相對路徑）+ 選填 `subpath`（`#標題`）；
  link node：`url`；group node：選填 `label`/`background`/`backgroundStyle`（cover/ratio/repeat）。
- Edge 必填：`id`、`fromNode`、`toNode`；選填 `fromSide`/`toSide`（top/right/bottom/left）、
  `fromEnd`（預設 none）/`toEnd`（預設 arrow）、`color`、`label`。

## 產生守則
- 一律用 JSON serializer 產生，不手拼字串：換行 `\n`、引號 `\"` 跳脫才正確；
  直接寫 `.canvas` 檔，不經會改寫換行的工具。
- 版面：節點間距 50–100px、group 內距 20–50px、座標對齊 10/20 網格；
  繁中內容寬度約英文建議值 1.5 倍（小文字 300–450、中 450–675、大 600–900）。
- 圖片節點只等比例，不拉伸變形。

## 驗證清單（寫後必查）
1. JSON 可解析；所有 id（nodes+edges）唯一。
2. 每條 edge 的 fromNode/toNode 都存在。
3. 各 type 必填欄齊全；side/end/color 值合法。
4. 寫入逐項核准；未在 Obsidian 實開不宣稱渲染成功，請 DingJun 開啟確認。
- 用途範例：JunAiKey 架構圖、Omniesggo 5T 流程、OmniCard 陣營關係圖（正典以倉庫為準，畫布只呈現）。
