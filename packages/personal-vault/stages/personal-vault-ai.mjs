// 個人聖櫃 A3：AI 直接讀寫 metadata 介面（2026-12-17，DingJun 指示）
//
// 邊界（與 JunAiKey 萬能元鑰互補：聖櫃保管、元鑰授權）：
// - AI 可「直接讀」：list / get / search，只回 metadata 深拷貝。
// - AI 寫入走「提案 → 人類逐項核准 → 套用」：propose* 只產生提案不落盤；
//   approveAndApply 須人類核准且綁定提案 SHA-256 雜湊，單次使用、逾期失效。
// - 無核准、AI 自核、雜湊不符、提案過期、目標已被改動（stale）一律 fail-closed。
// - metadata only：沿用 A1 validateEntry/createEntry，禁止密鑰值欄位與疑似明文；
//   稽核紀錄只記欄位名與雜湊，不記欄位值。
// - 不提供刪除介面；封存（status=已封存）取代刪除，同樣須逐項核准。

import { createHash, randomUUID } from "node:crypto";
import { createEntry, validateEntry, normalizeTags } from "./personal-vault.mjs";

export const PROPOSAL_TTL_MS = 60 * 60 * 1000; // 提案 1 小時失效

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map((k) => [k, canonical(value[k])]));
  }
  return value;
}
export function hashOf(value) {
  return createHash("sha256").update(JSON.stringify(canonical(value))).digest("hex");
}
const clone = (v) => JSON.parse(JSON.stringify(v));

function assertActor(actor) {
  if (!actor || !["ai", "human"].includes(actor.type) || !actor.id) {
    throw new Error("actor 須為 {type:'ai'|'human', id}");
  }
}

export class PersonalVaultAI {
  #records = new Map(); // id -> entry（metadata only）
  #proposals = new Map(); // proposalId -> proposal
  #audit = [];
  #seq = 0;
  #now;

  constructor({ entries = [], now = () => new Date() } = {}) {
    this.#now = now;
    for (const entry of entries) {
      const errors = validateEntry(entry);
      if (errors.length) throw new Error(`入櫃條目不合法：${errors.join("；")}`);
      this.#records.set(randomUUID(), clone(entry));
    }
  }

  #log(actor, action, detail = {}) {
    this.#audit.push({
      seq: ++this.#seq,
      at: this.#now().toISOString(),
      actorType: actor.type,
      actorId: actor.id,
      action,
      ...detail, // 只含 id／分類／欄位名／雜湊／結果，不含欄位值
    });
  }

  // ---------- AI 直接讀 ----------
  list(actor, filter = {}) {
    assertActor(actor);
    const tags = filter.tags ? normalizeTags(filter.tags) : null;
    const out = [];
    for (const [id, e] of this.#records) {
      if (filter.category && e.category !== filter.category) continue;
      if (filter.status && e.status !== filter.status) continue;
      if (tags && !tags.every((t) => (e.tags ?? []).includes(t))) continue;
      if (filter.query) {
        const q = String(filter.query).toLowerCase();
        const hay = [e.name, e.sourceRef, ...(e.tags ?? [])].join(" ").toLowerCase();
        if (!hay.includes(q)) continue;
      }
      out.push({ id, ...clone(e) });
    }
    this.#log(actor, "read.list", { result: "ok", count: out.length });
    return out;
  }

  get(actor, id) {
    assertActor(actor);
    const e = this.#records.get(id);
    this.#log(actor, "read.get", { targetId: id, result: e ? "ok" : "not-found" });
    return e ? { id, ...clone(e) } : null;
  }

  // ---------- AI 寫入提案（不落盤） ----------
  #propose(actor, kind, payload, targetId, baseHash, fields) {
    const proposal = {
      proposalId: randomUUID(),
      kind, // create | update | archive
      targetId: targetId ?? null,
      payload: clone(payload),
      baseHash: baseHash ?? null,
      fields,
      proposedBy: { type: actor.type, id: actor.id },
      proposedAt: this.#now().toISOString(),
      expiresAt: new Date(this.#now().getTime() + PROPOSAL_TTL_MS).toISOString(),
      status: "pending",
    };
    proposal.hash = hashOf({
      kind, targetId: proposal.targetId, payload: proposal.payload, baseHash: proposal.baseHash,
    });
    this.#proposals.set(proposal.proposalId, proposal);
    this.#log(actor, `write.propose.${kind}`, {
      proposalId: proposal.proposalId, targetId: proposal.targetId,
      fields, hash: proposal.hash, result: "pending-approval",
    });
    // 回給 AI 的提案摘要不含 payload 值以外的新資訊；核准須回傳此 hash 綁定。
    return clone(proposal);
  }

  proposeCreate(actor, category, data) {
    assertActor(actor);
    const entry = createEntry(category, data, this.#now()); // 含密鑰值掃描，非法即拒
    return this.#propose(actor, "create", entry, null, null, Object.keys(entry).sort());
  }

  proposeUpdate(actor, id, patch, kind = "update") {
    assertActor(actor);
    const current = this.#records.get(id);
    if (!current) throw new Error(`條目不存在：${id}`);
    if (!patch || typeof patch !== "object" || !Object.keys(patch).length) {
      throw new Error("patch 不可為空");
    }
    if ("category" in patch && patch.category !== current.category) {
      throw new Error("分類不可變更（請封存後重建）");
    }
    const next = { ...clone(current), ...clone(patch) };
    if (patch.tags) next.tags = normalizeTags(patch.tags);
    const errors = validateEntry(next); // 禁止欄位／疑似密鑰值在此拒絕
    if (errors.length) throw new Error(errors.join("；"));
    return this.#propose(actor, kind, next, id, hashOf(current), Object.keys(patch).sort());
  }

  proposeArchive(actor, id) {
    return this.proposeUpdate(actor, id, { status: "已封存" }, "archive");
  }

  // ---------- 人類逐項核准後套用 ----------
  approveAndApply(approver, proposalId, approvalHash) {
    assertActor(approver);
    const p = this.#proposals.get(proposalId);
    const deny = (reason) => {
      this.#log(approver, "write.apply", { proposalId, result: "denied", reason });
      throw new Error(`寫入拒絕（fail-closed）：${reason}`);
    };
    if (!p) deny("提案不存在");
    if (approver.type !== "human") deny("核准者須為人類，AI 不得自核");
    if (approver.id === p.proposedBy.id && p.proposedBy.type === "human") deny("提案與核准須不同人");
    if (p.status !== "pending") deny(`提案已${p.status === "applied" ? "套用" : "失效"}，不可重用`);
    if (this.#now().getTime() > Date.parse(p.expiresAt)) { p.status = "expired"; deny("提案已逾期"); }
    if (approvalHash !== p.hash) deny("核准雜湊與提案不符（內容已變或核准對象錯誤）");
    if (p.targetId) {
      const current = this.#records.get(p.targetId);
      if (!current) deny("目標條目已不存在");
      if (hashOf(current) !== p.baseHash) { p.status = "invalid"; deny("目標已被改動（stale），請重新提案"); }
    }
    const errors = validateEntry(p.payload); // 套用前再驗一次，防繞過
    if (errors.length) deny(errors.join("；"));

    const id = p.targetId ?? randomUUID();
    const applied = { ...clone(p.payload), updatedAt: this.#now().toISOString() };
    this.#records.set(id, applied);
    p.status = "applied";
    this.#log(approver, "write.apply", {
      proposalId, targetId: id, kind: p.kind, fields: p.fields, hash: p.hash, result: "applied",
    });
    return { id, ...clone(applied) };
  }

  rejectProposal(approver, proposalId) {
    assertActor(approver);
    const p = this.#proposals.get(proposalId);
    if (!p || p.status !== "pending") throw new Error("提案不存在或已處理");
    p.status = "rejected";
    this.#log(approver, "write.reject", { proposalId, result: "rejected" });
    return { proposalId, status: p.status };
  }

  pendingProposals(actor) {
    assertActor(actor);
    return [...this.#proposals.values()].filter((p) => p.status === "pending").map(clone);
  }

  // ---------- 稽核 ----------
  auditLog(actor) {
    assertActor(actor);
    return clone(this.#audit);
  }
}
