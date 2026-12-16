# @junaikey/task-archive

任務記憶／斷線接手（ichenpipi/task-archive 模式，原生實作，不 vendoring、不安裝 skill/plugin）。

- `createTask` / `checkpoint`：計畫、決策、已排除路徑、里程碑存檔
- `addEvidence`：證據以 SHA-256＋bytes 記 metadata
- `resume`：新 session 接手，舊 session 標 superseded，產精簡摘要
- `archivePaths` / `renderIndex`：`.agent-archive/tasks/YYYYMMDD_<slug>/`（meta.json／TASK.md／CHANGELOG.md／SESSIONS.md）＋ INDEX
- `doctor`：stale、missing/temp ref、closed 仍有 active session
- 疑似密鑰拒絕存檔；存檔不是核准，接手前驗證 live 檔案／版控
- TypeBox，不用 Zod
