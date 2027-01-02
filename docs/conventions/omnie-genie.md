# OmnieGenie 萬能精靈代理系統

狀態：命名規範（2027-01-02 定案）。適用全系統，含 Cloudflare Workers AI 代理層與 LINE 推廣代理。

## 一、定義

OmnieGenie（萬能精靈代理系統）是本專案的代理層總稱：負責模型路由、工具呼叫、渠道派送與合規閘的執行代理。凡「代理」語境一律稱 OmnieGenie；精靈個體稱 genie。

## 二、用詞規範

| 場合 | 正寫 | 禁用 |
|------|------|------|
| 系統全稱 | OmnieGenie（萬能精靈代理系統） | Genie System、精靈系統、sprite |
| 代理個體 | genie | gennie、Genie（單獨使用時需帶 Omnie 前綴於系統語境） |
| 程式識別字 | genie、omnieGenie、GENIE_* | sprite、gennie、workerAi（作為代理命名時） |

- 「sprite」與「gennie」一律視為舊拼／錯拼，不得再用。
- 圖示集、素材集不屬 OmnieGenie，命名不得借用本詞。

## 三、構成（OmnieGenie 代理層）

1. 模型路由代理：Cloudflare Workers AI 路由與供應商切換（例：smart-ai-router、ai-station-proxy）。
2. 任務代理：排程、修復、同步（例：esggo-auto-repair、omniesggo-sync-worker）。
3. 渠道派送代理：LINE 推廣等對外派送，含同意管理、黑名單、頻率上限、dry-run。
4. 合規閘：外送前阻擋（未核准、無同意、含禁用詞、超字數）。

## 四、LINE 推廣代理（渠道派送）

- 入口：blog/scenestep/promo.html（七渠道文案・A/B 變體・合規自檢・封包匯出）。
- 代理職責：產生合規文案、標記同意狀態、逐筆核准、記錄派送；不購買名單、不自動登入代發。
- 邊界：免費額度內；派送需逐項核准；金鑰只存 metadata。

## 五、Cloudflare Worker 命名

- 既有 AI／代理相關 Worker 改名需逐項核准（改名即換 URL，會影響綁定與客戶端）。
- 待核准清單另列於 docs/intake/2027-01-02-junaikey-intake.md 之後續追蹤。

## 六、驗收

- 全庫掃描 `sprite`、`gennie` 應為 0 命中（圖示集相關字樣已排除）。
- 新程式碼的代理命名須符合第二節。
