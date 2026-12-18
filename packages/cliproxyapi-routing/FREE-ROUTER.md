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
