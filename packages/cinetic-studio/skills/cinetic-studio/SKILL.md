---
name: cinetic-studio
version: 0.1.0-junaikey.1
description: Cinetic v3 launch film 導演流程（JunAiKey 安全子集適配，不裝本體）：brief→一句話→五拍分鏡→kinetic type→合成配樂→匯出驗證。萬能導演 OmniStory 功能片/launch film 使用。
---

# Cinetic Studio（安全子集）

上游：Leonxlnx/cinetic v3.0.0（MIT，commit ba59853，2026-12-16 發布）。
稽核（2026-12-23）：12 支 Python 腳本約 7,080 行；無網路呼叫（僅 urllib.parse）、
subprocess 僅 ffmpeg/ffprobe、無 eval/exec/pickle、無帳號/密鑰讀取；相依
numpy/scipy/skia-python/uharfbuzz/opencv 偏重。

## 邊界
- 不裝本體、不執行上游腳本、不給帳號；只借用導演方法論，以自有渲染器（PIL/ffmpeg 等）實作。
- 不動鎖定素材；合成旁白/配樂/畫面一律標明；真人錄音不覆寫。
- 音樂素材先查授權並記錄來源；未授權不用。
- 發布/上傳逐項核准；準備 ≠ 發布。

## 導演流程（借用要點）
1. 一句話講清產品與改變，開頭 2 秒給名稱＋承諾，靜音也要看得懂。
2. 一個閱讀位置：中央一行大字，文字在動、基線穩定；短句 1–5 詞一拍。
3. 每拍有內部節奏：首字可讀→結果出現→構圖轉換；轉場用實際交接（文字變分鏡、詞彙承接下鏡）。
4. 配樂先行定剪點：切點落在節拍/重音，結尾留 1–1.5 秒乾淨停留。
5. 匯出後驗證：ffprobe 時長/解析度/音軌、contact sheet 逐拍檢查、手機寬度可讀。

## 實測（local-only）
2026-12-23 OmniStory 12 秒小樣（1280×720/30fps，合成標明）：
`workspace/proactivity/cinetic-omnistroy-2026-12-23/`（local-only，未隨倉庫散布；fresh checkout 無此目錄與 render.py，無法由倉庫重建，僅為本機實測紀錄）。
