// 個人聖櫃階段 G（2026-12-17）：觸發驅動逐項核准入櫃＋live verify＋健康首次核對
// G 計畫（建設表）：DingJun 指定文件/證件 → 提案入櫃；建立 ScaleDown/Gemini key
// 注入 env → 確認後提案入櫃＋live verify；itch.io 處置 → 提案更新標籤；
// 2026-12-21 每週健康首次執行後核對彙總與去重。
// 原則：觸發未發生不提案、不預登記；觸發確認只准人類且只收 metadata；
// 觸發只產 A3 提案，入櫃/更新仍人類逐項核准（hash 綁定、單次、1 小時逾期）；
// 同一觸發重送冪等去重，不重複提案；live verify 只登記結果/方法/日期，
// 不收密鑰值，結果更新同樣走提案；健康核對最小揭露、雜湊去重。

import { F_ITEMS, confirmKeyCreated, designateEntry, resolveItchIo, evaluateStageF }
  from "./personal-vault-stage-f.mjs";
import { buildWeeklyReport, shouldNotify } from "./personal-vault-health-schedule.mjs";
import { hashOf } from "./personal-vault-ai.mjs";
import { validateEntry } from "./personal-vault.mjs";

export const G_STATES = Object.freeze(
  ["waiting", "proposed", "applied", "rejected", "expired", "verified", "verify-failed"]);
const AI = { type: "ai", id: "muse-stage-g" };
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const VERIFY_METHODS = ["env-presence", "provider-ping", "human-confirmed"];
const clone = (v) => JSON.parse(JSON.stringify(v));
const isHuman = (a) => a?.type === "human" && !!a.id;

export class PersonalVaultStageG {
  #vault; #now; #items = new Map(); #seen = new Map(); #audit = []; #seq = 0;
  #health = null;

  constructor({ vaultAI, now = () => new Date() } = {}) {
    if (!vaultAI) throw new Error("須注入 PersonalVaultAI（A3 提案核准介面）");
    this.#vault = vaultAI; this.#now = now;
    for (const item of F_ITEMS)
      this.#items.set(item.id, { itemId: item.id, state: "waiting",
        proposalId: null, proposalHash: null, entryId: null, verify: null });
  }

  #log(actor, action, detail = {}) {
    this.#audit.push({ seq: ++this.#seq, at: this.#now().toISOString(),
      actorType: actor.type, actorId: actor.id, action, ...detail });
  }
  auditLog(actor) {
    if (!actor?.type || !actor?.id) throw new Error("actor 須為 {type,id}");
    return clone(this.#audit);
  }
  stateOf(itemId) {
    const s = this.#items.get(itemId);
    if (!s) throw new Error(`未知 G 項目：${itemId}`);
    return clone(s);
  }

  // 觸發入口：人類確認觸發已發生（payload 為 F 確認 metadata），產 A3 提案。
  // 冪等：同 itemId＋同 payload 雜湊重送回既有提案，不重複提案；
  // 已 applied/verified 的項目再觸發拒絕；提案 rejected/expired 後可重新觸發。
  fireTrigger(actor, itemId, payload = {}) {
    if (!isHuman(actor)) throw new Error("觸發確認只准人類，AI 不得代確認（fail-closed）");
    const item = F_ITEMS.find((i) => i.id === itemId);
    if (!item) throw new Error(`未知 G 項目：${itemId}`);
    if (itemId === "weekly-health-first")
      throw new Error("健康首次以 reconcileWeeklyHealth 核對，不走觸發提案");
    const st = this.#items.get(itemId);
    if (["applied", "verified"].includes(st.state))
      throw new Error(`${itemId} 已入櫃，不重複觸發`);
    const key = hashOf({ itemId, payload });
    if (this.#seen.has(key) && st.state === "proposed") {
      this.#log(actor, "trigger.duplicate", { itemId, proposalId: st.proposalId, result: "deduped" });
      return { itemId, state: st.state, proposalId: st.proposalId,
        proposalHash: st.proposalHash, deduped: true, applied: false,
        next: "人類逐項核准既有提案" };
    }
    // F 驗證（必填/env 名/禁止欄位）在此把關，非法觸發不產提案
    let proposal;
    if (item.trigger === "key-created-env-injected") {
      const { draft } = confirmKeyCreated(itemId, payload, actor);
      proposal = this.#vault.proposeCreate(AI, draft.category, draft);
    } else if (item.trigger === "human-designation") {
      const { draft } = designateEntry(itemId, payload, actor);
      proposal = this.#vault.proposeCreate(AI, draft.category, draft);
    } else { // itchio-repair
      const { updateDraft } = resolveItchIo(payload.resolution, actor);
      const target = this.#vault.list(AI, { category: "password", query: "itch.io" })
        .find((e) => e.name === updateDraft.match.name);
      if (!target) throw new Error("itch.io 條目不存在，無法提案更新標籤（fail-closed）");
      proposal = this.#vault.proposeUpdate(AI, target.id, {
        tags: (target.tags ?? []).filter((t) => !updateDraft.removeTags.includes(t)),
        loginMethod: updateDraft.loginMethod, note: updateDraft.note,
        lastCheckedAt: this.#now().toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" }),
      });
    }
    this.#seen.set(key, proposal.proposalId);
    Object.assign(st, { state: "proposed", proposalId: proposal.proposalId,
      proposalHash: proposal.hash, triggerKey: key });
    this.#log(actor, "trigger.proposed", { itemId, proposalId: proposal.proposalId,
      hash: proposal.hash, result: "pending-approval" });
    return { itemId, state: "proposed", proposalId: proposal.proposalId,
      proposalHash: proposal.hash, deduped: false, applied: false,
      next: "人類逐項核准（approveTrigger）" };
  }

  // 人類逐項核准觸發提案 → A3 套用；核准者與觸發確認者可同人（提案者為 AI）。
  approveTrigger(approver, itemId, approvalHash) {
    if (!isHuman(approver)) throw new Error("核准只准人類（fail-closed）");
    const st = this.#items.get(itemId);
    if (!st || st.state !== "proposed")
      throw new Error(`${itemId} 無待核准提案（state=${st?.state ?? "未知"}）`);
    try {
      const applied = this.#vault.approveAndApply(approver, st.proposalId, approvalHash);
      Object.assign(st, { state: "applied", entryId: applied.id });
      this.#log(approver, "trigger.applied", { itemId, proposalId: st.proposalId,
        entryId: applied.id, result: "applied" });
      return { itemId, state: "applied", entryId: applied.id, entry: applied };
    } catch (e) {
      if (/逾期/.test(e.message)) st.state = "expired";
      this.#log(approver, "trigger.apply-denied", { itemId, result: "denied" });
      throw e;
    }
  }

  rejectTrigger(approver, itemId) {
    if (!isHuman(approver)) throw new Error("駁回只准人類（fail-closed）");
    const st = this.#items.get(itemId);
    if (!st || st.state !== "proposed") throw new Error(`${itemId} 無待核准提案`);
    this.#vault.rejectProposal(approver, st.proposalId);
    st.state = "rejected";
    this.#log(approver, "trigger.rejected", { itemId, proposalId: st.proposalId, result: "rejected" });
    return { itemId, state: "rejected" };
  }

  // live verify 登記：僅 key 項目入櫃後；只收結果/方法/日期，密鑰欄位拒絕。
  // ok → 提案更新 lastCheckedAt＋「已驗證」標籤；failed → 提案加「待修復」標籤。
  // 兩者皆不自動套用，仍人類逐項核准（approveVerify）。
  recordLiveVerify(actor, itemId, { result, method, checkedAt, ...rest } = {}) {
    if (!actor?.type || !actor?.id) throw new Error("actor 須為 {type,id}");
    const item = F_ITEMS.find((i) => i.id === itemId && i.trigger === "key-created-env-injected");
    if (!item) throw new Error(`非待 live verify 項目：${itemId}`);
    const st = this.#items.get(itemId);
    if (!["applied", "verify-failed"].includes(st.state))
      throw new Error(`${itemId} 尚未入櫃，不可 live verify（state=${st.state}）`);
    if (!["ok", "failed"].includes(result)) throw new Error("result 須為 ok 或 failed");
    if (!VERIFY_METHODS.includes(method))
      throw new Error(`method 須為 ${VERIFY_METHODS.join("/")}`);
    if (!DATE_RE.test(checkedAt ?? "")) throw new Error("checkedAt 須為 YYYY-MM-DD");
    const probe = { name: "probe", category: "api", sourceRef: "probe", status: "使用中", ...rest };
    const errs = validateEntry(probe).filter((e) => e.includes("禁止欄位") || e.includes("疑似密鑰值"));
    if (errs.length) throw new Error(errs.join("；"));
    const entry = this.#vault.get(AI, st.entryId);
    const tags = new Set(entry.tags ?? []);
    if (result === "ok") { tags.add("已驗證"); tags.delete("待修復"); }
    else { tags.add("待修復"); tags.delete("已驗證"); }
    const proposal = this.#vault.proposeUpdate(AI, st.entryId, {
      tags: [...tags], lastCheckedAt: checkedAt,
      note: result === "ok"
        ? `live verify 通過（${method}，${checkedAt}），密鑰值未經聖櫃`
        : `live verify 未通過（${method}，${checkedAt}），待修復，密鑰值未經聖櫃`,
    });
    st.verify = { result, method, checkedAt, proposalId: proposal.proposalId,
      proposalHash: proposal.hash, applied: false };
    this.#log(actor, "verify.proposed", { itemId, result, method,
      proposalId: proposal.proposalId, hash: proposal.hash });
    return { itemId, state: st.state, verify: clone(st.verify), applied: false,
      next: "人類逐項核准（approveVerify）" };
  }

  approveVerify(approver, itemId, approvalHash) {
    if (!isHuman(approver)) throw new Error("核准只准人類（fail-closed）");
    const st = this.#items.get(itemId);
    if (!st?.verify || st.verify.applied) throw new Error(`${itemId} 無待核准 verify 提案`);
    const applied = this.#vault.approveAndApply(approver, st.verify.proposalId, approvalHash);
    st.verify.applied = true;
    st.state = st.verify.result === "ok" ? "verified" : "verify-failed";
    this.#log(approver, "verify.applied", { itemId, result: st.verify.result, entryId: applied.id });
    return { itemId, state: st.state, entry: applied };
  }

  // 健康首次核對：12-21 前拒絕（不預核對）；產報告、與預期三類計數交叉比對、
  // 雜湊去重（同上次安靜）、最小揭露檢查（報告不得含存放參照/備註欄位名）。
  reconcileWeeklyHealth(actor, { entries = [], skipped = [], expected = null,
    previousHash = null } = {}, now = this.#now()) {
    if (!actor?.type || !actor?.id) throw new Error("actor 須為 {type,id}");
    const today = now.toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" });
    const first = F_ITEMS.find((i) => i.id === "weekly-health-first").firstRun;
    if (today < first)
      throw new Error(`健康首次 ${first} 未到，不預核對（今日 ${today}）`);
    const report = buildWeeklyReport({ entries, skipped }, now);
    const text = JSON.stringify(report);
    if (/sourceRef|storageRef|vaultRef|"note"/.test(text))
      throw new Error("健康報告含存放參照/備註，拒絕核對（最小揭露 fail-closed）");
    const actual = { total: report.total, due: report.due.length,
      pending: report.pending.length, repair: report.repair.length };
    const diffs = [];
    if (expected) for (const k of Object.keys(actual))
      if (expected[k] !== undefined && expected[k] !== actual[k])
        diffs.push({ field: k, expected: expected[k], actual: actual[k] });
    const notify = shouldNotify(report, previousHash);
    this.#health = { reconciledAt: now.toISOString(), hash: report.hash,
      actual, diffs, notify };
    const st = this.#items.get("weekly-health-first");
    st.state = "applied"; st.entryId = null;
    this.#log(actor, "health.reconciled", { hash: report.hash,
      findingCount: report.findingCount, diffCount: diffs.length, notify });
    return { itemId: "weekly-health-first", state: "applied", report,
      actual, diffs, notify, deduped: !notify && report.findingCount > 0 };
  }

  // G 全貌：F 判定（依現有條目）× G 觸發狀態，觸發未發生明示 waiting。
  evaluate({ entries = [], now = this.#now() } = {}) {
    const f = evaluateStageF({ entries, now });
    const items = f.items.map((i) => ({ ...i, gState: this.#items.get(i.id).state }));
    const counts = {};
    for (const i of items) counts[i.gState] = (counts[i.gState] ?? 0) + 1;
    return { items, counts, health: clone(this.#health), secretsTouched: false };
  }
}
