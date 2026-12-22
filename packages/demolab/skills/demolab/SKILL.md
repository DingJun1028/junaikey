---
name: demolab
version: 1.2.0-junaikey.1
description: Gemini DemoLab 完整技能（plugin v1.2.0 適配）：deep-research 與 frontend-design。
---

# Gemini DemoLab 完整技能（demolab）

來源：https://github.com/google-gemini/demolab （plugin v1.2.0，Apache-2.0，非官方支援 Google 產品）
本地 clone：`~/workspace/demolab/`（2026-12-12 clone，depth 50）
性質：不是程式庫，是 **3 個 agent skills** 的技能包（agentskills.io 格式，`skills/<name>/SKILL.md` + YAML frontmatter），供 coding agent 在任務當下載入工藝/設計/工作流指引，不必塞進每個 prompt。

> ✅ 安裝驗證狀態（2026-12-12，DingJun 核准照常執行後實測）：`skills/nano-banana-parallax/scripts/` 已 `npm install` 成功（54 packages：`@google/genai@3.8.0`、`playwright@1.65.2`、`sharp@0.35.6`，Node v24.22.1）。不需金鑰的最小範例全過（合成測試圖）：`export-base` → 3840x2160 webp；`clean-rgba --bleed 12,16,14` → transparent=91.6%；`inspect-alpha` 正確量出 visible X 37.47%..62.53%／Y 33.29%..66.71% 並警告 floating island；`check-contrast` 白字深底 PASS（16.65:1，exit 0）、深字深底正確 FAIL（1.00:1，exit 1）；`@google/genai` import 正常。⚠️ `npx playwright install chromium` 累計三次下載失敗（前兩次 cdn.playwright.dev 連線逾時／90% 時 server closed connection；2026-12-12 晚間 DingJun 核准重跑第三次，Chrome for Testing 159.0.8154.6、199.3 MiB，Playwright 內部 5 次重試皆在 90% 時 `server closed connection`，exit 1）。替代方案已試一次：`npx playwright install --only-shell chromium`（Chrome Headless Shell 159.0.8154.6、125.7 MiB）同樣 5 次重試皆 90% 斷線、exit 1；本機亦無系統 Chromium（`which chromium/chromium-browser/google-chrome*` 皆空，`~/.cache/ms-playwright/` 無瀏覽器）。故 `qa_capture.mjs` 截圖 QA 仍未實測（已讀腳本確認用法：需靜態 server + 頁面提供 `#screenshot-ready`，拍 1440x900／1366x768／390x844 + reducedMotion，最小測試頁已備妥待跑）；不再無限重試，待網路/CDN 恢復後重跑 `npx playwright install chromium` 再實測。`generate` 需 `GEMINI_API_KEY`（或 `GOOGLE_API_KEY`），未實測（只記名稱）。

## 安裝方式（官方，依工具擇一）

```sh
# Vercel skills CLI（單技能，推薦）
npx skills add google-gemini/demolab --skill deep-research
npx skills add google-gemini/demolab --skill gemini-frontend-design
npx skills add google-gemini/demolab --skill nano-banana-parallax
npx skills add google-gemini/demolab --list

# Context7
npx ctx7 skills install /google-gemini/demolab deep-research

# Antigravity
agy plugin install https://github.com/google-gemini/demolab

# Claude Code
/plugin marketplace add google-gemini/demolab
/plugin install demolab@demolab

# Cursor：/add-plugin google-gemini/demolab
# Codex
codex plugin marketplace add https://github.com/google-gemini/demolab
codex plugin add demolab@demolab
```

Muse 本地用法：直接讀 `~/workspace/demolab/skills/<name>/SKILL.md` 並依其工作流執行；本檔為索引與摘要，細節以原 SKILL.md 為準。
Gemini API/Live API/SDK 技能不在此 repo，見 google-gemini/gemini-skills。

## 技能 1：deep-research（深度研究）

用途：複雜主題多 agent 平行研究、查證一手來源、合成附引用報告。廣泛調查/多角度/窮盡比較用；簡單事實查詢不用。
官方評測：Gemini 4 盲測 >90% 被偏好。

工作流（5 步）：
1. **Orient**：範圍真模糊才澄清；不熟先快速搜尋摸地形。窄題直接答或 ≤2 subagent；廣題拆 3–5 個不重疊子問題（慢/高思考模型 cap 2–3）。
2. **平行蒐集**：並發 spawn research subagents（需讀即時/登入頁用 browser）；無 subagent 工具則自己跑搜尋軌。每個給不同角度、時間框、來源範圍、預算 ≤8–12 次搜尋/工具步。
3. **一手證據**：對一手來源查證，不靠搜尋摘要；關鍵數字附原話/原始輸出；到預算就回部分已查證發現+剩餘缺口，不無限迴圈。
4. **補缺口/防拖延**：邊到邊讀；多數完成、一軌卡住就取消卡住者往前；重要缺口才跑一輪定向補查；高風險/數據重才 spawn 新查證 subagent。
5. **合成**：寫到 session Artifact Directory（無則直接回覆），Simplified Technical English、inline 可點引用、2 句 top-line 摘要、來源衝突/缺數據附 Unresolved 段；寫 artifact 時 chat 只給短指標+關鍵決策。

Muse 對應：subagent.spawn 平行派工 + browser.search/open 查證，規則同上。

## 技能 2：gemini-frontend-design（前端設計）

用途：依 brief 設計/打造精緻網站與 web app（版面、色彩、字體、客製圖像、動態）。新建或重設計介面時用。
官方評測：有技能 vs 無技能 67% 被偏好，vs 熱門第三方前端技能 75%。
核心：明確視覺觀點、首屏貼合頁面真目的、字體/比例/色彩/圖像/動態扛全場（非裝飾 UI chrome），交付前視覺驗證渲染頁。

要點：
1. **視覺方向**：使用者指定風格就全心投入；未指定從題材真實材料/環境/受眾推導，勿落入米色+陶土或深板岩+霓虹紫的模型慣性。導覽單行緊湊、品牌字標強於選單；hero 滲到 y=0 無邊框 header。既有 codebase 尊重其 tokens；新建定義 :root/Tailwind @theme tokens（背景、次表面、主文字、muted 達 WCAG AA 4.5:1、一 deliberate accent）。
   字體：≤2 家族（1 sans 多字重或 2 字配對），數字用 tabular-nums 不加第 3 等寬（code/docs/terminal 除外）；body ≤3 字級（hero h1 與品牌字標不計），層級靠字重/家族/顏色；首屏禁 <13px 文字；body 同一尺度、sentence case、≤65ch、display tracking -0.02~-0.05em。
2. **首屏配格式**：新聞/部落格/dashboard/docs/工具/履歷直接進內容，禁 100vh 行銷 hero；品牌/產品/活動/portfolio 才用 hero，且棄 50/50 split 模板，標題+主視覺佔滿寬/置中/深度。Hero 標題 clamp(3.5rem,7.5vw,8rem)、line-height 0.9–1.0、支援文 ≤25 字、一個主行動、禁底部 KPI 條。空間方向例：置中巨標+寬互動舞台、全幅攝影接管、前景遮擋深度、滿版海報字。動態字體須靜止可讀、honor prefers-reduced-motion。首屏以下維持同等野心，勿退化三欄卡片列。
3. **圖像與動態**：有 generate_image 時每項一張獨特客製圖、比例配容器、光線色盤一致、prompt 1–3 句貼題材；無則 inline SVG/CSS/Canvas 或使用者素材，禁猜外部圖 URL。捲動動態要有內容理由（pinned stage、scroll-linked reveal），工具/新聞類保持原生捲動。過渡 140–240ms ease-out cubic-bezier(0.22,1,0.36,1)，禁 ease-in/transition:all，動 transform/opacity/clip-path，禁 idle bobbing。
4. **避免**：eyebrow/kicker、裝飾 chips/badges、hero spec 條、按鈕牆（每段 ≤1 主 CTA，模式選擇用 segmented/tabs/radio/select）、卡中卡、裝飾編號 01/02、假 LIVE/SCROLL 指示、哲學宣言式文案與 seamless/elevate/reimagined 填充詞；標題講利益不講規格、禁 <br><em> 斜體切標、禁 em-dash（使用者原文照留）。
5. **交付前**：逐項 audit 清單（首屏格式、字體紀律、零裝飾雜訊、文案/過渡衛生）；有瀏覽器/截圖工具時跑 dev server，拍 desktop 首屏+捲動下段與 390x844 mobile，查單行導覽、零碰撞、零水平溢出，一次集中修正。

與 DingJun 既有規則相容：圖片只等比例縮放/裁切、交付前手機截圖 QA（visual_delivery_qa）。

## 技能 3：nano-banana-parallax（2.5D 視差敘事站）

用途：用 Gemini Nano Banana 3 原生透明 + Node/sharp RGBA pipeline + Playwright 對比 QA，建 scroll-driven 4K 多平面 2.5D 視差敘事網站。沉浸式捲動微站/分層視覺故事時用。預設攝影驅動敘事；checkout 等額外頁要另外要求。

五階段工作流：
1. **先規劃全幀**：預設 5–6 景（全幅開場封面+≥3 中段+結尾）。先寫 Shot/Sightline/Continuity Plan：封面 p=0 無 top chrome、巨標 Z 夾層（z-scene 後、z-mid/z-near 前，前景局部遮字底）、每景目標 3 深度平面（z-scene 背景焦點+z-mid 中景主體+z-near 近鏡框，2–3x 速度、反向 pointer parallax）、留高而淨的 copy pocket、混三種深度機制（window/aperture、near-lens edge、midground separation）、單向連續轉場（zoom through/lateral track/overhead lift/parting doors/pan-tilt，前景清出 100% 才 cull；wipe 時雙板 opacity 1 + clip-path 鎖在不透明脊內防鬼影）、可選 rack-focus 1–3 處。
2. **身分/字體/文案**：moodboard 只蒸餾成 1 句 Style Anchor（媒材/質感/色盤/光向），--ref 只給自己生成的 4K 板或使用者自有素材。字體配題材個性。文案溫暖直接：每 beat 4–8 字標題+1–2 句，講價值不描述畫面。開場後才露無邊框角落 header（左字標、右 1–2 CTA 開 <dialog>），結尾全幅多平面景+dialog 控制。對比先靠自然負空間（45–55% 淨空），text-shadow 預設 none，必要才羽化 radial-gradient veil。
3. **逐層生成檢查 4K 資產**：先裝 pipeline（見下）。依序（或 ≤2 並發，限流退回循序）生成。Step A 生成 z-scene（--background opaque，prompt 明寫焦點位置、copy pocket、前景角落）→ export-base 成 3840 webp。Step B 生成後先目視檢查 sightline/前景 pocket 與最後一行垂直淨空（1366x768 下文字約佔 10%–56/62% 高），不過就重生/平移/換角。Step C 生成 z-mid+z-near（--background transparent --ref 場景原圖，配齊相機仰角/真實比例/接觸面）→ clean-rgba（--bleed 12,16,14；--flip-x 鏡像、--split-left/--split-right 對開門）→ inspect-alpha 量邊界。
4. **舞台工程**：fixed inset-0 舞台+捲動 spacer（避 Chromium HiDPI sticky 裁切），全層共用 16:9 cover 容器+6–10% overscan；字級/位移綁 min(vw,dvh)；邊錨 RGBA 只 clamp 向內、向外可 tuck 10–30%+，z-scene scale 1.12–1.22 平移開 sightline；layer img 禁 decoding=async、離屏 warm-decode、入場景嚴格在 wipe/關門窗內啟用（零 pre-activation padding）、100% 遮蔽才 cull（同時 ≤6 張 4K texture）、boot loader 只等 Beat-0 img.complete&&naturalWidth>0（?screenshot=1 立即 display:none）；全狀態為捲動進度 p 的可逆函數，pointer parallax 粗指標/reduced-motion 關閉；每顆按鈕連真捲動跳轉或 dialog。
5. **驗證**：app.js 支援 ?p=0..1、?screenshot=1（停平滑捲動、藏 loader、等 fonts+2 rAF、body.id=screenshot-ready、可填 window.__QA_TEXT_BOXES__）、?reducedMotion=1。起靜態 server 後跑 qa_capture.mjs：拍 1440x900、1366x768、390x844、reducedMotion、轉場邊界幀（start-0.001/start/25%/50%/95%），自動 check-contrast（desktop 兩尺寸）。check-contrast 查 median WCAG（body ≥4.5:1、大字 ≥3:1）、worst-15% 像素、3x2 子格最小值、底部 30% 最後一行、背景亮度變異 bg_std，失敗 exit 非零，修到全綠（封面巨標可 --cover-allow-busy-bg 局部放寬）。再並排目視原板與各尺寸截圖：單張真照片測試、sightline 無遮、最後一行淨空、景內視差可見、轉場零 pre-wipe flash、零 culling pop。交付清掉 work/QA 暫存，只留 index.html/styles.css/app.js/assets/ 自包含靜態包。

避免：單層/雙層單調、CSS 漸層假視差、封面雜訊 chrome、孤立 cutout 貼色塊、same-edge yo-yo wipe、無動機拱門/U 框/opacity crossfade/假霧、eyebrow、UI 編號、scroll cue、em/en-dash、純黑白 token、重 navbar、底線雜訊、AI 情緒陳腔（quiet/unhurried/whisper/honest）、版號/BETA/假 status dot/假攝影署名。

Prompt 配方（references/prompt-recipes.md）：prompt 短而具體 2–3 句；Style Anchor 例（商業攝影/紀錄片/網版印刷/建築/夜景電影/繪本紙雕）；z-scene/z-near/z-mid/封面剪影/window shell/三種 wipe 的範式句；排障表（最後一行撞樹線、muted accent 對比、前景貼圖感、遮地標、浮貼紙、wipe flash、鬼影、QA 等不到 #screenshot-ready）。

### Scripts（skills/nano-banana-parallax/scripts/，Node >=22，type module）

相依（package.json）：`@google/genai ^3.8.0`、`playwright ^1.52.0`、`sharp ^0.35.6`。
安裝（官方）：`cd {skill_dir}/scripts && npm install && npx playwright install chromium`

金鑰（只記名稱，值永不讀/不寫/不入 repo/dist）：`GEMINI_API_KEY` 或 `GOOGLE_API_KEY`（layer_pipeline 用 @google/genai SDK 從環境讀；.env 在 repo 外用 `node --env-file=.env`）；可選 `GEMINI_IMAGE_MODEL`（預設 `gemini-nano-banana-3`）。無金鑰先請使用者 export 再生成。成品靜態站零 runtime API、無金鑰。

指令：
```bash
# 生成（opaque 底板 / transparent 前景，--ref 參考圖）
node {skill_dir}/scripts/layer_pipeline.mjs generate --background opaque|transparent --prompt "..." [--ref work/s1_scene_raw.png] --out work/s1_scene_raw.png
# 底板匯出 3840 webp
node {skill_dir}/scripts/layer_pipeline.mjs export-base --src work/s1_scene_raw.png --out assets/layers/s1-scene-3840.webp
# 前景清 RGBA（--bleed、--flip-x、--split-left/--split-right）
node {skill_dir}/scripts/layer_pipeline.mjs clean-rgba --src work/s1_mid_raw.png --bleed 12,16,14 --out assets/layers/s1-mid-3840.webp
# 檢查 alpha 邊界
node {skill_dir}/scripts/layer_pipeline.mjs inspect-alpha --src assets/layers/s1-mid-3840.webp
# 像素對比 QA（--boxes json 或 --region "label|#HEX|x0,y0,x1,y1|font_px"，--allow-busy-bg）
node {skill_dir}/scripts/layer_pipeline.mjs check-contrast --image qa.png --boxes qa_boxes.json
# 多 viewport 截圖+對比 QA
node {skill_dir}/scripts/qa_capture.mjs --url "http://localhost:8124" --out-dir "./qa-captures" \
  --chapters "0.00,0.06,0.22,0.44,0.66,0.88,0.98" \
  --transitions "0.14:0.20,0.36:0.42,0.58:0.64,0.80:0.86" --cover-allow-busy-bg
```

## 貢獻/新增技能（CONTRIBUTING 摘要）

新技能放 `skills/<name>/SKILL.md`（frontmatter 必含 name+description，或 `npx skills init`），可選 README（demo 連結/prompt/重現步驟）+ scripts/。PR 需 CLA、≥1 approving review；source/script 檔加 Apache 2.0 版權頭（Copyright 2026 Google LLC）；只用公開 Gemini API；禁 commit 金鑰/.env；禁內部連結/主機名。

## 限制與注意

- 非官方支援 Google 產品，不在 Google OSS VRP 範圍。
- deep-research/frontend-design 為純指引技能，無相依、無金鑰，立即可用（Muse 以 subagent/artifact 對應執行）。
- nano-banana-parallax 生成需 GEMINI_API_KEY（或 GOOGLE_API_KEY）+ Nano Banana 3 模型存取；pipeline 已安裝驗證（2026-12-12，見上方狀態），QA 截圖待 Playwright Chromium 下載成功（累計三次網路失敗，含 --only-shell 替代一次，皆 90% server closed connection）後才能跑 qa_capture.mjs。
- 技能為 Gemini 4 / Nano Banana 3 調校，跨模型效果未保證；官方評測數字為其自述。
