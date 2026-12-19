# 免費模組分流器（安全護環）2026-12-18

- 實作：`custom.cliproxyapi/bin/free_router.py`（route/fav/status/reset/selftest）
- 免費白名單：muse-native（Muse 最新模型，不另計費）、cliproxyapi-local（127.0.0.1:8317）
- 候選：gemini-flash-free——須 DingJun 確認 AI Studio 專案計費關閉/免費層並核准才啟用
- 計費排除：gemini-decision-2、Meta Model API（免費未查證）
- 試錯換置：429 硬停換模組（不換帳號）、404 停用、錯誤入 error-log.jsonl 附修正
- 最愛：favorites.json，muse-native 已加入；決策綁 SHA-256
- 驗證：selftest PASS；route 選 muse-native；模擬 429 自動換 cliproxyapi-local；
  候選未核准拒絕 exit=1；reset 後狀態清空

## 非 Muse 免費模型擴充（2026-12-18 查證）
- 候選（官方免費層、須官方 API key＋確認未綁付款/免費 plan 後逐項核准啟用，不得計費、不用訂閱 OAuth）：
  - Groq `openai/gpt-oss-120b`、`qwen/qwen3.8-27b`：Free plan 無付款方式，約 10 RPM/100 RPD/8K TPM/200K TPD（2026-12-15 口徑，console 為準）
  - OpenRouter `openrouter/free`（僅 :free/$0）：20 RPM/50 RPD（未購 credits）
  - Cloudflare Workers AI `@cf/openai/gpt-oss-120b`：10,000 Neurons/日；僅 Workers Free 超額不計費，Paid 超額會計費須確認
  - SambaNova `gpt-oss-120b`：未綁卡 20 RPM/20 RPD/200K TPD（Preview）
  - Gemini API `gemma-4-31b-it`：免費層約 30 RPM/14,400 RPD；敏感內容禁用（免費層資料可能用於改善）
- 排除：Cerebras（$5 試用需綁卡）、GitHub Models（2026-07-30 退役）、Mistral API（Free 不含 API）
- 最愛已加 groq-gpt-oss-120b、openrouter-free（啟用後優先）；未核准候選不自動分流，selftest PASS

## Groq 啟用與空間同步（2026-12-18 晚）
- Groq 已連接（安全注入），`groq.py models` 200，白名單兩模型皆在；分流器啟用 groq-gpt-oss-120b、groq-qwen3.8-27b 並加最愛，billing=none，selftest PASS
- 模擬 muse-native 429 → 自動換置 groq-gpt-oss-120b 並紀錄，reset 清空硬停
- 空間 `mian-fei-mo-zu-fen-liu-qi` 已同步：護環 4/9 啟用、最愛優先、試錯演練（本頁不呼叫模型、不計費）
- CLIProxyAPI 本體 v8.1.31 已安裝僅 127.0.0.1:8317，訂閱 OAuth/多帳號池禁用，上游官方金鑰未注入

## Groq 額度預算與 A1–A5（2026-12-19 核准套用，A7 同步）

額度口徑：Groq 官方 rate-limits 表以模型列額度、屬組織層級（多 key 共用同一池）；`openai/gpt-oss-120b` 與 `qwen/qwen3.8-27b` 各 10 RPM / 100 RPD / 8K TPM / 200K TPD（2026-12-19 查證，組織實際值以 console Limits 為準）。console 未核對前採保守口徑：兩條 Groq 路由合計 100 次/日（120b 70 + qwen 保留 30）。路由順序：muse-native → groq-gpt-oss-120b → groq-qwen3.8-27b → cliproxyapi-local。撞限試算：10 次/分全速約 10 分鐘燒完日額；平均 4,000 token/次時 TPD 只夠 50 次/日，token 先撞。

- A1 本機節流（2026-12-19 16:37 核准）：每 Groq 模組軟上限 8 次/分、保守合計 80 次/日告警、100 次/日硬停；計數僅存次數/token 估計/時間，不存內容與金鑰。
- A2 單請求 token 上限（16:44 核准）：目標平均 ≤2,000 token/次，超長先摘要/分段不整包送；輸出天花板 1,024。
- A3 任務分工保額（16:44 核准）：推理/工具優先 120b（70 次/日），coding/多模態優先 qwen（30 次/日保留），達額自停。
- A4 429 分級硬停（16:37 核准）：分鐘限停至下一分鐘窗、日限（或未知範圍保守）當日停用；不自動重試、不換帳號/key，錯誤入 error-log 附修正規則。
- A5 預算告警（16:44 核准）：50%/80%/100% 三段告警，併入晨間簡報一行（每日 08:00 Asia/Taipei）；僅次數與比例，不含內容/金鑰。
- 驗證：free_router selftest PASS（21 checks，含 A1–A5）；正式計數未污染。不得計費與 429 硬停護環不放寬。
- A6（console 核對後放寬至每模型 100、合計 200/日）未執行，待 DingJun 親自確認 console Limits 後逐項核准。

## A6 與子任務免費 API 模式（2026-12-19 晚～12-20 核准套用）

- A6 console 核對（2026-12-19 21:27）：Groq 兩模型各 10 RPM / 100 RPD / 8K TPM / 200K TPD 確認；保守合計 100 次/日（120b 70 + qwen 30）維持，不放寬。
- 免費定義裁決（2026-12-19）：免費狀態或額度內免費算免費，但須加強防護層——候選先設護欄（次/分、次/日、token/日），額度未知 fail-closed 不呼叫；90% 硬停留 10% 邊際，50/80/90% 三段告警，呼叫前預留計數（失敗不退，防重試燒額度）。
- 最佳實踐設定（2026-12-20 01:45）：structured 任務補 muse-native＋groq-120b 能力（7 種任務皆有已啟用免費模組）；最愛重排 muse → 120b → qwen → openrouter-free（已核准者在未核准候選前）；selftest PASS 29 checks（含全任務覆蓋、最愛核准優先、A1–A6）。
- 子任務免費 API 模式（2026-12-20 01:53 啟用）：parent 僅編排/派工/彙總/核准門；子任務先 `free_router.py route --task <類型>` 預留計數，再依 chosen 呼叫 Groq 免費白名單（`groq.py chat <model>`），結果須工具驗證。單次 ≤2,000 token、輸出 ≤1,024；429/額度硬停不重試、不換帳號/key；密鑰/個資/未公開敏感內容不送免費 API。
- 目前順序：groq-gpt-oss-120b → groq-qwen3.8-27b → cliproxyapi-local；muse-native 於分流器內 day 硬停至 2026-12-21 00:00（Asia/Taipei）。誠實限制：主對話與子任務編排本體仍為 Muse、仍耗 Muse 方案額度，免費 API 只取代可委派推理。
- CLIProxyAPI 本體 v8.1.31：僅 127.0.0.1:8317，management/control/discovery/plugins/pprof/request-log 停用，OAuth 空、無帳號/session/帳號池、上游金鑰未注入；systemd unit 已重裝（2026-12-20 02:59 核准，enabled/active，restart 後 root 200、無 key 401、management 404）。`/etc` 為 ephemeral，VM 更換後需由 workspace unit 重裝。
- 空間更名「萬能分流同步」（slug `mian-fei-mo-zu-fen-liu-qi`）：同步上述正典，僅演練不呼叫、不碰金鑰、不計費；自檢 29/29、健康 96%。
- Gemini Helium：已確定使用但未啟用——現有 Gemini 專案為 Billing Tier 1 無免費額度，須獨立未綁計費專案＋專用金鑰＋免費額度實查，設 A6 護欄後再逐項核准；免費層內容會用於改進 Google 產品，僅公開非敏感任務。
- 下一門逐項核准：上游免費金鑰注入、Helium 未綁計費專案、其餘候選啟用、本機 client key 輪替。
