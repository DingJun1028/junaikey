// 個人聖櫃階段 I（2026-12-17）：觸發實跑執行機制
// I 計畫（建設表）：依 H 手冊，任一觸發發生即 fireTrigger 提案→逐項核准入櫃
// →key live verify；2026-12-21 健康首次核對；completionGate 過門後封裝同步
// junaikey repo 開 PR。
// 本模組是執行編排層：把 H preflight／行動卡與 G 觸發機制串成單一步驟機，
// 強制步驟順序（未提案不得核准、未入櫃不得 verify、健康未到日不得核對）、
// 逐項核准不可批次、每步寫執行帳本（只記項目/步驟/結果/雜湊，不記 payload 值）。
// 觸發未發生時 plan() 只回 waiting 與下一步，不提案、不預登記、不假造觸發；
// 實際觸發仍須 DingJun 人類確認，密鑰值永不經此層。

import { F_ITEMS } from "./personal-vault-stage-f.mjs";
import { preflight, completionGate } from "./personal-vault-stage-h.mjs";

export const I_STEPS = Object.freeze(
  ["fire", "approve", "reject", "verify-record", "verify-approve", "health-reconcile"]);
const clone = (v) => JSON.parse(JSON.stringify(v));
const isHuman = (a) => a?.type === "human" && !!a.id;
const FORBIDDEN_KEY_RE = /^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;

export class PersonalVaultStageI {
  #g; #now; #ledger = []; #seq = 0;

  constructor({ stageG, now = () => new Date() } = {}) {
    if (!stageG) throw new Error("須注入 PersonalVaultStageG（G 觸發機制）");
    this.#g = stageG; this.#now = now;
  }

  #log(actor, itemId, step, result, detail = {}) {
    this.#ledger.push({ seq: ++this.#seq, at: this.#now().toISOString(),
      actorType: actor?.type ?? null, actorId: actor?.id ?? null,
      itemId, step, result, ...detail });
  }
  ledger() { return clone(this.#ledger); }

  // 目前每項的唯一下一步（依 G 狀態推導）；done 表示該項完成。
  nextStepOf(itemId, now = this.#now()) {
    const item = F_ITEMS.find((i) => i.id === itemId);
    if (!item) throw new Error(`未知 I 項目：${itemId}`);
    const st = this.#g.stateOf(itemId);
    if (itemId === "weekly-health-first") {
      if (st.state === "applied") return { step: "done", state: st.state };
      const today = now.toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" });
      return today >= item.firstRun
        ? { step: "health-reconcile", state: st.state }
        : { step: "waiting-schedule", state: st.state, firstRun: item.firstRun };
    }
    const isKey = item.trigger === "key-created-env-injected";
    switch (st.state) {
      case "waiting": case "rejected": case "expired":
        return { step: "fire", state: st.state,
          needs: "DingJun 人類確認觸發已發生（只給 metadata）" };
      case "proposed":
        return { step: "approve", state: st.state, proposalId: st.proposalId,
          proposalHash: st.proposalHash, needs: "DingJun 逐項核准（或 reject 駁回）" };
      case "applied":
        if (!isKey) return { step: "done", state: st.state };
        return st.verify && !st.verify.applied
          ? { step: "verify-approve", state: st.state,
              proposalHash: st.verify.proposalHash, needs: "DingJun 逐項核准 verify" }
          : { step: "verify-record", state: st.state,
              needs: "登記 live verify 結果/方法/日期（不收密鑰值）" };
      case "verify-failed":
        return st.verify && !st.verify.applied
          ? { step: "verify-approve", state: st.state, proposalHash: st.verify.proposalHash }
          : { step: "verify-record", state: st.state,
              needs: "修復後重新登記 live verify" };
      case "verified":
        return { step: "done", state: st.state };
      default:
        throw new Error(`未知 G 狀態：${st.state}`);
    }
  }

  // 執行計畫（唯讀）：H preflight 訊號 × I 下一步。plan 不觸發、不提案、不寫帳本。
  plan({ entries = [], envPresence = {}, now = this.#now() } = {}) {
    const pre = preflight({ entries, envPresence, now });
    const items = F_ITEMS.map((item) => {
      const signal = pre.items.find((i) => i.itemId === item.id);
      const next = this.nextStepOf(item.id, now);
      return { itemId: item.id, title: item.title, signal: signal.signal,
        signalDetail: signal.detail, state: next.state, nextStep: next.step,
        needs: next.needs ?? null,
        // 只有已提案待核准／健康到日可立即執行下一步；fire 仍待人類觸發確認
        executableNow: ["approve", "verify-approve", "health-reconcile"].includes(next.step) };
    });
    const gate = completionGate(Object.fromEntries(
      F_ITEMS.map((i) => [i.id, this.#g.stateOf(i.id).state])));
    return { at: now.toISOString(), items, gate,
      waitingCount: items.filter((i) => i.nextStep === "fire" || i.nextStep === "waiting-schedule").length,
      triggered: false, proposalCreated: false, secretsTouched: false };
  }

  // 單步執行：順序強制＋逐項（itemId 不准陣列批次）＋人類把關沿用 G。
  // payload 只透傳給 G/F 驗證，帳本不記 payload 值。
  executeStep(actor, itemId, step, payload = {}) {
    if (Array.isArray(itemId))
      throw new Error("逐項執行，不准批次（每項核准各自進行）");
    if (!I_STEPS.includes(step)) throw new Error(`未知 I 步驟：${step}`);
    const next = this.nextStepOf(itemId);
    const allowed = step === "reject" ? next.step === "approve" : next.step === step;
    if (!allowed) {
      this.#log(actor, itemId, step, "denied-out-of-order", { expectedStep: next.step });
      throw new Error(`${itemId} 步驟順序錯誤：目前下一步為 ${next.step}，不可執行 ${step}（fail-closed）`);
    }
    try {
      let out;
      if (step === "fire") out = this.#g.fireTrigger(actor, itemId, payload);
      else if (step === "approve") out = this.#g.approveTrigger(actor, itemId, payload.approvalHash);
      else if (step === "reject") out = this.#g.rejectTrigger(actor, itemId);
      else if (step === "verify-record") out = this.#g.recordLiveVerify(actor, itemId, payload);
      else if (step === "verify-approve") out = this.#g.approveVerify(actor, itemId, payload.approvalHash);
      else out = this.#g.reconcileWeeklyHealth(actor, payload, this.#now());
      const hash = out.proposalHash ?? out.verify?.proposalHash ?? out.report?.hash ?? null;
      this.#log(actor, itemId, step, "ok", { state: out.state, ...(hash ? { hash } : {}) });
      return { ...out, nextStep: this.nextStepOf(itemId).step };
    } catch (e) {
      this.#log(actor, itemId, step, "denied", { reason: e.message.slice(0, 120) });
      throw e;
    }
  }

  // 批次核准明文拒絕（逐項核准正典）。
  approveMany() {
    throw new Error("不准批次核准：每項提案逐項核准（fail-closed）");
  }

  // 全貌：六項狀態/下一步＋完成門＋帳本摘要。
  status(now = this.#now()) {
    const items = F_ITEMS.map((item) => ({ itemId: item.id,
      ...this.nextStepOf(item.id, now) }));
    const gate = completionGate(Object.fromEntries(
      items.map((i) => [i.itemId, i.state])));
    return { items, gate, ledgerCount: this.#ledger.length,
      repoSyncPrAllowed: gate.repoSyncPrAllowed, secretsTouched: false };
  }

  // 執行快照匯出（metadata only）：供交接/稽核，不含 payload/密鑰值。
  snapshot(now = this.#now()) {
    const snap = { stage: "I", exportedAt: now.toISOString(),
      status: this.status(now), ledger: this.ledger(), secretsTouched: false };
    validateStageISnapshot(snap);
    return snap;
  }
}

// 快照驗證：禁止欄位名遞迴拒絕、狀態枚舉檢查（匯入/交接前把關）。
export function validateStageISnapshot(snap) {
  const walk = (v, path) => {
    if (Array.isArray(v)) return v.forEach((x, i) => walk(x, `${path}[${i}]`));
    if (v && typeof v === "object")
      for (const [k, x] of Object.entries(v)) {
        if (FORBIDDEN_KEY_RE.test(k))
          throw new Error(`快照含禁止欄位 ${path}.${k}，拒絕（fail-closed）`);
        walk(x, `${path}.${k}`);
      }
  };
  walk(snap, "snapshot");
  if (snap?.stage !== "I") throw new Error("快照 stage 須為 I");
  const states = ["waiting", "proposed", "applied", "rejected", "expired", "verified", "verify-failed"];
  for (const i of snap.status?.items ?? [])
    if (!states.includes(i.state)) throw new Error(`快照狀態非法：${i.itemId}=${i.state}`);
  return { ok: true, itemCount: snap.status?.items?.length ?? 0,
    ledgerCount: snap.ledger?.length ?? 0 };
}
