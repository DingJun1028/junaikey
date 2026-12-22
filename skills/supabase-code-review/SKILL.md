---
name: supabase-code-review
version: 2.4.0-junaikey.1
description: Supabase Postgres & RLS 程式審查（JunAiKey 適配，code-review-debugging-kit 單支安全子集）
---

# Supabase Code Review（JunAiKey 適配）

來源：frederick659/code-review-debugging-kit `supabase-code-review` v2.4.0（MIT，2026-12-21 建倉）。只取審查清單模式；上游 scripts/node_modules/package.json 未安裝、未執行（泛用 tsconfig 檢查，與 Supabase 無關）。

## 審查清單
1. RLS：每表啟用、policy 逐操作（SELECT/INSERT/UPDATE/DELETE）審查；deny-all 是否刻意；anon/authenticated/service_role 權限分列；column-level grant（如 profiles.role 不可改）。
2. Migration：lock_timeout/statement_timeout、CONCURRENTLY 索引、冪等（IF NOT EXISTS）、回滾路徑；production 套用逐項核准、先備份驗證。
3. 型別邊界：strict、noUncheckedIndexedAccess；外部輸入以 @sinclair/typebox 驗證（不用 Zod）。
4. 錯誤處理：結構化錯誤不吞例外；AbortSignal/逾時貫穿查詢。
5. Secret：service/secret key 不入前端/碼/對話；publishable/anon 與 secret 分清；apikey header placement。
6. 效能：索引對應查詢形狀、N+1、Realtime/pgmq/pgvector 用量在免費層內。

## 邊界
唯讀審查預設；合併、部署、migration、secret 操作逐項核准。發現先回報證據，不自行改 production。
