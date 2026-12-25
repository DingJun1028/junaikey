# JunAiKey 管理手冊（技能管理五項，2026-12-25 定版）

管理技能＝①能管理技能 ②知道技能參數 ③如何強化技能 ④集成已知內容 ⑤優化強化並缺口補齊。

## ① 能管理技能（註冊／版本／狀態盤點）
- 註冊表正典：`~/workspace/custom-skills/<slug>/SKILL.md` frontmatter（name/version/description）；倉庫同步 `DingJun1028/junaikey` `packages/master-key/skill/`（合併逐項核准）。
- 盤點指令：`junaikey skills [--json]`（唯讀實盤點，`JUNAIKEY_SKILLS_DIR` 可換根目錄）；目錄不存在 fail-closed exit 3，不補造。
- 2026-12-25 實盤點：69 技能、frontmatter 三欄全數齊全（69/69），含 references/scripts 者為加分項非缺口。
- 版本規則：內容變更必升版（patch=教訓/參數、minor=新能力、major=邊界變更）；本機與倉庫同內容，升版未合併前明標待合併。

## ② 知道技能參數（參數表）
每技能參數以 SKILL.md 為準，不另造表：名稱（name）、版本（version）、觸發（description 觸發詞）、輸入輸出（指令/檔案/回報格式）、邊界（不做什麼）、核准門（逐項核准項）。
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
