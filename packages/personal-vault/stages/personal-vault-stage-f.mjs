// 個人聖櫃階段 F（2026-12-17）：#86 合併後待觸發事項就緒系統
// F 計畫：文件/證件待指定入櫃、ScaleDown/Gemini key 建立後入櫃、
// itch.io 登入修復後更新標籤、每週健康檢查首次 2026-12-21。
// 原則：觸發未發生不預登記、不臆測；確認只收 metadata（env 變數名/日期/參照），
// 不收任何密鑰值；產出僅為 A3 提案草稿，入櫃仍人類逐項核准。

import { createEntry, validateEntry } from "./personal-vault.mjs";
import { buildWeeklyReport, HEALTH_SCHEDULE } from "./personal-vault-health-schedule.mjs";

export const F_ITEMS = Object.freeze([
  { id: "document-designation", category: "document", title: "文件類待指定入櫃",
    trigger: "human-designation", owner: "DingJun",
    required: ["name", "sourceRef", "documentType", "project", "storageRef"] },
  { id: "certificate-designation", category: "certificate", title: "證件類待指定入櫃",
    trigger: "human-designation", owner: "DingJun",
    required: ["name", "sourceRef", "certificateType", "validUntil", "originalLocationRef"] },
  { id: "scaledown-key", category: "api", title: "ScaleDown API 待建立入櫃",
    trigger: "key-created-env-injected", owner: "DingJun", envVarName: "SCALEDOWN_API_KEY",
    required: ["envVarName", "createdAt"] },
  { id: "gemini-key", category: "api", title: "Gemini API 待建立入櫃",
    trigger: "key-created-env-injected", owner: "DingJun", envVarName: "GEMINI_API_KEY",
    required: ["envVarName", "createdAt"] },
  { id: "itchio-repair", category: "password", title: "itch.io 登入修復後更新標籤",
    trigger: "login-repaired-or-github-only-accepted", owner: "DingJun",
    required: ["resolution"] },
  { id: "weekly-health-first", category: null, title: "每週健康檢查首次執行",
    trigger: "schedule", owner: "排程", firstRun: "2026-12-21",
    required: [] },
]);

const isHuman = (a) => a?.type === "human" && !!a.id;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function assertHuman(actor, what) {
  if (!isHuman(actor)) throw new Error(`${what}只准人類確認，AI 不得代確認（fail-closed）`);
}
function assertNoSecretish(obj) {
  // 借 createEntry/validateEntry 掃描：以 api 草稿驗證禁止欄位與疑似值
  const probe = { name: "probe", category: "api", sourceRef: "probe", status: "使用中", ...obj };
  const errs = validateEntry(probe).filter((e) => e.includes("禁止欄位") || e.includes("疑似密鑰值"));
  if (errs.length) throw new Error(errs.join("；"));
}

// key 建立確認：只登記 env 變數名與建立日，產出 A3 提案草稿（不落盤）。
export function confirmKeyCreated(itemId, confirmation = {}, actor) {
  assertHuman(actor, "key 建立確認");
  const item = F_ITEMS.find((i) => i.id === itemId && i.trigger === "key-created-env-injected");
  if (!item) throw new Error(`非待建鑰項目：${itemId}`);
  assertNoSecretish(confirmation);
  if (confirmation.envVarName !== item.envVarName)
    throw new Error(`envVarName 須為 ${item.envVarName}（只登記變數名，不收值）`);
  if (!DATE_RE.test(confirmation.createdAt ?? "")) throw new Error("createdAt 須為 YYYY-MM-DD");
  const service = itemId === "scaledown-key" ? "ScaleDown" : "Gemini";
  const draft = createEntry("api", {
    name: `${service} API`, service,
    purpose: itemId === "scaledown-key" ? "JunAiKey ScaleDown 路由" : "JunAiKey Gemini Decision 路由",
    environment: "正式", envVarName: item.envVarName,
    sourceRef: `環境變數 ${item.envVarName}（值不入櫃）`,
    rotationDays: 90, accessLevel: "一般", status: "使用中",
    lastCheckedAt: confirmation.createdAt,
    tags: ["junaikey", "僅本人"],
    note: `key 建立日 ${confirmation.createdAt}，待 live verify 後更新`,
  }, new Date(`${confirmation.createdAt}T00:00:00+08:00`));
  return { itemId, state: "ready-for-proposal", draft, applied: false,
    next: "經 A3 提案→人類逐項核准入櫃" };
}

// 文件/證件指定：人類指定 metadata，驗證必填與範本，產出提案草稿。
export function designateEntry(itemId, metadata = {}, actor) {
  assertHuman(actor, "文件/證件指定");
  const item = F_ITEMS.find((i) => i.id === itemId && i.trigger === "human-designation");
  if (!item) throw new Error(`非待指定項目：${itemId}`);
  for (const f of item.required)
    if (!metadata[f]) throw new Error(`指定缺必填 metadata：${f}（不臆測填入）`);
  const draft = createEntry(item.category, {
    status: "使用中", tags: ["僅本人"], ...metadata,
  });
  return { itemId, state: "ready-for-proposal", draft, applied: false,
    next: "經 A3 提案→人類逐項核准入櫃" };
}

// itch.io 處置：password-repaired（已存密碼修復）或 github-only（接受 GitHub 登入定版）。
// 只產出標籤更新提案草稿；未確認維持待修復。
export function resolveItchIo(resolution, actor) {
  assertHuman(actor, "itch.io 登入處置確認");
  if (!["password-repaired", "github-only"].includes(resolution))
    throw new Error("resolution 須為 password-repaired 或 github-only");
  return {
    itemId: "itchio-repair", state: "ready-for-proposal", applied: false,
    updateDraft: {
      match: { category: "password", name: "itch.io 登入" },
      removeTags: ["待修復"],
      loginMethod: resolution === "github-only" ? "GitHub" : "密碼",
      note: resolution === "github-only"
        ? "DingJun 定版以 GitHub 登入 itch.io，已存密碼不再使用"
        : "itch.io 已存密碼已修復並驗證登入",
    },
    next: "經 A3 提案→人類逐項核准更新標籤",
  };
}

// F 全貌判定：依現有條目與確認紀錄，不臆測觸發已發生。
export function evaluateStageF({ entries = [], confirmations = {}, now = new Date() } = {}) {
  const has = (cat, name) => entries.some((e) => e.category === cat && e.name === name);
  const items = F_ITEMS.map((item) => {
    let state = "blocked", detail = "觸發未發生，不預登記";
    if (item.id === "document-designation" && entries.some((e) => e.category === "document"))
      { state = "done"; detail = "文件類已入櫃"; }
    else if (item.id === "certificate-designation" && entries.some((e) => e.category === "certificate"))
      { state = "done"; detail = "證件類已入櫃"; }
    else if (item.id === "scaledown-key" && has("api", "ScaleDown API"))
      { state = "done"; detail = "已入櫃"; }
    else if (item.id === "gemini-key" && has("api", "Gemini API"))
      { state = "done"; detail = "已入櫃"; }
    else if (item.id === "itchio-repair") {
      const e = entries.find((x) => x.category === "password" && x.name === "itch.io 登入");
      if (e && !(e.tags ?? []).includes("待修復")) { state = "done"; detail = "待修復標籤已移除"; }
      else detail = "GitHub 登入可用；已存密碼待修復或定版 GitHub-only";
    } else if (item.id === "weekly-health-first") {
      const today = now.toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" });
      state = today >= item.firstRun ? "due" : "scheduled";
      detail = `首次 ${item.firstRun}（${HEALTH_SCHEDULE.id}）`;
    }
    if (state === "blocked" && confirmations[item.id]) {
      state = "ready"; detail = "觸發已確認，待提案逐項核准";
    }
    return { id: item.id, title: item.title, trigger: item.trigger, owner: item.owner, state, detail };
  });
  const counts = {};
  for (const i of items) counts[i.state] = (counts[i.state] ?? 0) + 1;
  return { items, counts, secretsTouched: false };
}

// 首次健康檢查預覽（最小揭露，同 D2 彙總）。
export function previewWeeklyHealth({ entries = [], skipped = [] } = {}, now = new Date()) {
  return buildWeeklyReport({ entries, skipped }, now);
}
