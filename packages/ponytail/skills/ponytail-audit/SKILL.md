---
name: ponytail-audit
version: 5.4.0-junaikey.1
description: Ponytail 全倉稽核（JunAiKey 適配）。整倉 bug/安全/負載/缺測試/慢路徑/可刪合併拆分，排序白話報告；一次性、只報告不改碼。
---

# Ponytail Audit（JunAiKey 適配）

上游 DietrichGebert/ponytail 5.4.0（MIT），commit `c018488`。優先序：正確 > 安全 > 負載 > 測試 > 速度 > 精簡。

## 1. 先建圖
審指名資料夾/套件/全倉（未指名=全倉）。讀 README、部署/建置 config、依賴、入口（main/routes/handlers/jobs/CLI）、測試；判預期負載並明說。追主要流程進/存/出，完整讀高代價路徑（使用者輸入、金錢、auth、寫入、背景工作、跨程序共享）。大倉深入高代價處並明說未讀部分。

## 2. 查六類
Bug（邊界、呼叫者不一致、同規則兩處不同實作）、風險（注入/弱隨機/碼中密鑰/輸入未驗/資料遺失）、規模（競態、重複工、只長不縮、逐項查詢、O(n²)、共享狀態）、缺測試（風險邏輯無會紅的測試）、速度（大退步）、精簡（delete/reuse/stdlib/yagni/merge/split，依職責拆不依行數）。

## 3. 驗證
每項具體案例；稱未用前 grep 全樹含測試/fixture/config/字串與動態引用；標上限的 `shortcut:` 非發現（負載已跨除外）；最小修法優先刪碼；無品味與模糊擔憂。

## 4. 輸出（繁中白話）
先 `此倉做什麼：` 加負載假設。Must/Should/Nice 三組跨組編號，至多 20 項（省略數明說），每項四段：是什麼/問題/修法/不修後果，附檔案:行。
結尾 `Verdict:` 一行；`Lean: 可減 N 行、M 依賴。`（有才寫）；`Not checked:` 未讀/未跑部分。無發現：`Healthy. Nothing to fix.` 加查了什麼。只報告不改碼。
