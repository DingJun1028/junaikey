# JunAiKey 技能樹與派系（v1.9.1）

本樹是技能的分類與導航索引，不是權限模型，也不改寫 OAAK 五化身正典。派系名稱沿用 OAAK 出戰視角，避免另造平行角色。

## 樹根與分支

```text
junaikey（萬能元鑰；共享根節點／七鎖與共同核准門）
├── 常駐被動技能（always-on，非自動執行）
│   ├── evidence-sense / 證據感知
│   ├── secret-shield / 秘密護盾
│   ├── approval-brake / 核准剎車
│   ├── regression-guard / 回歸守衛
│   └── honest-learning / 誠實成長
├── sovereign / 統御派
├── architect / 架構派
├── strategist / 策略派
├── alchemist / 鍊金派
└── auditor / 審計派
```

| 派系 | 核心職能 | 收錄依據 |
|---|---|---|
| `sovereign` 統御派 | 跨線統合、狀態總覽、裁決與治理 | 主要產出是把多線資訊收斂為可追溯決策 |
| `architect` 架構派 | 系統設計、技術選型、工程整合 | 主要產出是可驗證的架構或技術實作 |
| `strategist` 策略派 | 研究、規劃、路由、優先序與單項任務路徑 | 主要產出是有證據的執行策略或順序 |
| `alchemist` 鍊金派 | 文件、敘事、內容轉換與創作交付 | 主要產出是經整理或生成的內容成果 |
| `auditor` 審計派 | 測試、審查、風險、證據與宣稱查核 | 主要產出是驗證結果、缺口或風險判定 |

## 常駐被動技能

| 被動技能 | 常駐效果 |
|---|---|
| `evidence-sense` 證據感知 | 未驗證標 `unknown`，不把推測當事實 |
| `secret-shield` 秘密護盾 | 秘密值不讀、不輸出、不寫入；遵守金鑰庫 metadata 邊界 |
| `approval-brake` 核准剎車 | 高風險動作停在逐項核准門前 |
| `regression-guard` 回歸守衛 | 最小改動並驗相關行為與邊界，避免宣稱超出證據 |
| `honest-learning` 誠實成長 | 只記真實使用，partial／fail 如實記錄 |

被動能力在技能啟用時常駐，但只影響判斷和回報；不代表背景代理、自動工具呼叫、權限提升或可繞過核准門。

## 初始節點

| 節點 | 主派系 | 狀態 | 分類理由 |
|---|---|---|---|
| `junaikey` | 樹根（不算派系葉節點） | 正典 | 提供七鎖、共同邊界與技能管理 |
| `omnikey` | `strategist` | 暫定 | 單項具名任務的範圍與執行路徑；實際使用累積後可重評 |
| `omnikey-evolution-loop` | `auditor` | 暫定／草稿 | 以逐步查核、回讀驗證與記帳閉環為主；草稿狀態不因分類而改變 |
| 其他技能 | — | 待分類 | 讀完技能全文並依實際主要產出分類後再加入 |

「暫定」表示依技能文件的主要職能初分，尚非實戰成效認證。技能未經盤點不得只憑名稱推定；分類調整應保留理由與版本變更。

## 分類與成長規則

1. 根節點提供所有技能共用的七鎖與核准邊界；派系不能放寬母鑰規則，也不授予部署、合併、刪除、付款或憑證操作權。
2. 派系只作搜尋導航，不是技能自動匹配或執行授權；技能的選擇、閱讀、執行與驗證依 `references/skill-use-protocol.md`。
3. 每個技能只設一個主派系；需要時以副標籤表示跨域能力，避免多處複製造成版本分歧。
4. 樹的節點是現有技能 slug；連續技是技能間的有向關聯，不是新派系。CLI 只把帳本裡兩個已安裝節點的 `A->B` 關聯列為觀察／候選；候選不等於驗證或融合，升為正式節點連線仍須回讀實例並人工核准。
5. 熟練度沿用 `learn.py` 的技能級記帳與門檻。無派系級實際資料時標 `unknown`，不加總各技能分數、不製造經驗值或自動解鎖。
6. 新增或改派系先做正向／負向／安全邊界案例，確認觸發與分類正確；若路由工具不可用，標 `runtime=unverified`。

## 機器盤點

- 在技能 frontmatter 可選填 `faction: <slug>`；合法值為 `root` 或五個派系 slug。此欄不改變既有三個必要欄位。
- 執行 `junaikey skills --tree` 檢視分組與每技能熟練度；沒有 `faction` 的技能列在「待分類」，非法值列在「無效派系」並以 exit 1 失敗，不自動歸類。
- `junaikey skills --tree --json` 回傳 `tree.root`、`tree.passives`、`tree.factions`、`tree.unassigned`、`tree.invalid`、`tree.combos`；連攜只列端點皆為已安裝技能的 learn 記錄，兩筆以上 success 標 `candidate`，否則為 `observed`。
- `tree.combos` 每項含 source/target、total、success/partial/fail、success_rate、status；未知端點或非 `A->B` 格式不列出，不輸出 learn note。
- 樹中每個技能另含 `proficiency`（grade、total、success、partial、fail、success_rate）。
- 熟練度唯讀 `learn.jsonl` 並按 `name` 精確配對；無記帳顯示「未習」，帳本格式錯誤 exit 3 fail-closed。一般 `skills --json` 也包含各技能的 `faction`（未設定為 null），不載入或推算熟練度。
