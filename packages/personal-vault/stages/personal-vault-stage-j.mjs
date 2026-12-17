// 個人聖櫃階段 J（2026-12-17）：實跑收尾與同步機制
// J 計畫（建設表）：任一觸發依 I executeStep 逐步執行；2026-12-21 健康首次
// 核對並與 D2 彙總交叉比對；六項全 applied/verified 過 completionGate 後
// 封裝同步 junaikey repo 開 PR，合併逐項核准；之後轉常態每週健康＋90 天輪換。
// 本模組只做收尾判定與同步授權機制：未過門拒產同步 manifest、拒開 PR 提案
// （不假造觸發/完成）；過門後 manifest 僅 prepared-not-opened，開 PR 授權與
// 合併皆人類逐項核准、單次、hash 綁定；本模組本身不開 PR、不合併、不碰密鑰值。

import { F_ITEMS } from "./personal-vault-stage-f.mjs";
import { H_CARDS, completionGate } from "./personal-vault-stage-h.mjs";
import { hashOf } from "./personal-vault-ai.mjs";

export const J_SYNC_SOURCES = Object.freeze([
  "personal-vault-stage-f.mjs", "personal-vault-stage-g.mjs",
  "personal-vault-stage-h.mjs", "personal-vault-stage-i.mjs",
  "personal-vault-stage-j.mjs"]);
export const J_SYNC_TARGET = "junaikey packages/personal-vault（TS 封裝，行為對齊本機正典）";
export const J_PROPOSAL_TTL_MS = 60 * 60 * 1000;
const clone = (v) => JSON.parse(JSON.stringify(v));
const isHuman = (a) => a?.type === "human" && !!a.id;
const FORBIDDEN_KEY_RE = /^(password|passwd|secret|token|api[_-]?key|key[_-]?value|credential|id[_-]?number|certificate[_-]?number)$/i;

export class PersonalVaultStageJ {
  #i; #now; #audit = []; #seq = 0;
  #sync = null; // {manifest, manifestHash, status, expiresAt, pr}

  constructor({ stageI, now = () => new Date() } = {}) {
    if (!stageI) throw new Error("須注入 PersonalVaultStageI（I 執行編排層）");
    this.#i = stageI; this.#now = now;
  }

  #log(actor, action, detail = {}) {
    this.#audit.push({ seq: ++this.#seq, at: this.#now().toISOString(),
      actorType: actor?.type ?? null, actorId: actor?.id ?? null, action, ...detail });
  }
  auditLog() { return clone(this.#audit); }

  #gate() {
    const st = this.#i.status(this.#now());
    return { status: st, gate: completionGate(Object.fromEntries(
      st.items.map((x) => [x.itemId, x.state]))) };
  }

  // 收尾計畫（唯讀）：六項狀態×下一步×人類動作、完成門、同步/常態狀態。
  // 不觸發、不提案、不寫稽核；未過門明示 blockers 與每項待辦。
  closeoutPlan({ entries = [], envPresence = {} } = {}) {
    const plan = this.#i.plan({ entries, envPresence, now: this.#now() });
    const { gate } = this.#gate();
    const items = plan.items.map((x) => ({ ...x,
      humanAction: H_CARDS.find((c) => c.itemId === x.itemId)?.humanAction ?? null,
      done: x.nextStep === "done" }));
    return { at: this.#now().toISOString(), stage: "J", items, gate,
      doneCount: items.filter((x) => x.done).length,
      blockerCount: gate.blockers.length,
      repoSyncPrAllowed: gate.repoSyncPrAllowed,
      syncStatus: this.#sync?.status ?? (gate.repoSyncPrAllowed
        ? "ready-to-prepare-manifest" : "blocked-not-passed-gate"),
      prOpened: !!this.#sync?.pr, prMerged: this.#sync?.status === "merged",
      steadyState: this.steadyStatePlan(),
      triggered: false, proposalCreated: false, secretsTouched: false,
      next: gate.repoSyncPrAllowed
        ? "產同步 manifest → 人類逐項核准開 PR → 合併逐項核准"
        : "觸發發生後依 I executeStep 逐項執行；未過門不開同步 PR" };
  }

  // 同步 manifest：未過門 fail-closed 拒產（不假造完成、不開 PR）。
  buildSyncManifest(actor) {
    const { status, gate } = this.#gate();
    if (!gate.repoSyncPrAllowed) {
      this.#log(actor, "sync.manifest-denied",
        { blockerCount: gate.blockers.length, result: "denied-not-passed-gate" });
      throw new Error(`未過 completionGate（${gate.blockers.length} 項未完成：` +
        `${gate.blockers.map((b) => b.itemId).join("、")}），不產同步 manifest、不開 PR（fail-closed）`);
    }
    const snapshot = this.#i.snapshot(this.#now());
    const manifest = { stage: "J", preparedAt: this.#now().toISOString(),
      status: "prepared-not-opened",
      items: status.items.map((x) => ({ itemId: x.itemId, state: x.state })),
      sources: [...J_SYNC_SOURCES], target: J_SYNC_TARGET,
      ledgerCount: status.ledgerCount, snapshotHash: hashOf(snapshot),
      prDraft: { title: "feat(personal-vault): sync stage F–J trigger closeout",
        body: ["六項觸發全 applied/verified，過 completionGate。",
          "metadata only，未觸碰密鑰值；D1 清冊不入 repo。",
          "合併逐項核准（本 manifest 不構成開 PR/合併授權）。"] },
      secretsTouched: false };
    const manifestHash = hashOf(manifest);
    this.#log(actor, "sync.manifest-prepared", { hash: manifestHash, result: "prepared-not-opened" });
    return { manifest, manifestHash };
  }

  // 開 PR 提案：過門＋manifest 後由人類請求，hash 綁定、1 小時逾期。
  // 提案本身不是授權；approveSyncPrOpen 人類逐項核准後才 authorized-to-open，
  // 實際開 PR 由外部流程執行並以 recordSyncPrOpened 登記，本模組不開 PR。
  requestSyncPr(actor) {
    if (!isHuman(actor)) throw new Error("開同步 PR 提案只准人類（fail-closed）");
    if (this.#sync && ["proposed", "authorized-to-open", "opened", "merged"].includes(this.#sync.status))
      throw new Error(`同步 PR 已在進行（status=${this.#sync.status}），不重複提案`);
    const { manifest, manifestHash } = this.buildSyncManifest(actor);
    this.#sync = { manifest, manifestHash, status: "proposed", pr: null,
      expiresAt: new Date(this.#now().getTime() + J_PROPOSAL_TTL_MS).toISOString() };
    this.#log(actor, "sync.pr-proposed", { hash: manifestHash, result: "pending-approval" });
    return { status: "proposed", manifestHash, expiresAt: this.#sync.expiresAt,
      prOpened: false, next: "人類逐項核准開 PR（approveSyncPrOpen）" };
  }

  approveSyncPrOpen(approver, approvalHash) {
    if (!isHuman(approver)) throw new Error("核准開 PR 只准人類（fail-closed）");
    if (!this.#sync || this.#sync.status !== "proposed")
      throw new Error(`無待核准同步 PR 提案（status=${this.#sync?.status ?? "none"}）`);
    if (this.#now().toISOString() > this.#sync.expiresAt) {
      this.#sync.status = "expired";
      this.#log(approver, "sync.pr-expired", { result: "expired" });
      throw new Error("同步 PR 提案已逾期（1 小時），須重新提案");
    }
    if (approvalHash !== this.#sync.manifestHash) {
      this.#log(approver, "sync.pr-approve-denied", { result: "hash-mismatch" });
      throw new Error("approvalHash 與 manifestHash 不符，拒絕（fail-closed）");
    }
    this.#sync.status = "authorized-to-open";
    this.#log(approver, "sync.pr-authorized", { hash: approvalHash, result: "authorized-to-open" });
    return { status: "authorized-to-open", prOpened: false,
      next: "外部流程開 PR 後 recordSyncPrOpened 登記；合併另逐項核准" };
  }

  rejectSyncPr(approver) {
    if (!isHuman(approver)) throw new Error("駁回只准人類（fail-closed）");
    if (!this.#sync || this.#sync.status !== "proposed")
      throw new Error("無待核准同步 PR 提案可駁回");
    this.#sync.status = "rejected";
    this.#log(approver, "sync.pr-rejected", { result: "rejected" });
    return { status: "rejected", prOpened: false };
  }

  // 登記實際開 PR 結果：僅授權後；只收 PR 號/URL，禁止欄位拒絕。
  recordSyncPrOpened(actor, { prNumber, url, ...rest } = {}) {
    if (!actor?.type || !actor?.id) throw new Error("actor 須為 {type,id}");
    if (!this.#sync || this.#sync.status !== "authorized-to-open")
      throw new Error(`未授權開 PR，不可登記（status=${this.#sync?.status ?? "none"}）`);
    for (const k of Object.keys(rest))
      if (FORBIDDEN_KEY_RE.test(k)) throw new Error(`禁止欄位 ${k}，拒絕登記（fail-closed）`);
    if (!Number.isInteger(prNumber) || prNumber <= 0) throw new Error("prNumber 須為正整數");
    if (!/^https:\/\/github\.com\/DingJun1028\/junaikey\/pull\/\d+$/.test(url ?? ""))
      throw new Error("url 須為 junaikey PR URL");
    if (Number(url.split("/").pop()) !== prNumber) throw new Error("prNumber 與 url 不一致");
    this.#sync.status = "opened";
    this.#sync.pr = { prNumber, url, openedAt: this.#now().toISOString() };
    this.#log(actor, "sync.pr-opened", { prNumber, result: "opened-not-merged" });
    return { status: "opened", pr: clone(this.#sync.pr), merged: false,
      next: "合併逐項核准後 recordSyncMerged 登記" };
  }

  // 合併登記：僅人類、僅已開 PR 後；合併本身在 GitHub 逐項核准執行。
  recordSyncMerged(actor, { mergeCommit = null } = {}) {
    if (!isHuman(actor)) throw new Error("合併登記只准人類（fail-closed）");
    if (!this.#sync || this.#sync.status !== "opened")
      throw new Error(`同步 PR 未開，不可登記合併（status=${this.#sync?.status ?? "none"}）`);
    if (mergeCommit !== null && !/^[0-9a-f]{7,40}$/i.test(mergeCommit))
      throw new Error("mergeCommit 須為 hex commit");
    this.#sync.status = "merged";
    this.#sync.pr = { ...this.#sync.pr, mergeCommit,
      mergedAt: this.#now().toISOString() };
    this.#log(actor, "sync.pr-merged", { prNumber: this.#sync.pr.prNumber, result: "merged" });
    return { status: "merged", pr: clone(this.#sync.pr),
      steadyState: this.steadyStatePlan() };
  }

  // 常態運轉計畫：同步合併前 pending-closeout 不啟動；合併後 active。
  steadyStatePlan() {
    const active = this.#sync?.status === "merged";
    return { status: active ? "active" : "pending-closeout",
      weeklyHealth: { schedule: "每週一約 08:00 Asia/Taipei（omnivault-health-weekly）",
        dedup: "同雜湊安靜去重", disclosure: "最小揭露，不含存放參照/密鑰值" },
      rotationReminder: { cycleDays: 90, appliesTo: ["api", "password"],
        certificateReminderDays: 90 },
      note: active ? "已轉常態：每週健康＋90 天輪換提醒"
        : "六項完成→同步 PR 合併後才轉常態，不提前啟動" };
  }

  status() {
    const { gate } = this.#gate();
    return { stage: "J", gate, syncStatus: this.#sync?.status ?? "none",
      pr: this.#sync?.pr ? clone(this.#sync.pr) : null,
      steadyState: this.steadyStatePlan().status,
      auditCount: this.#audit.length, secretsTouched: false };
  }

  snapshot() {
    const snap = { stage: "J", exportedAt: this.#now().toISOString(),
      status: this.status(),
      manifestHash: this.#sync?.manifestHash ?? null,
      audit: this.auditLog(), secretsTouched: false };
    validateStageJSnapshot(snap);
    return snap;
  }
}

export function validateStageJSnapshot(snap) {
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
  if (snap?.stage !== "J") throw new Error("快照 stage 須為 J");
  const syncStates = ["none", "proposed", "authorized-to-open", "opened",
    "merged", "rejected", "expired"];
  if (!syncStates.includes(snap.status?.syncStatus))
    throw new Error(`快照 syncStatus 非法：${snap.status?.syncStatus}`);
  return { ok: true, syncStatus: snap.status.syncStatus,
    auditCount: snap.audit?.length ?? 0 };
}
