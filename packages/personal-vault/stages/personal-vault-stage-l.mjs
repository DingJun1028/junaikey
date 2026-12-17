// 個人聖櫃階段 L（2026-12-17）：觸發實跑與常態啟動／運轉機制
// L 計畫（建設表）：任一觸發發生即依 K execute 逐步執行（fire→逐項核准
// →key live verify）；2026-12-21 健康首次 K healthFirstRun 實跑交叉比對；
// 六項過門後 K/J 人類核准開同步 PR、合併逐項核准，登記後轉常態每週健康
// 與 90 天輪換提醒；未觸發維持 waiting-triggers，不開 PR。F–L 同步封裝
// 隨該 PR 一併進行（本模組不開 PR）。
// 本模組是啟動／運轉層（包覆 K）：觸發執行 session 邊界（單步、逐項、
// session 日誌不記 payload）、常態啟動閘門（僅 K phase=steady-state 且
// 人類確認才啟動，未過門 fail-closed、重複啟動冪等）、啟動後每週運轉
// （D2 報告＋雜湊去重安靜＋下次排程＋90 天輪換將屆清單，異常只產提案
// 草稿不自動套用）。觸發未發生不假造、不預登記；密鑰值永不經此層。

import { hashOf } from "./personal-vault-ai.mjs";
import { buildWeeklyReport, shouldNotify, nextRun, HEALTH_SCHEDULE }
  from "./personal-vault-health-schedule.mjs";

export const L_OPS = Object.freeze([
  { id: "weekly-health", cadence: "每週一約 08:00 Asia/Taipei",
    scheduleId: HEALTH_SCHEDULE.id, autoExecute: false },
  { id: "rotation-90d", cadence: "90 天輪換／證件到期提醒（30 天內將屆）",
    autoExecute: false },
  { id: "anomaly-proposal", cadence: "異常只產提案草稿，人類逐項核准",
    autoExecute: false },
]);
const DAY = 86400000;
const clone = (v) => JSON.parse(JSON.stringify(v));
const isHuman = (a) => a?.type === "human" && !!a.id;
const FORBIDDEN_KEY_RE = /^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;

export class PersonalVaultStageL {
  #k; #now; #ledger = []; #seq = 0;
  #activatedAt = null; #activatedBy = null;
  #session = null; #sessionSeq = 0;
  #lastWeeklyHash = null; #weeklyRuns = 0;

  constructor({ stageK, now = () => new Date() } = {}) {
    if (!stageK) throw new Error("須注入 PersonalVaultStageK");
    this.#k = stageK; this.#now = now;
  }

  #log(actor, action, detail = {}) {
    this.#ledger.push({ seq: ++this.#seq, at: this.#now().toISOString(),
      actorType: actor?.type ?? null, actorId: actor?.id ?? null, action, ...detail });
  }
  ledger() { return clone(this.#ledger); }
  get activated() { return this.#activatedAt !== null; }

  // 啟動計畫（唯讀）：K phase×blocker×可否啟動×常態運轉清單；
  // 不觸發、不提案、不寫帳本。
  activationPlan({ entries = [], envPresence = {} } = {}) {
    const plan = this.#k.runPlan({ entries, envPresence });
    const canActivate = plan.phase === "steady-state" && !this.activated;
    return { at: this.#now().toISOString(), stage: "L", phase: plan.phase,
      activated: this.activated, activatedAt: this.#activatedAt,
      canActivate, doneCount: plan.doneCount, blockerCount: plan.blockerCount,
      items: plan.items, gate: plan.gate, ops: clone(L_OPS),
      nextWeeklyRun: nextRun(this.#now()).toISOString(),
      triggered: false, proposalCreated: false, secretsTouched: false,
      next: this.activated
        ? "常態運轉：每週 weeklyOpsRun＋90 天輪換提醒，異常提案逐項核准"
        : canActivate
          ? "人類 activateSteadyState 確認啟動常態運轉"
          : plan.next };
  }

  // 觸發執行 session：單步透傳 K execute（順序/逐項/人類把關沿用 K/I/G），
  // session 日誌只記項目/步驟/結果/phase；常態啟動後收尾 session 結束。
  executeInSession(actor, itemId, step, payload = {}) {
    if (Array.isArray(itemId)) throw new Error("逐項執行，不准批次（fail-closed）");
    if (this.activated)
      throw new Error("常態已啟動，觸發收尾 session 結束（fail-closed）");
    if (!this.#session)
      this.#session = { id: ++this.#sessionSeq, startedAt: this.#now().toISOString(),
        steps: 0 };
    try {
      const out = this.#k.execute(actor, itemId, step, payload);
      this.#session.steps++;
      this.#log(actor, "session.execute", { sessionId: this.#session.id,
        itemId, step, result: "ok", phase: out.phase });
      return { ...out, sessionId: this.#session.id, sessionSteps: this.#session.steps };
    } catch (e) {
      this.#log(actor, "session.execute", { sessionId: this.#session.id,
        itemId, step, result: "denied", reason: e.message.slice(0, 120) });
      throw e;
    }
  }
  executeMany() { throw new Error("不准批次執行：逐項核准各自進行（fail-closed）"); }

  // 健康首次實跑透傳 K（到日才可、D2 交叉比對沿用 K）。
  healthFirstRun(actor, opts = {}) {
    if (this.activated)
      throw new Error("常態已啟動，健康首次核對已收尾（fail-closed）");
    const out = this.#k.healthFirstRun(actor, opts);
    this.#log(actor, "health-first-run",
      { result: out.crossCheck?.consistent === false ? "diff" : "ok",
        phase: out.phase });
    return out;
  }

  // 常態啟動閘門：僅 K phase=steady-state（六項過門＋同步 PR 合併登記）
  // 且人類確認；未過門 fail-closed 不假造完成；重複啟動冪等回已啟動。
  activateSteadyState(actor) {
    if (!isHuman(actor)) throw new Error("常態啟動只准人類確認（fail-closed）");
    if (this.activated)
      return { status: "already-active", activatedAt: this.#activatedAt,
        activatedBy: this.#activatedBy, idempotent: true, secretsTouched: false };
    const phase = this.#k.phase();
    if (phase !== "steady-state") {
      this.#log(actor, "activate", { result: "denied", phase });
      throw new Error(`未過門（phase=${phase}），常態不可提前啟動（fail-closed）`);
    }
    this.#activatedAt = this.#now().toISOString();
    this.#activatedBy = actor.id;
    this.#session = null;
    this.#log(actor, "activate", { result: "active", phase });
    return { status: "active", activatedAt: this.#activatedAt,
      activatedBy: this.#activatedBy, ops: clone(L_OPS),
      nextWeeklyRun: nextRun(this.#now()).toISOString(), secretsTouched: false };
  }

  // 90 天輪換將屆清單（metadata only、最小揭露）：以 expiresAt 為輪換/
  // 到期日，30 天內（含逾期）列出；不含存放參照、不自動輪換。
  rotationPlan({ entries = [], withinDays = 30 } = {}) {
    const now = this.#now();
    const due = [];
    for (const e of entries) {
      if (e.status === "已封存" || !e.expiresAt) continue;
      const t = Date.parse(`${e.expiresAt}T00:00:00+08:00`);
      if (!Number.isFinite(t)) continue;
      const daysLeft = Math.ceil((t - now.getTime()) / DAY);
      if (daysLeft <= withinDays)
        due.push({ name: e.name, category: e.category, daysLeft,
          level: daysLeft < 0 ? "已逾期" : daysLeft <= 7 ? "緊急" : "即將到期",
          action: "人類逐項核准輪換/更新，不自動執行" });
    }
    due.sort((a, b) => a.daysLeft - b.daysLeft);
    return { at: now.toISOString(), cycleDays: 90, withinDays, due,
      count: due.length, autoExecute: false, secretsTouched: false };
  }

  // 每週常態運轉：僅啟動後；D2 報告＋同雜湊安靜去重＋輪換清單；
  // 異常（待修復/逾期）只產提案草稿描述，不套用、不觸碰密鑰值。
  weeklyOpsRun(actor, { entries = [], skipped = [] } = {}) {
    if (!this.activated)
      throw new Error("常態未啟動，每週運轉不可提前執行（fail-closed）");
    const report = buildWeeklyReport({ entries, skipped }, this.#now());
    const notify = shouldNotify(report, this.#lastWeeklyHash);
    const deduped = report.findingCount > 0 && !notify;
    this.#lastWeeklyHash = report.hash;
    this.#weeklyRuns++;
    const rotation = this.rotationPlan({ entries });
    const anomalyDrafts = [
      ...report.repair.map((r) => ({ kind: "repair-followup", name: r.name,
        category: r.category, status: "draft-not-applied",
        approval: "人類逐項核准" })),
      ...report.due.filter((d) => d.daysLeft < 0).map((d) => ({
        kind: "overdue-followup", name: d.name, category: d.category,
        daysLeft: d.daysLeft, status: "draft-not-applied",
        approval: "人類逐項核准" })),
    ];
    this.#log(actor, "weekly-ops", { result: notify ? "notify" : "quiet",
      findingCount: report.findingCount, deduped, run: this.#weeklyRuns });
    return { at: this.#now().toISOString(), run: this.#weeklyRuns, report,
      notify, deduped, rotation, anomalyDrafts,
      nextWeeklyRun: nextRun(this.#now()).toISOString(),
      autoExecute: false, secretsTouched: false };
  }

  status() {
    const k = this.#k.status();
    return { stage: "L", phase: k.phase, activated: this.activated,
      activatedAt: this.#activatedAt, activatedBy: this.#activatedBy,
      gate: k.gate, syncStatus: k.syncStatus,
      session: this.#session ? clone(this.#session) : null,
      weeklyRuns: this.#weeklyRuns, lastWeeklyHash: this.#lastWeeklyHash,
      ledgerCount: this.#ledger.length, secretsTouched: false };
  }

  snapshot() {
    const snap = { stage: "L", exportedAt: this.#now().toISOString(),
      status: this.status(), ledger: this.ledger(),
      statusHash: hashOf(this.status()), secretsTouched: false };
    validateStageLSnapshot(snap);
    return snap;
  }
}

export function validateStageLSnapshot(snap) {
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
  if (snap?.stage !== "L") throw new Error("快照 stage 須為 L");
  if (typeof snap.status?.activated !== "boolean")
    throw new Error("快照 activated 須為布林");
  if (snap.status.activated && snap.status.phase !== "steady-state")
    throw new Error("快照不一致：已啟動但 phase 非 steady-state");
  return { ok: true, activated: snap.status.activated,
    ledgerCount: snap.ledger?.length ?? 0 };
}
