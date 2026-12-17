// 個人聖櫃階段 H（2026-12-17）：觸發實跑準備
// H 計畫（建設表）：任一觸發發生即以 G 機制提案→逐項核准入櫃；key 入櫃後
// live verify；2026-12-21 健康首次核對；六項全 applied/verified 後封裝同步
// junaikey repo 開 PR。
// 本階段只做實跑準備，不假造觸發：行動卡（人類要做什麼/給什麼欄位）、
// preflight（env 只收布林存在性、拒絕值）、payload 欄位名 dry-run（不產提案、
// 不落盤、不算觸發）、完成門（未全 applied/verified 不得開同步 PR）。

import { F_ITEMS } from "./personal-vault-stage-f.mjs";

export const H_CARDS = Object.freeze(F_ITEMS.map((item) => Object.freeze({
  itemId: item.id, title: item.title, owner: item.owner, trigger: item.trigger,
  humanAction: {
    "document-designation": "指定一份文件入櫃（只給 metadata，文件本體不入櫃）",
    "certificate-designation": "指定一張證件入櫃（只給 metadata，證件號碼永不入櫃）",
    "scaledown-key": "建立 ScaleDown key 並注入環境變數 SCALEDOWN_API_KEY（值不經對話/聖櫃）",
    "gemini-key": "建立 Gemini key 並注入環境變數 GEMINI_API_KEY（值不經對話/聖櫃）",
    "itchio-repair": "定版 itch.io 處置：修復已存密碼，或接受 GitHub-only 登入",
    "weekly-health-first": "無需動作；2026-12-21 排程首次執行後核對彙總與去重",
  }[item.id],
  requiredInputs: [...item.required],
  forbiddenInputs: ["任何密鑰/密碼/token 值", "證件號碼", "含密鑰的連結"],
  sequence: item.id === "weekly-health-first"
    ? ["排程執行", "reconcileWeeklyHealth 核對", "差異/通知判定"]
    : item.trigger === "key-created-env-injected"
      ? ["人類確認觸發 fireTrigger", "逐項核准 approveTrigger 入櫃",
         "live verify recordLiveVerify", "逐項核准 approveVerify"]
      : ["人類確認觸發 fireTrigger", "逐項核准 approveTrigger 入櫃/更新"],
  acceptance: item.trigger === "key-created-env-injected"
    ? "state=verified（或 verify-failed 標待修復）"
    : "state=applied",
})));

// preflight：只判斷「訊號」，不觸發、不提案。
// envPresence 只准布林（存在性），傳入字串等值一律拒絕（防密鑰值誤傳）。
export function preflight({ entries = [], envPresence = {}, now = new Date() } = {}) {
  for (const [k, v] of Object.entries(envPresence))
    if (typeof v !== "boolean")
      throw new Error(`envPresence.${k} 只准布林存在性，拒絕接收值（fail-closed）`);
  const today = now.toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" });
  const has = (cat, name) => entries.some((e) => e.category === cat && e.name === name);
  const items = F_ITEMS.map((item) => {
    let signal = "none", detail = "觸發未發生，維持 waiting，不預登記";
    if (item.trigger === "key-created-env-injected") {
      if (has("api", item.id === "scaledown-key" ? "ScaleDown API" : "Gemini API"))
        { signal = "done"; detail = "已入櫃"; }
      else if (envPresence[item.envVarName] === true)
        { signal = "signal-detected"; detail = `${item.envVarName} 存在訊號；仍須人類確認建立日才觸發，不自動提案`; }
      else detail = `${item.envVarName} 未偵測到存在訊號，待 DingJun 建立注入`;
    } else if (item.id === "weekly-health-first") {
      const days = Math.round((Date.parse(item.firstRun) - Date.parse(today)) / 86400000);
      signal = days <= 0 ? "due" : "scheduled";
      detail = days <= 0 ? "首次已到，可核對" : `首次 ${item.firstRun}，還有 ${days} 天，不預核對`;
    } else if (item.id === "itchio-repair") {
      const e = entries.find((x) => x.category === "password" && x.name === "itch.io 登入");
      if (e && !(e.tags ?? []).includes("待修復")) { signal = "done"; detail = "待修復標籤已移除"; }
      else detail = "待 DingJun 定版 password-repaired 或 github-only";
    } else if (entries.some((e) => e.category === item.category)) {
      signal = "done"; detail = "該類已入櫃";
    }
    return { itemId: item.id, signal, detail };
  });
  return { at: now.toISOString(), items,
    readyToFire: items.filter((i) => i.signal === "signal-detected").map((i) => i.itemId),
    secretsTouched: false, triggered: false };
}

// payload 欄位名 dry-run：只收欄位名陣列，檢查缺漏/多餘/禁止欄位名。
// 不收值、不產提案、不落盤、不算觸發——實跑前先驗形狀。
const FORBIDDEN_KEY_RE = /^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;
export function dryRunPayloadShape(itemId, fieldNames = []) {
  const item = F_ITEMS.find((i) => i.id === itemId);
  if (!item) throw new Error(`未知 H 項目：${itemId}`);
  if (!Array.isArray(fieldNames) || fieldNames.some((f) => typeof f !== "string"))
    throw new Error("dry-run 只收欄位名陣列（字串），不收值");
  const forbidden = fieldNames.filter((f) => FORBIDDEN_KEY_RE.test(f));
  const missing = item.required.filter((f) => !fieldNames.includes(f));
  const extra = fieldNames.filter((f) => !item.required.includes(f) && !forbidden.includes(f));
  return { itemId, ok: !missing.length && !forbidden.length, missing, extra, forbidden,
    triggered: false, proposalCreated: false,
    next: missing.length || forbidden.length
      ? "補齊必填欄位名並移除禁止欄位後再實跑"
      : "形狀合格；觸發發生時由人類 fireTrigger 實跑" };
}

// 完成門：六項全 applied/verified 才准封裝同步 junaikey repo 開 PR。
export function completionGate(gStates = {}) {
  const blockers = F_ITEMS.filter((item) => {
    const s = gStates[item.id] ?? "waiting";
    return item.trigger === "key-created-env-injected"
      ? s !== "verified" : s !== "applied";
  }).map((item) => ({ itemId: item.id, state: gStates[item.id] ?? "waiting",
    need: item.trigger === "key-created-env-injected" ? "verified" : "applied" }));
  return { repoSyncPrAllowed: blockers.length === 0, blockers,
    note: blockers.length
      ? "未全 applied/verified，不開同步 PR（不假造完成）"
      : "六項完成，可封裝同步 junaikey repo 開 PR，合併仍逐項核准" };
}
