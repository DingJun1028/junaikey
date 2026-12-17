// 個人聖櫃 A4：首次解鎖銜接（2026-12-17）
// 未解鎖／已鎖定／逾時：AI 與人類經此介面讀寫一律 fail-closed，只回最小狀態。
// 解鎖不接收任何密鑰值：實際驗證由 Secure Vault／passkey 等安全路徑完成，
// 此處只登記「人類已完成解鎖」事件與方法名稱（metadata），不存密碼/token。
// 與父目標 OmniVault 首次解鎖對齊；解鎖本身仍逐項由人類執行，AI 不得解鎖。

export const UNLOCK_TTL_MS = 15 * 60 * 1000; // 解鎖後 15 分鐘自動上鎖
const METHODS = new Set(["secure-vault", "passkey", "device-biometric", "hardware-key"]);
const SECRET_KEYS = /password|passwd|secret|token|api[-_]?key|private[-_]?key|otp|code/i;

function assertActor(actor) {
  if (!actor || !["ai", "human"].includes(actor.type) || !actor.id) {
    throw new Error("actor 須為 {type:'ai'|'human', id}");
  }
}

export class PersonalVaultUnlockGate {
  #vault; #now; #ttlMs;
  #state = "never-unlocked"; // never-unlocked | unlocked | locked
  #firstUnlockedAt = null; #unlockedAt = null; #expiresAt = null; #method = null;
  #audit = []; #seq = 0;

  constructor(vault, { now = () => new Date(), ttlMs = UNLOCK_TTL_MS } = {}) {
    if (!vault) throw new Error("須提供 PersonalVaultAI 實例");
    if (!(ttlMs > 0)) throw new Error("ttlMs 須為正數");
    this.#vault = vault; this.#now = now; this.#ttlMs = ttlMs;
  }

  #log(actor, action, detail = {}) {
    this.#audit.push({ seq: ++this.#seq, at: this.#now().toISOString(),
      actorType: actor.type, actorId: actor.id, action, ...detail });
  }

  #expireIfNeeded() {
    if (this.#state === "unlocked" && this.#now().getTime() >= Date.parse(this.#expiresAt)) {
      this.#state = "locked"; this.#method = null;
      this.#log({ type: "human", id: "system" }, "unlock.timeout", { result: "locked" });
    }
  }

  // 最小狀態：不含條目數／分類／標籤，避免未解鎖洩漏內容輪廓。
  status(actor) {
    assertActor(actor); this.#expireIfNeeded();
    return { state: this.#state, firstUnlockedAt: this.#firstUnlockedAt,
      expiresAt: this.#state === "unlocked" ? this.#expiresAt : null };
  }

  unlock(actor, { method } = {}) {
    assertActor(actor); this.#expireIfNeeded();
    const deny = (reason) => { this.#log(actor, "unlock", { result: "denied", reason }); throw new Error(`解鎖拒絕（fail-closed）：${reason}`); };
    if (actor.type !== "human") deny("AI 不得解鎖，須人類親自完成");
    if (!METHODS.has(method)) deny("解鎖方法須為 secure-vault/passkey/device-biometric/hardware-key（只登記名稱，不收密鑰值）");
    const now = this.#now();
    const first = this.#state === "never-unlocked";
    if (first) this.#firstUnlockedAt = now.toISOString();
    this.#state = "unlocked"; this.#unlockedAt = now.toISOString();
    this.#expiresAt = new Date(now.getTime() + this.#ttlMs).toISOString(); this.#method = method;
    this.#log(actor, first ? "unlock.first" : "unlock", { method, result: "unlocked", expiresAt: this.#expiresAt });
    return this.status(actor);
  }

  lock(actor) {
    assertActor(actor); this.#expireIfNeeded();
    if (actor.type !== "human") { this.#log(actor, "lock", { result: "denied", reason: "ai-cannot-lock" }); throw new Error("上鎖拒絕（fail-closed）：須人類執行"); }
    if (this.#state === "unlocked") this.#state = "locked";
    this.#method = null;
    this.#log(actor, "lock", { result: this.#state });
    return this.status(actor);
  }

  #guard(actor, action) {
    assertActor(actor); this.#expireIfNeeded();
    if (this.#state !== "unlocked") {
      this.#log(actor, action, { result: "denied", reason: this.#state });
      throw new Error(`聖櫃未解鎖（${this.#state}），存取拒絕（fail-closed）`);
    }
  }

  // 解鎖後才轉交 A3 介面；寫入仍走提案＋人類逐項核准，不因解鎖放寬。
  list(actor, filter) { this.#guard(actor, "read.list"); return this.#vault.list(actor, filter); }
  get(actor, id) { this.#guard(actor, "read.get"); return this.#vault.get(actor, id); }
  proposeCreate(actor, category, data) { this.#guard(actor, "write.propose.create"); return this.#vault.proposeCreate(actor, category, data); }
  proposeUpdate(actor, id, patch) { this.#guard(actor, "write.propose.update"); return this.#vault.proposeUpdate(actor, id, patch); }
  proposeArchive(actor, id) { this.#guard(actor, "write.propose.archive"); return this.#vault.proposeArchive(actor, id); }
  approveAndApply(actor, proposalId, hash) { this.#guard(actor, "write.apply"); return this.#vault.approveAndApply(actor, proposalId, hash); }
  rejectProposal(actor, proposalId) { this.#guard(actor, "write.reject"); return this.#vault.rejectProposal(actor, proposalId); }
  pendingProposals(actor) { this.#guard(actor, "read.pending"); return this.#vault.pendingProposals(actor); }

  // 稽核：人類隨時可查（含未解鎖期間的拒絕紀錄）；AI 僅解鎖後可查。
  auditLog(actor) {
    assertActor(actor); this.#expireIfNeeded();
    if (actor.type === "ai" && this.#state !== "unlocked") {
      this.#log(actor, "read.audit", { result: "denied", reason: this.#state });
      throw new Error(`聖櫃未解鎖（${this.#state}），存取拒絕（fail-closed）`);
    }
    return JSON.parse(JSON.stringify(this.#audit));
  }
}

// 防呆：解鎖呼叫若夾帶疑似密鑰欄位直接拒絕（呼叫端檢查用）。
export function assertNoSecretFields(obj) {
  for (const k of Object.keys(obj ?? {})) if (SECRET_KEYS.test(k)) throw new Error(`解鎖不得傳入密鑰欄位：${k}`);
  return true;
}
