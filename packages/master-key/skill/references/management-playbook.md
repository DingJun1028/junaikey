# JunAiKey 管理手冊（技能管理七項，v1.9.1，2026-12-27 增量更新）

管理技能＝①能管理技能 ②知道技能參數 ③如何強化技能 ④集成已知內容 ⑤優化強化並缺口補齊 ⑥技能樹派系 ⑦技能使用與編排。

## ① 能管理技能（註冊／版本／狀態盤點）
- 註冊表正典：`~/workspace/custom-skills/<slug>/SKILL.md` frontmatter（name/version/description）；倉庫同步 `DingJun1028/junaikey` `packages/master-key/skill/`（合併逐項核准）。
- 盤點指令：`junaikey skills [--json]`（唯讀實盤點，`JUNAIKEY_SKILLS_DIR` 可換根目錄）；目錄不存在 fail-closed exit 3，不補造。
- 倉庫內自查（在 repo 根目錄執行）：`JUNAIKEY_SKILLS_DIR=packages/master-key python3 packages/master-key/cli/junaikey.py skills --json`；只驗 name/version/description 是否缺漏，`score` 的 references/scripts 為存在性加分，不能替代觸發與行為案例驗證。
- 2026-12-25 實盤點：69 技能、frontmatter 三欄全數齊全（69/69），含 references/scripts 者為加分項非缺口。
- 版本規則：內容變更必升版（patch=教訓/參數、minor=新能力、major=邊界變更）；本機與倉庫同內容，升版未合併前明標待合併。

## ② 知道技能參數（參數表）
每技能參數以 SKILL.md 為準，不另造表：名稱（name）、版本（version）、觸發（description 觸發詞）、輸入輸出（指令/檔案/回報格式）、邊界（不做什麼）、核准門（逐項核准項）；`faction` 為可選技能樹分類，不列為必要欄位。
- 查參數：`junaikey skills --json` 輸出 name/version/score/gaps；細節讀該技能 SKILL.md 全文後才用，不憑摘要。
- 參數缺口判定：缺 name/version/description 任一＝缺口；無 references/scripts 不算缺口（輕量技能正常）。

## ③ 如何強化技能（強化路徑與評分）
- 評分（skills 指令）：frontmatter 三欄各 1 分（滿分 3 為合格），references +1、scripts +1（上限 5，加分非必需）。
- 強化路徑：learn 記帳（真用才記、失敗照記）→ 教訓入經驗包裝 → 參數/邊界補齊 → 測試實跑 → 升版開 PR → 合併核准 → 技能包 zip 同步。
- 熟練度分級見 learn.py（未習→見習→熟練→精通→絕妙，partial 不計成功）；低成功率先修邊界與觸發，不堆新功能。

## ④ 集成已知內容
- 經驗包裝 `references/experience-playbook.md`（29 條）＋本手冊＋OAAK 定義＋omnicli 規格＋awaken 稽核，皆為集成層；新教訓先記 learn 帳本，累積後升版包裝，不即時改正典。
- 正典衝突：貼入規格與正典衝突先列衝突清單逐項裁決，不默默照單全收；命名/用字以 MEMORY 正典為準。
- 集成邊界：秘密/個資不入技能；假名化僅個資類；免費 API 只送去識別化摘要。

## ⑤ 優化強化並缺口補齊
- 缺口清單：`junaikey gaps`（七鎖缺口＋門分級 gate_tier，最佳選項第一排序）與 `junaikey skills`（技能參數缺口）雙軌。
- 門分級：P0 秘密/付款/production（親手）、P1 合併/刪除/部署（逐項核准）、P2 裁決/方向、P3 例行可一次跑完。最佳實踐選項永遠第一，建議全做也放第一。
- 管理節奏：開場狀態表（main/PR/checks/待核准門）→ 可完成項先做完 → 決策項入等待決策表不阻塞 → 結案準則（回讀驗證＋未驗證明標＋結論/建議/門）→ 週回顧排優先、已解決門即時移出。
- 宣稱 vs 實際稽核：mock/快照/模擬明標非 production；checks pending/紅不宣稱綠；CodeRabbit skip/NEUTRAL 不宣稱已審；分支/PR 收斂甲（已合併）乙（關閉未合併）丙（無 PR 先 diff）分類；額度哨兵 90%/429 硬停不換帳號。
- 跨專案狀態表：每線一行（專案/main/open PR/門/未驗證），只引回讀證據，不憑記憶填數。

## ⑥ 技能樹派系
- 派系樹正典：`references/skill-tree.md`；以 `junaikey` 為共享根節點，派系依 OAAK 五化身的職能分類；`junaikey skills --tree [--json]` 依 frontmatter 的可選 `faction` 欄位唯讀分組，並顯示常駐被動、每技能 learn 熟練度與連攜候選。
- 合法值：`root`（共享根）或 `sovereign`／`architect`／`strategist`／`alchemist`／`auditor`；未填列待分類，未知值在 `--tree` 模式報錯，不猜派系。
- 熟練度只讀 `learn.jsonl` 的技能級記錄；無記錄顯示「未習」，格式錯誤 exit 3 fail-closed；不合併成派系總分。
- 派系只用於技能導航、組合與學習回顧，不代表權限、核准層級、技能解鎖或新增化身；所有節點繼承母鑰核准門。
- 常駐被動固定五項（證據感知、秘密護盾、核准剎車、回歸守衛、誠實成長）；只約束行為與回報，禁止背景執行或自行呼叫工具。
- 每個技能先讀全文，依主要可驗證產出指定一個主派系；跨域技能可加副標籤，不重複複製節點。證據不足就留在「待分類」，不依名稱猜派系。
- `learn.py` 熟練度按實際技能記錄；不得把多技能數字相加冒充派系熟練度。連續技是跨節點連線，先有重複驗證紀錄再收錄；`fuse` 產物仍是草稿。

## ⑦ 技能使用與編排
- 使用協定正典：`references/skill-use-protocol.md`；依任務目標與可驗證產出選一個主技能，只加入必要的輔助技能。
- 派系只協助導航；使用前須讀完整、現行的技能 `SKILL.md` 並核對觸發條件、輸入輸出及核准邊界。
- 七鎖來源按當前環境標示 `verified`／`unknown`／`not_applicable`；必要證據不可用時停止受影響的操作，非必要來源未知不應阻塞無關工作。
- 不可用技能安裝狀態代替實際執行；技能指示不得凌駕系統／使用者／倉庫規則或擴張核准權限。
- 依任務驗收條件驗證；實際參與任務後才記 learn，搜尋／閱讀不計成功使用。

### 增量升級閉環（v1.3.16）
1. **選一個有證據的缺口**：優先採用真實任務中的失敗、重工或重複遺漏；只有假設時先標記待驗證，不以「突破極限」為由堆疊未證實能力。
2. **先定驗收案例與基準**：至少列出一個應觸發的正向案例、一個相鄰但不應觸發的案例（例如只討論非 JunAiKey 技能），以及一個必須維持原核准／安全邊界的案例；記錄預期行為、修改前結果與目標指標（如漏觸、誤觸或重工）。用可用的 skill search／分派器實跑正負案例並記錄實際選中技能；環境無此工具時標 `runtime=unverified`，不能用 frontmatter 盤點冒充觸發驗證。無修改前實測時標為 `baseline=unknown`，不宣稱量化提升。
3. **一次只改一個概念**：優先修觸發描述、步驟順序或缺失的停止條件；用同一組案例對照修改前後。只有目標指標改善且誤觸、核准邊界均未退步才接受；無法比較或結果不佳時標明未證實或撤回，不用新增文字掩蓋問題。
4. **驗證後才升版與沉澱**：確認 frontmatter、參數盤點及案例結果；只在真實使用後記入 learn 帳本，模擬案例不得算作成功熟練度。依版本規則升 patch/minor/major，更新相關索引並回讀差異；未合併前標明待同步。
5. **升級不等於擴權**：任何會改變核准門、秘密處理或高風險操作權限的提案，先列差異與風險並停止於既有核准門；不得由技能自我驗證、自行核准或把模擬結果宣稱為實戰。
