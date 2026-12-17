// 個人聖櫃階段 M（2026-12-17）：觸發實跑執行與常態啟動確認
// M 計畫（建設表）：任一觸發發生即依 L executeInSession 逐步執行
// （fire→逐項核准→key live verify）；2026-12-21 健康首次 healthFirstRun
// 實跑交叉比對；六項過門後 K/J 人類核准開同步 PR、合併逐項核准，登記
// 後人類 activateSteadyState 啟動常態，之後每週 weeklyOpsRun 與 90 天
// 輪換提醒、異常提案逐項核准；未觸發維持 waiting-triggers，不開 PR。
// 本模組是確認層（包覆 L）：啟動前確認清單（唯讀、逐項勾稽）、啟動
// 確認收據（人類逐項勾選常態運轉三項＋hash 綁定，缺勾 fail-closed）、
// 每週運轉確認收據（雜湊去重安靜明示）、收尾確認書（啟動後才產出，
// 未啟動拒產不假造完成）。觸發未發生不假造、不預登記；密鑰值永不經此層。

import { hashOf } from "./personal-vault-ai.mjs";
import { L_OPS } from "./personal-vault-stage-l.mjs";

const clone = (v) => JSON.parse(JSON.stringify(v));
const isHuman = (a) => a?.type === "human" && !!a.id;
const FORBIDDEN_KEY_RE = /^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;

export class PersonalVaultStageM {
  #l; #now; #ledger = []; #seq = 0;
  #activationReceipt = null; #weeklyReceipts = [];

  constructor({ stageL, now = () => new Date() } = {}) {
    if (!stageL) throw new Error("須注入 PersonalVaultStageL");
    this.#l = stageL; this.#now = now;
  }

  #log(actor, action, detail = {}) {
    this.#ledger.push({ seq: ++this.#seq, at: this.#now().toISOString(),
      actorType: actor?.type ?? null, actorId: actor?.id ?? null, action, ...detail });
  }
  ledger() { return clone(this.#ledger); }
  get confirmed() { return this.#activationReceipt !== null; }

  // 啟動確認清單（唯讀）：六項狀態×blocker×常態運轉三項勾選需求；
  // 不觸發、不提案、不寫帳本。
  confirmationPlan({ entries = [], envPresence = {} } = {}) {
    const plan = this.#l.activationPlan({ entries, envPresence });
    return { at: this.#now().toISOString(), stage: "M", phase: plan.phase,
      activated: plan.activated, confirmed: this.confirmed,
      canConfirmActivation: plan.canActivate && !this.confirmed,
      doneCount: plan.doneCount, blockerCount: plan.blockerCount,
      items: plan.items, gate: plan.gate,
      requiredAcknowledgements: L_OPS.map((o) => o.id),
      ops: clone(L_OPS), nextWeeklyRun: plan.nextWeeklyRun,
      triggered: false, proposalCreated: false, secretsTouched: false,
      next: this.confirmed
        ? "常態運轉：每週 weeklyOpsConfirm＋90 天輪換提醒，異常提案逐項核准"
        : plan.canActivate
          ? "人類 confirmActivation 逐項勾選運轉三項後啟動常態"
          : plan.next };
  }

  // 觸發執行透傳 L session（順序/逐項/人類把關沿用）；批次拒絕。
  executeStep(actor, itemId, step, payload = {}) {
    if (Array.isArray(itemId)) throw new Error("逐項執行，不准批次（fail-closed）");
    try {
      const out = this.#l.executeInSession(actor, itemId, step, payload);
      this.#log(actor, "execute", { itemId, step, result: "ok", phase: out.phase });
      return out;
    } catch (e) {
      this.#log(actor, "execute", { itemId, step, result: "denied",
        reason: e.message.slice(0, 120) });
      throw e;
    }
  }
  executeMany() { throw new Error("不准批次執行：逐項核准各自進行（fail-closed）"); }

  // 健康首次實跑透傳 L/K（到日才可、D2 交叉比對沿用）。
  healthFirstRun(actor, opts = {}) {
    const out = this.#l.healthFirstRun(actor, opts);
    this.#log(actor, "health-first-run",
      { result: out.crossCheck?.consistent === false ? "diff" : "ok",
        phase: out.phase });
    return out;
  }

  // 常態啟動確認：人類逐項勾選運轉三項（缺一 fail-closed）後才呼叫
  // L activateSteadyState（未過門沿用 L 拒絕）；收據 hash 綁勾選清單與
  // 啟動時間，重複確認冪等回原收據。
  confirmActivation(actor, { acknowledgedOps = [] } = {}) {
    if (!isHuman(actor)) throw new Error("常態啟動確認只准人類（fail-closed）");
    if (this.#activationReceipt)
      return { ...clone(this.#activationReceipt), idempotent: true };
    const required = L_OPS.map((o) => o.id);
    const missing = required.filter((id) => !acknowledgedOps.includes(id));
    if (missing.length) {
      this.#log(actor, "confirm-activation",
        { result: "denied", missingCount: missing.length });
      throw new Error(`運轉項目未逐項勾選（缺 ${missing.join("/")}），拒啟動（fail-closed）`);
    }
    const act = this.#l.activateSteadyState(actor);
    this.#activationReceipt = { status: "confirmed", confirmedAt: act.activatedAt,
      confirmedBy: actor.id, acknowledgedOps: required,
      nextWeeklyRun: act.nextWeeklyRun, secretsTouched: false };
    this.#activationReceipt.receiptHash = hashOf(this.#activationReceipt);
    this.#log(actor, "confirm-activation",
      { result: "confirmed", receiptHash: this.#activationReceipt.receiptHash });
    return clone(this.#activationReceipt);
  }

  // 每週運轉確認：啟動確認後才可；透傳 L weeklyOpsRun（去重安靜明示），
  // 收據只記次數/通知/雜湊，不記條目值；異常草稿不自動套用。
  weeklyOpsConfirm(actor, opts = {}) {
    if (!this.confirmed)
      throw new Error("常態未確認啟動，每週運轉不可提前執行（fail-closed）");
    const out = this.#l.weeklyOpsRun(actor, opts);
    const receipt = { run: out.run, at: out.at, notify: out.notify,
      deduped: out.deduped, findingCount: out.report.findingCount,
      anomalyDraftCount: out.anomalyDrafts.length,
      rotationDueCount: out.rotation.count,
      nextWeeklyRun: out.nextWeeklyRun, autoExecute: false,
      secretsTouched: false };
    receipt.receiptHash = hashOf(receipt);
    this.#weeklyReceipts.push(receipt);
    this.#log(actor, "weekly-ops-confirm",
      { result: out.notify ? "notify" : "quiet", run: out.run,
        receiptHash: receipt.receiptHash });
    return { ...out, receipt: clone(receipt) };
  }

  // 收尾確認書：啟動確認後才產出（六項完成門＋啟動收據＋每週收據摘要）；
  // 未確認拒產，不假造完成。
  closeoutCertificate() {
    if (!this.confirmed)
      throw new Error("常態未確認啟動，收尾確認書不可提前產出（fail-closed）");
    const cert = { stage: "M", issuedAt: this.#now().toISOString(),
      activation: clone(this.#activationReceipt),
      weeklyRuns: this.#weeklyReceipts.length,
      lastWeeklyReceiptHash: this.#weeklyReceipts.at(-1)?.receiptHash ?? null,
      gate: this.#l.status().gate, secretsTouched: false };
    cert.certificateHash = hashOf(cert);
    return cert;
  }

  status() {
    const l = this.#l.status();
    return { stage: "M", phase: l.phase, activated: l.activated,
      confirmed: this.confirmed,
      activationReceiptHash: this.#activationReceipt?.receiptHash ?? null,
      weeklyReceipts: this.#weeklyReceipts.length,
      gate: l.gate, syncStatus: l.syncStatus,
      ledgerCount: this.#ledger.length, secretsTouched: false };
  }

  snapshot() {
    const snap = { stage: "M", exportedAt: this.#now().toISOString(),
      status: this.status(), ledger: this.ledger(),
      statusHash: hashOf(this.status()), secretsTouched: false };
    validateStageMSnapshot(snap);
    return snap;
  }
}

export function validateStageMSnapshot(snap) {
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
  if (snap?.stage !== "M") throw new Error("快照 stage 須為 M");
  if (typeof snap.status?.confirmed !== "boolean")
    throw new Error("快照 confirmed 須為布林");
  if (snap.status.confirmed && snap.status.phase !== "steady-state")
    throw new Error("快照不一致：已確認啟動但 phase 非 steady-state");
  return { ok: true, confirmed: snap.status.confirmed,
    ledgerCount: snap.ledger?.length ?? 0 };
}
