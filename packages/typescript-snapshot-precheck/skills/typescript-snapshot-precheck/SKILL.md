---
name: typescript-snapshot-precheck
version: 0.1.0-junaikey.1
description: TypeScript 7.1 snapshot API agent 修改前預檢（JunAiKey 適配）。改 TS 檔落地前，先以 typescript/fs 分層檔案系統在記憶體套 proposed edit，比對 diagnostics 增量，新增錯誤擋下不寫磁碟。觸發詞：snapshot 預檢、修改前預檢、typescript/fs、7.1 API。
---

# TypeScript Snapshot Precheck（JunAiKey 適配）

來源：Microsoft 官方 TypeScript 7.1 公告（2026-12-17 stable；2026-12-25 查證 npm latest 7.1.2）。7.0 無穩定 programmatic API，7.1 以 entry points 恢復：`typescript/sync`、`typescript/async`、`typescript/fs`、`typescript/ast`（wasm 為 experimental，不用）。

## 工作流（agent 修改前預檢）
1. 前置：目標專案已裝 `typescript >=7.1`（未裝先停，不擅自升級專案依賴；升級逐項核准）。API 不讀 tsconfig，rootFiles 與 compilerOptions 必須顯式傳入——從專案 tsconfig 人工對映 strict/target/module/moduleResolution 等關鍵選項，明標對映範圍。
2. Base snapshot：`api.createSnapshot({ fileSystem: createFileSystemWithLib(baseFiles), createPrograms: [...] })`，記 base diagnostics（syntactic+semantic）。
3. Proposed：`before.update({ fileSystem: createFileSystemLayer(changedFilesOnly), ensurePrograms: [beforeProgram.id] })`——只送變更檔，不重送全專案、不寫磁碟。
4. 判定：proposed diagnostics 數 > base（或出現新 code）即擋下回報，不落地；相等或減少才進核准門落地。base 本已有錯時以增量判定，不要求清零。
5. 紀律：`API`/`Snapshot`/`Program` 皆 Disposable，用 `using` 或手動 dispose，否則 Go side 洩漏；不同 snapshot 的 program/checker/node 不可混用；磁碟變更需經 `fileNotifications` 告知 update，API 不自動 watch。

## 腳本
`scripts/precheck.mjs`：在目標專案目錄執行（以 cwd 的 node_modules 解析 typescript），輸入 JSON 檔 `{rootFiles, files, proposed}`（路徑相對 cwd，files 為 base 內容、proposed 為變更檔內容），輸出 JSON `{base, proposed, newCodes, pass}`，pass=false 時 exit 1。

```bash
node <skill>/scripts/precheck.mjs precheck-input.json
```

## 實測證據（2026-12-25，typescript 7.1.2，Node 24）
雙檔 in-memory 專案：base 0 診斷；proposed 壞編輯（型別錯誤）1 診斷（TS2322）被擋；proposed 好編輯 0 診斷；base snapshot 事後仍 0、磁碟無檔案寫入、program id 跨 snapshot 持久。注意 `ModuleKind`/`ModuleResolutionKind` 在 `typescript/sync` 匯出，不在 `typescript/ast`（實測踩坑）。

## 邊界
預檢只證明型別/語法診斷增量，不證明 runtime、build 設定、content mapper（.vue/.svelte 等需另案）或全專案 tsconfig 等價；落地、合併、依賴升級仍逐項核准。診斷不可信（選項對映缺漏）時明標，不假綠。
