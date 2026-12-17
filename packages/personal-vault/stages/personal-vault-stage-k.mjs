// 個人聖櫃階段 K（2026-12-17）：觸發實跑收尾執行機制
// K 計畫（建設表）：任一觸發發生即依 I executeStep 逐步執行（fire→逐項核准
// →key live verify）；2026-12-21 健康首次核對實跑並與 D2 排程彙總交叉比對；
// 六項過門後依 J manifest 人類核准開同步 PR、合併逐項核准，登記後轉常態
// 每週健康與 90 天輪換提醒；未過門維持 blocked，不開 PR。
// 本模組是收尾執行編排層（包覆 I+J）：phase 機判定目前收尾階段、單步執行
// 透傳 I 並即時重估完成門、健康首次與 D2 預期計數交叉比對、過門後驅動 J
// 同步授權鏈、合併登記後常態啟動確認。觸發未發生時只回 waiting 與下一步，
// 不假造觸發、不預登記、不開 PR；密鑰值永不經此層，執行帳本不記 payload。

import { hashOf } from "./personal-vault-ai.mjs";

export const K_PHASES = Object.freeze(["waiting-triggers", "executing",
  "ready-sync", "sync-in-progress", "steady-state"]);
const clone = (v) => JSON.parse(JSON.stringify(v));
const isHuman = (a) => a?.type === "human" && !!a.id;
const FORBIDDEN_KEY_RE = /^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;

export class PersonalVaultStageK {
  #i; #j; #now; #ledger = []; #seq = 0; #healthCrossCheck = null;

  constructor({ stageI, stageJ, now = () => new Date() } = {}) {
    if (!stageI || !stageJ) throw new Error("須注入 PersonalVaultStageI 與 PersonalVaultStageJ");
    this.#i = stageI; this.#j = stageJ; this.#now = now;
  }

  #log(actor, action, detail = {}) {
    this.#ledger.push({ seq: ++this.#seq, at: this.#now().toISOString(),
      actorType: actor?.type ?? null, actorId: actor?.id ?? null, action, ...detail });
  }
  ledger() { return clone(this.#ledger); }

  // 目前收尾 phase（唯讀推導）：常態 > 同步進行 > 可同步 > 執行中 > 等觸發。
  phase() {
    const j = this.#j.status();
    if (j.syncStatus === "merged") return "steady-state";
    if (["proposed", "authorized-to-open", "opened"].includes(j.syncStatus))
      return "sync-in-progress";
    if (j.gate.repoSyncPrAllowed) return "ready-sync";
    const items = this.#i.status(this.#now()).items;
    return items.some((x) => x.step !== "fire" && x.step !== "waiting-schedule")
      ? "executing" : "waiting-triggers";
  }

  // 收尾執行計畫（唯讀）：phase×六項下一步×完成門×同步/常態；不觸發不寫帳本。
  runPlan({ entries = [], envPresence = {} } = {}) {
    const close = this.#j.closeoutPlan({ entries, envPresence });
    const phase = this.phase();
    return { at: this.#now().toISOString(), stage: "K", phase,
      items: close.items, gate: close.gate,
      doneCount: close.doneCount, blockerCount: close.blockerCount,
      syncStatus: close.syncStatus, prOpened: close.prOpened,
      prMerged: close.prMerged, steadyState: close.steadyState,
      healthCrossCheck: this.#healthCrossCheck ? clone(this.#healthCrossCheck) : null,
      executableNow: close.items.filter((x) => x.executableNow).map((x) => x.itemId),
      triggered: false, proposalCreated: false, secretsTouched: false,
      next: { "waiting-triggers": "等任一觸發由 DingJun 人類確認後 execute 逐步執行",
        "executing": "依每項下一步逐項執行（approve/verify/health），不批次",
        "ready-sync": "人類 requestSync 提案 → 逐項核准開 PR → 合併逐項核准",
        "sync-in-progress": "依 J 同步狀態推進（核准/登記開 PR/登記合併）",
        "steady-state": "常態運轉：每週一健康彙總＋90 天輪換提醒" }[phase] };
  }

  // 單步收尾執行：透傳 I executeStep（順序/逐項/人類把關沿用 I+G），
  // 執行後即時重估 phase 與完成門；帳本只記項目/步驟/結果/phase。
  execute(actor, itemId, step, payload = {}) {
    if (Array.isArray(itemId)) throw new Error("逐項執行，不准批次（fail-closed）");
    if (this.phase() === "steady-state")
      throw new Error("已轉常態，收尾執行結束（fail-closed）");
    try {
      const out = this.#i.executeStep(actor, itemId, step, payload);
      const phase = this.phase();
      this.#log(actor, "execute", { itemId, step, result: "ok", phase,
        ...(out.proposalHash ? { hash: out.proposalHash } : {}) });
      return { ...out, phase, gate: this.#j.status().gate,
        repoSyncPrAllowed: this.#j.status().gate.repoSyncPrAllowed };
    } catch (e) {
      this.#log(actor, "execute", { itemId, step, result: "denied",
        reason: e.message.slice(0, 120) });
      throw e;
    }
  }
  executeMany() { throw new Error("不准批次執行：逐項核准各自進行（fail-closed）"); }

  // 健康首次核對實跑＋D2 交叉比對：到日（2026-12-21）才可執行（沿用 I/G
  // 拒預核對）；expected 為 D2 排程彙總三類計數，與核對報告實際計數比對，
  // 不一致明示差異不自動修正；只收計數，禁止欄位拒絕。
  healthFirstRun(actor, { entries = [], skipped = [], expected = null } = {}) {
    if (expected !== null) {
      for (const k of Object.keys(expected))
        if (FORBIDDEN_KEY_RE.test(k)) throw new Error(`禁止欄位 ${k}，拒絕（fail-closed）`);
      for (const k of ["total", "due", "pending", "repair"])
        if (!Number.isInteger(expected[k]) || expected[k] < 0)
          throw new Error(`expected.${k} 須為非負整數計數`);
    }
    const out = this.execute(actor, "weekly-health-first", "health-reconcile",
      { entries, skipped, expected });
    const actual = out.actual ?? null;
    const diffs = out.diffs ?? [];
    this.#healthCrossCheck = { at: this.#now().toISOString(),
      reportHash: out.report?.hash ?? null, expected, actual,
      consistent: expected ? diffs.length === 0 : null, diffs,
      notify: out.notify ?? null, deduped: out.deduped ?? null,
      secretsTouched: false };
    this.#log(actor, "health-cross-check",
      { result: expected ? (diffs.length ? "diff" : "consistent") : "no-expected",
        diffCount: diffs.length });
    return { ...out, crossCheck: clone(this.#healthCrossCheck) };
  }

  // 同步驅動（過門後）：透傳 J 授權鏈，每步人類把關沿用 J；未過門 J 拒絕。
  requestSync(actor) {
    const out = this.#j.requestSyncPr(actor);
    this.#log(actor, "sync.request", { result: out.status, hash: out.manifestHash });
    return { ...out, phase: this.phase() };
  }
  approveSync(actor, approvalHash) {
    const out = this.#j.approveSyncPrOpen(actor, approvalHash);
    this.#log(actor, "sync.approve", { result: out.status });
    return { ...out, phase: this.phase() };
  }
  recordSyncOpened(actor, pr) {
    const out = this.#j.recordSyncPrOpened(actor, pr);
    this.#log(actor, "sync.opened", { result: out.status, prNumber: out.pr.prNumber });
    return { ...out, phase: this.phase() };
  }
  recordSyncMerged(actor, opts = {}) {
    const out = this.#j.recordSyncMerged(actor, opts);
    this.#log(actor, "sync.merged", { result: out.status, prNumber: out.pr.prNumber });
    return { ...out, phase: this.phase(), steadyStateActive: this.phase() === "steady-state" };
  }

  status() {
    const j = this.#j.status();
    return { stage: "K", phase: this.phase(), gate: j.gate,
      syncStatus: j.syncStatus, pr: j.pr, steadyState: j.steadyState,
      healthCrossCheck: this.#healthCrossCheck ? clone(this.#healthCrossCheck) : null,
      ledgerCount: this.#ledger.length, secretsTouched: false };
  }

  snapshot() {
    const snap = { stage: "K", exportedAt: this.#now().toISOString(),
      status: this.status(), ledger: this.ledger(),
      statusHash: hashOf(this.status()), secretsTouched: false };
    validateStageKSnapshot(snap);
    return snap;
  }
}

export function validateStageKSnapshot(snap) {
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
  if (snap?.stage !== "K") throw new Error("快照 stage 須為 K");
  if (!K_PHASES.includes(snap.status?.phase))
    throw new Error(`快照 phase 非法：${snap.status?.phase}`);
  return { ok: true, phase: snap.status.phase,
    ledgerCount: snap.ledger?.length ?? 0 };
}
