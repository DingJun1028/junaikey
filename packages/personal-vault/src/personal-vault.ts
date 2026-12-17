/**
 * JunAiKey · 個人聖櫃 Personal Vault（階段 E 封裝，2026-12-17）
 *
 * DingJun 子目標「個人聖櫃五類與萬能標籤」A–D 定版後封裝進
 * JunAiKey repo。分工：聖櫃保管與分類、萬能元鑰授權與運用、
 * 人類最終核准。
 *
 * 安全邊界（正典）：
 * - metadata only：不接受、不保存任何密鑰值／密碼值／證件號碼；
 *   密鑰值只進 Secure Vault／環境變數，聖櫃只存參照名稱與狀態。
 *   禁止欄位與疑似密鑰值樣式遞迴掃描，命中一律拒絕不靜默丟棄。
 * - AI 直接讀 metadata；寫入走提案，人類逐項核准（綁 SHA-256、
 *   單次、1 小時逾期、stale 失效），AI 自核 fail-closed。無刪除，
 *   封存取代刪除。稽核只記動作／欄位名／雜湊，不記欄位值。
 * - 首次解鎖銜接：未解鎖／上鎖／逾時（15 分鐘）全 fail-closed；
 *   解鎖只准人類、只登記方法名稱，不接收密鑰值。
 * - 取用授權：evidence-gate（證據先行、allow、TTL 3600s、hash 綁
 *   entry+action+params+purpose）＋人類逐項核准，高風險另須 exact
 *   「GO」；授權單次 5 分鐘，只回存放參照名，密鑰值不經聖櫃傳遞。
 * - 萬能標籤跨五類（專案／狀態／用途＋別名）；到期／90 天輪換
 *   提醒最小揭露；匯出僅人類自願確認、白名單＋全文掃描無密鑰。
 * TypeBox，不用 Zod。未觸碰任何密鑰值；實際首次解鎖與 Supabase
 * 輪換仍逐項核准，不因本封裝自動執行。
 */
import { createHash, randomUUID } from "node:crypto";
import { Type, type Static } from "@sinclair/typebox";

export const CATEGORY_IDS = ["document", "certificate", "program", "api", "password"] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];
export const STATUSES = ["使用中", "待輪換", "已封存", "已撤銷"] as const;
export type EntryStatus = (typeof STATUSES)[number];

export interface FieldDef { id: string; label: string; required?: boolean; options?: string[]; default?: number }
export const COMMON_FIELDS: FieldDef[] = [
  { id: "name", label: "名稱", required: true },
  { id: "category", label: "分類", required: true },
  { id: "icon", label: "圖示" },
  { id: "tags", label: "萬能標籤" },
  { id: "sourceRef", label: "來源／存放參照", required: true },
  { id: "status", label: "狀態", required: true },
  { id: "expiresAt", label: "到期／輪換日" },
  { id: "lastCheckedAt", label: "上次確認日" },
  { id: "note", label: "備註" },
  { id: "createdAt", label: "建立時間" },
  { id: "updatedAt", label: "更新時間" },
];

export const CATEGORIES: Record<CategoryId, { label: string; defaultIcon: string; alternateIcons: string[]; fields: FieldDef[] }> = {
  document: { label: "文件", defaultIcon: "📄", alternateIcons: ["📑", "🗂️"], fields: [
    { id: "documentType", label: "類型", options: ["合約", "報告書", "簡報", "證明", "其他"] },
    { id: "version", label: "版本" },
    { id: "project", label: "所屬專案", options: ["JunAiKey", "ESG GO", "OmniCard", "SceneStep", "個人"] },
    { id: "storageRef", label: "存放位置參照" }, { id: "shareStatus", label: "分享狀態" } ] },
  certificate: { label: "證件", defaultIcon: "🪪", alternateIcons: ["🎫", "🛂"], fields: [
    { id: "certificateType", label: "證件種類", options: ["身分證", "護照", "駕照", "健保卡", "其他"] },
    { id: "issuer", label: "發證單位" }, { id: "validUntil", label: "有效期限" },
    { id: "renewReminderDays", label: "換發提醒提前天數", default: 90 },
    { id: "originalLocationRef", label: "正本存放處參照" } ] },
  program: { label: "程式", defaultIcon: "💻", alternateIcons: ["🧩", "⚙️"], fields: [
    { id: "repoRef", label: "repo 參照" }, { id: "mainBranch", label: "主要分支" },
    { id: "deployRef", label: "部署位置" },
    { id: "visibility", label: "授權方式", options: ["公開", "私有"] },
    { id: "ciStatusRef", label: "CI 狀態參照" }, { id: "owner", label: "負責人" } ] },
  api: { label: "API", defaultIcon: "🔌", alternateIcons: ["🛰️", "🔗"], fields: [
    { id: "service", label: "服務名" }, { id: "purpose", label: "用途" },
    { id: "environment", label: "環境", options: ["正式", "測試"] },
    { id: "envVarName", label: "存放參照（環境變數名）" },
    { id: "quotaNote", label: "額度／計費方式" },
    { id: "rotationDays", label: "輪換週期（天）", default: 90 },
    { id: "accessLevel", label: "取用授權等級", options: ["一般", "高風險"] } ] },
  password: { label: "密碼", defaultIcon: "🔑", alternateIcons: ["🗝️", "🔐"], fields: [
    { id: "service", label: "服務名" },
    { id: "loginMethod", label: "登入方式", options: ["密碼", "Google", "GitHub", "Passkey", "OTP"] },
    { id: "vaultRef", label: "Secure Vault 條目參照名" },
    { id: "twoFactorStatus", label: "2FA 狀態", options: ["已啟用", "未啟用"] },
    { id: "lastChangedAt", label: "上次更換日" },
    { id: "rotationDays", label: "輪換週期（天）", default: 90 } ] },
};

export const TAG_SYSTEM = {
  project: ["junaikey", "esg-go", "omnicard", "scenestep", "個人", "家庭"],
  status: ["待輪換", "即將到期", "已封存", "高風險"],
  purpose: ["登入", "部署", "付款", "對外分享", "僅本人"],
  aliases: { "元鑰": "junaikey", junaiKey: "junaikey", JunAiKey: "junaikey" } as Record<string, string>,
};

export type VaultEntry = {
  id?: string; name: string; category: CategoryId; icon?: unknown; tags?: string[];
  sourceRef: string; status: EntryStatus; expiresAt?: string; lastCheckedAt?: string;
  note?: string; createdAt?: string; updatedAt?: string;
  [key: string]: unknown;
};
export const EntrySchema = Type.Object({
  name: Type.String({ minLength: 1 }),
  category: Type.Union(CATEGORY_IDS.map((c) => Type.Literal(c))),
  sourceRef: Type.String({ minLength: 1 }),
  status: Type.Union(STATUSES.map((s) => Type.Literal(s))),
  tags: Type.Optional(Type.Array(Type.String())),
});
export type EntryInput = Static<typeof EntrySchema> & Record<string, unknown>;

const FORBIDDEN_KEY = /(password|passwd|secret|token|api[-_]?key|credential|private[-_]?key|id[-_]?number|card[-_]?number|密碼值|密鑰值|證件號碼|身分證字號|卡號)/i;
const FORBIDDEN_VALUE = /(sb_secret_|sbp_|ghp_|github_pat_|sk-[A-Za-z0-9]|-----BEGIN [A-Z ]*PRIVATE KEY-----|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.)/;

export function scanForbidden(value: unknown, path = "entry", errors: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((v, i) => scanForbidden(v, `${path}[${i}]`, errors));
  else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      // category=password / loginMethod=密碼 是分類名非密鑰欄位；password 類專屬欄位名不含值
      if (FORBIDDEN_KEY.test(k) && k !== "category") errors.push(`禁止欄位：${path}.${k}（metadata only，不存密鑰值）`);
      scanForbidden(v, `${path}.${k}`, errors);
    }
  } else if (typeof value === "string" && FORBIDDEN_VALUE.test(value)) {
    errors.push(`疑似密鑰值：${path}（只存參照，不存值）`);
  }
  return errors;
}

export function normalizeTags(tags: unknown[] = []): string[] {
  const out: string[] = [];
  for (const raw of tags) {
    const t = TAG_SYSTEM.aliases[String(raw).trim()] ?? String(raw).trim();
    if (t && !out.includes(t)) out.push(t);
  }
  return out;
}
export const canonicalTag = (raw: string): string => TAG_SYSTEM.aliases[String(raw).trim()] ?? String(raw).trim();

export function validateIcon(icon: unknown): string[] {
  if (typeof icon === "string") return icon.trim() ? [] : ["圖示不可為空"];
  if (icon && typeof icon === "object" && (icon as { type?: string }).type === "image") {
    const i = icon as { src?: string; fit?: string }; const errors: string[] = [];
    if (!i.src) errors.push("圖檔圖示需 src 參照");
    if (!["contain", "cover"].includes(i.fit ?? "")) errors.push("圖檔只等比例縮放／裁切（fit=contain|cover），禁止拉伸變形");
    return errors;
  }
  return ["圖示須為 emoji 字串或 {type:'image',src,fit}"];
}

export function validateEntry(entry: unknown): string[] {
  const errors: string[] = [];
  if (!entry || typeof entry !== "object") return ["條目須為物件"];
  const e = entry as VaultEntry;
  const cat = CATEGORIES[e.category];
  if (!cat) errors.push(`分類不合法：${String(e.category)}（文件/證件/程式/API/密碼）`);
  for (const f of COMMON_FIELDS.filter((f) => f.required)) if (!e[f.id]) errors.push(`必填缺漏：${f.label}`);
  if (e.status && !STATUSES.includes(e.status)) errors.push(`狀態不合法：${e.status}`);
  if (e.icon !== undefined) errors.push(...validateIcon(e.icon));
  if (cat) {
    const allowed = new Set(["id", ...COMMON_FIELDS.map((f) => f.id), ...cat.fields.map((f) => f.id)]);
    for (const k of Object.keys(e)) if (!allowed.has(k)) errors.push(`未知欄位：${k}（${cat.label}範本外）`);
    for (const f of cat.fields) {
      const v = e[f.id];
      if (f.options && v !== undefined && !f.options.includes(String(v))) errors.push(`${f.label}不合法：${String(v)}`);
    }
  }
  scanForbidden(e, "entry", errors);
  return errors;
}

export function createEntry(category: CategoryId, data: Record<string, unknown> = {}, now = new Date()): VaultEntry {
  const cat = CATEGORIES[category];
  if (!cat) throw new Error(`分類不合法：${String(category)}`);
  const pre = scanForbidden(data, "data");
  if (pre.length) throw new Error(pre.join("；"));
  const entry: VaultEntry = {
    id: randomUUID(), name: String(data.name ?? ""), category,
    icon: data.icon ?? cat.defaultIcon, tags: normalizeTags((data.tags as unknown[]) ?? []),
    sourceRef: String(data.sourceRef ?? ""), status: (data.status as EntryStatus) ?? "使用中",
    createdAt: now.toISOString(), updatedAt: now.toISOString(),
  };
  for (const f of cat.fields) {
    if (data[f.id] !== undefined) entry[f.id] = data[f.id];
    else if (f.default !== undefined) entry[f.id] = f.default;
  }
  for (const id of ["expiresAt", "lastCheckedAt", "note"]) if (data[id] !== undefined) entry[id] = data[id];
  if ((category === "api" || category === "password") && !entry.expiresAt) {
    const days = Number(entry.rotationDays ?? 90);
    const base = entry.lastChangedAt ? new Date(`${String(entry.lastChangedAt)}T00:00:00+08:00`) : now;
    entry.expiresAt = new Date(base.getTime() + days * 86400000)
      .toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" });
  }
  const errors = validateEntry(entry);
  if (errors.length) throw new Error(errors.join("；"));
  return entry;
}

export function setEntryIcon(entry: VaultEntry, icon: unknown): VaultEntry {
  const errors = validateIcon(icon);
  if (errors.length) throw new Error(errors.join("；"));
  const next = { ...entry, icon, updatedAt: new Date().toISOString() };
  const readback = JSON.parse(JSON.stringify(next)) as VaultEntry;
  if (JSON.stringify(readback.icon) !== JSON.stringify(icon)) throw new Error("圖示回讀不一致");
  return readback;
}
export function categoryIcon(category: CategoryId, overrides: Record<string, unknown> = {}): unknown {
  return overrides[category] ?? CATEGORIES[category]?.defaultIcon;
}

export const hashOf = (value: unknown): string =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value as object).sort()
      .map((k) => `${JSON.stringify(k)}:${canonicalJson((value as Record<string, unknown>)[k])}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}
/** 與 junaikey evidence-gate argsHash 同公式（D3 對齊）。 */
export const repoArgsHash = (tool: string, args: unknown): string =>
  createHash("sha256").update(canonicalJson({ tool, args })).digest("hex");

export type Actor = { type: "human" | "ai"; id: string };
export const PROPOSAL_TTL_MS = 60 * 60 * 1000;
export const UNLOCK_TTL_MS = 15 * 60 * 1000;
export const EVIDENCE_TTL_MS = 60 * 60 * 1000;
export const GRANT_TTL_MS = 5 * 60 * 1000;
export const HIGH_RISK_ACTIONS = ["付款", "刪除", "對外分享", "輪換", "撤銷", "pay", "delete", "share", "rotate", "revoke"];
export const DIVISION_OF_LABOR = Object.freeze({
  vault: "聖櫃保管與分類（metadata only）",
  junaikey: "萬能元鑰授權與運用（evidence-gate／GO gate）",
  human: "人類最終核准（逐項）",
});

export function classifyRisk(entry: VaultEntry, action: string): "high" | "normal" {
  if (HIGH_RISK_ACTIONS.some((a) => action.includes(a))) return "high";
  if (entry.category === "password" || entry.accessLevel === "高風險") return "high";
  if ((entry.tags ?? []).map(canonicalTag).includes("高風險")) return "high";
  return "normal";
}

export function effectiveDue(entry: VaultEntry): string | null {
  if (entry.expiresAt) return String(entry.expiresAt);
  if (entry.category === "certificate" && entry.validUntil) return String(entry.validUntil);
  return null;
}
export function daysUntilDue(entry: VaultEntry, now = new Date()): number | null {
  const due = effectiveDue(entry);
  if (!due) return null;
  const today = now.toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" });
  return Math.round((Date.parse(`${due}T00:00:00+08:00`) - Date.parse(`${today}T00:00:00+08:00`)) / 86400000);
}
export function derivedTags(entry: VaultEntry, now = new Date()): string[] {
  const out: string[] = []; const d = daysUntilDue(entry, now);
  if (d !== null && d < 0) out.push("已逾期");
  if (d !== null && d >= 0 && d <= 30) out.push("即將到期");
  if (entry.status === "待輪換" || (d !== null && d <= 30 && (entry.category === "api" || entry.category === "password"))) out.push("待輪換");
  if (classifyRisk(entry, "") === "high") out.push("高風險");
  return [...new Set(out)];
}

interface Proposal { id: string; kind: string; entryId?: string; payload: VaultEntry; hash: string; createdAt: number; used: boolean }
interface Grant { id: string; entryId: string; action: string; paramsHash: string; expiresAt: number; used: boolean; approved: boolean }
export interface AuditRecord { seq: number; at: string; actor: string; action: string; target?: string; fields?: string[]; hash?: string; result: string }

/**
 * 聖櫃本體：解鎖閘門＋AI 讀寫提案＋標籤搜尋／提醒／匯出＋取用授權。
 * now 可注入以利測試；所有寫入與取用 fail-closed。
 */
export class PersonalVault {
  #entries = new Map<string, VaultEntry>();
  #proposals = new Map<string, Proposal>();
  #grants = new Map<string, Grant>();
  #audit: AuditRecord[] = [];
  #state: "never-unlocked" | "unlocked" | "locked" = "never-unlocked";
  #unlockedAt = 0;
  #now: () => number;
  constructor(opts: { now?: () => number } = {}) { this.#now = opts.now ?? (() => Date.now()); }

  #log(actor: Actor | string, action: string, result: string, extra: Partial<AuditRecord> = {}): void {
    this.#audit.push({ seq: this.#audit.length + 1, at: new Date(this.#now()).toISOString(),
      actor: typeof actor === "string" ? actor : `${actor.type}:${actor.id}`, action, result, ...extra });
  }
  #checkUnlocked(actor: Actor, action: string): void {
    if (this.#state === "unlocked" && this.#now() - this.#unlockedAt > UNLOCK_TTL_MS) {
      this.#state = "locked"; this.#log("system", "unlock-expired", "locked");
    }
    if (this.#state !== "unlocked") {
      this.#log(actor, action, "denied-locked");
      throw new Error("聖櫃未解鎖（fail-closed）");
    }
  }
  status(): { state: string } { return { state: this.#state }; }
  unlock(actor: Actor, method: string): void {
    if (actor.type !== "human") { this.#log(actor, "unlock", "denied-ai"); throw new Error("AI 不得解鎖"); }
    if (!["secure-vault", "passkey", "device-biometric", "hardware-key"].includes(method))
      throw new Error(`解鎖方法不合法：${method}（只登記方法名稱，不收密鑰值）`);
    const first = this.#state === "never-unlocked";
    this.#state = "unlocked"; this.#unlockedAt = this.#now();
    this.#log(actor, first ? "first-unlock" : "unlock", "ok", { fields: [method] });
  }
  lock(actor: Actor): void {
    if (actor.type !== "human") throw new Error("AI 不得上鎖");
    this.#state = "locked"; this.#log(actor, "lock", "ok");
  }
  audit(actor: Actor): AuditRecord[] {
    if (actor.type === "ai") this.#checkUnlocked(actor, "audit");
    return structuredClone(this.#audit);
  }

  // AI 直接讀 metadata（解鎖後）
  list(actor: Actor, filter: { category?: CategoryId; status?: EntryStatus; tag?: string; keyword?: string } = {}): VaultEntry[] {
    this.#checkUnlocked(actor, "list");
    let out = [...this.#entries.values()];
    if (filter.category) out = out.filter((e) => e.category === filter.category);
    if (filter.status) out = out.filter((e) => e.status === filter.status);
    if (filter.tag) { const t = canonicalTag(filter.tag); out = out.filter((e) => (e.tags ?? []).map(canonicalTag).includes(t)); }
    if (filter.keyword) out = out.filter((e) => JSON.stringify(e).includes(filter.keyword!));
    this.#log(actor, "list", "ok", { fields: Object.keys(filter) });
    return structuredClone(out);
  }
  get(actor: Actor, id: string): VaultEntry | null {
    this.#checkUnlocked(actor, "get");
    const e = this.#entries.get(id);
    return e ? structuredClone(e) : null;
  }

  #propose(actor: Actor, kind: string, payload: VaultEntry, entryId?: string): { id: string; hash: string } {
    this.#checkUnlocked(actor, `propose-${kind}`);
    const errors = validateEntry(payload);
    if (errors.length) throw new Error(errors.join("；"));
    const p: Proposal = { id: randomUUID(), kind, entryId, payload: structuredClone(payload),
      hash: hashOf({ kind, entryId, payload }), createdAt: this.#now(), used: false };
    this.#proposals.set(p.id, p);
    this.#log(actor, `propose-${kind}`, "ok", { target: entryId, fields: Object.keys(payload), hash: p.hash });
    return { id: p.id, hash: p.hash };
  }
  proposeCreate(actor: Actor, category: CategoryId, data: Record<string, unknown>) {
    return this.#propose(actor, "create", createEntry(category, data, new Date(this.#now())));
  }
  proposeUpdate(actor: Actor, id: string, patch: Record<string, unknown>) {
    this.#checkUnlocked(actor, "propose-update");
    const cur = this.#entries.get(id);
    if (!cur) throw new Error("條目不存在");
    return this.#propose(actor, "update", { ...structuredClone(cur), ...patch, id, updatedAt: new Date(this.#now()).toISOString() }, id);
  }
  proposeArchive(actor: Actor, id: string) {
    return this.proposeUpdate(actor, id, { status: "已封存" });
  }
  approveAndApply(actor: Actor, proposalId: string, hash: string): VaultEntry {
    this.#checkUnlocked(actor, "approve");
    const p = this.#proposals.get(proposalId);
    const deny = (msg: string): never => { this.#log(actor, "approve", "denied", { hash }); throw new Error(msg); };
    if (actor.type !== "human") deny("AI 自核拒絕（fail-closed）");
    if (!p || p.used) deny("提案不存在或已使用");
    if (p!.hash !== hash) deny("提案雜湊不符");
    if (this.#now() - p!.createdAt > PROPOSAL_TTL_MS) { p!.used = true; deny("提案逾期失效"); }
    if (p!.kind === "update" && p!.entryId) {
      const cur = this.#entries.get(p!.entryId);
      if (!cur) deny("目標不存在（stale）");
    }
    const errors = validateEntry(p!.payload);
    if (errors.length) deny(errors.join("；"));
    p!.used = true;
    const entry = structuredClone(p!.payload);
    entry.id = p!.entryId ?? entry.id ?? randomUUID();
    this.#entries.set(entry.id, entry);
    this.#log(actor, "approve-apply", "ok", { target: entry.id, fields: Object.keys(entry), hash: p!.hash });
    return structuredClone(entry);
  }
  rejectProposal(actor: Actor, proposalId: string): void {
    this.#checkUnlocked(actor, "reject");
    if (actor.type !== "human") throw new Error("僅人類可駁回提案");
    const p = this.#proposals.get(proposalId);
    if (p) p.used = true;
    this.#log(actor, "reject", "ok", { hash: p?.hash });
  }

  search(actor: Actor, criteria: { tags?: string[]; keyword?: string; category?: CategoryId; dueWithinDays?: number } = {}): VaultEntry[] {
    this.#checkUnlocked(actor, "search");
    const now = new Date(this.#now());
    let out = [...this.#entries.values()].filter((e) => e.status !== "已封存");
    for (const raw of criteria.tags ?? []) {
      const t = canonicalTag(raw);
      out = out.filter((e) => (e.tags ?? []).map(canonicalTag).includes(t) || derivedTags(e, now).includes(t));
    }
    if (criteria.keyword) out = out.filter((e) => JSON.stringify(e).includes(criteria.keyword!));
    if (criteria.category) out = out.filter((e) => e.category === criteria.category);
    if (criteria.dueWithinDays !== undefined)
      out = out.filter((e) => { const d = daysUntilDue(e, now); return d !== null && d <= criteria.dueWithinDays!; });
    out.sort((a, b) => (daysUntilDue(a, now) ?? 1e9) - (daysUntilDue(b, now) ?? 1e9));
    return structuredClone(out);
  }
  reminders(actor: Actor, leadDays = 30): { id?: string; name: string; category: CategoryId; due: string; days: number; level: string }[] {
    this.#checkUnlocked(actor, "reminders");
    const now = new Date(this.#now()); const out = [];
    for (const e of this.#entries.values()) {
      if (e.status === "已封存" || e.status === "已撤銷") continue;
      const d = daysUntilDue(e, now); if (d === null) continue;
      const lead = e.category === "certificate" ? Number(e.renewReminderDays ?? 90) : leadDays;
      if (d > lead) continue;
      out.push({ id: e.id, name: e.name, category: e.category, due: effectiveDue(e)!,
        days: d, level: d < 0 ? "已逾期" : d <= 7 ? "緊急" : d <= 30 ? "即將到期" : "提前提醒" });
    }
    return out.sort((a, b) => a.days - b.days);
  }
  exportMetadata(actor: Actor, opts: { confirm?: boolean; format?: "json" | "csv" } = {}): { content: string; sha256: string; bytes: number } {
    this.#checkUnlocked(actor, "export");
    if (actor.type !== "human" || opts.confirm !== true) throw new Error("匯出僅人類自願確認（AI 不得代匯）");
    const rows = [...this.#entries.values()].map((e) => ({
      name: e.name, category: e.category, status: e.status, tags: (e.tags ?? []).join("|"),
      sourceRef: e.sourceRef, expiresAt: effectiveDue(e) ?? "",
    }));
    const content = opts.format === "csv"
      ? ["name,category,status,tags,sourceRef,expiresAt",
         ...rows.map((r) => [r.name, r.category, r.status, r.tags, r.sourceRef, r.expiresAt]
           .map((v) => `"${String(v).replaceAll('"', '""')}"`).join(","))].join("\n")
      : JSON.stringify(rows, null, 2);
    if (scanForbidden(content).length || FORBIDDEN_VALUE.test(content)) throw new Error("匯出掃描命中疑似密鑰，拒絕產出");
    const sha256 = createHash("sha256").update(content).digest("hex");
    this.#log(actor, "export", "ok", { fields: [opts.format ?? "json", String(rows.length)], hash: sha256 });
    return { content, sha256, bytes: Buffer.byteLength(content) };
  }

  /** 取用授權：evidence 先行 → 人類核准（高風險 exact GO）→ 單次兌換只回參照名。 */
  requestUse(actor: Actor, entryId: string, action: string,
    opts: { params?: Record<string, unknown>; purpose?: string;
      evidence?: { verdict: string; issuedAt: number } } = {}): { id: string; risk: string; hash: string } {
    this.#checkUnlocked(actor, "request-use");
    const entry = this.#entries.get(entryId);
    if (!entry || entry.status === "已封存" || entry.status === "已撤銷") throw new Error("條目不存在或不可取用");
    const params = opts.params ?? {};
    const bad = scanForbidden(params, "params");
    if (bad.length) throw new Error(bad.join("；"));
    const ev = opts.evidence;
    if (!ev || ev.verdict !== "allow") throw new Error("evidence-gate 未 allow（fail-closed）");
    if (this.#now() - ev.issuedAt > EVIDENCE_TTL_MS) throw new Error("evidence 逾期（TTL 3600s）");
    const hash = repoArgsHash(`vault.${action}`, { entryId, action, params, purpose: opts.purpose ?? "" });
    const g: Grant = { id: randomUUID(), entryId, action, paramsHash: hash,
      expiresAt: this.#now() + GRANT_TTL_MS, used: false, approved: false };
    this.#grants.set(g.id, g);
    this.#log(actor, "request-use", "ok", { target: entryId, fields: [action], hash });
    return { id: g.id, risk: classifyRisk(entry, action), hash };
  }
  approveUse(actor: Actor, grantId: string, opts: { go?: string } = {}): void {
    this.#checkUnlocked(actor, "approve-use");
    if (actor.type !== "human") throw new Error("AI 自核拒絕");
    const g = this.#grants.get(grantId);
    if (!g || g.used || this.#now() > g.expiresAt) throw new Error("授權不存在／已用／逾期");
    const entry = this.#entries.get(g.entryId)!;
    if (classifyRisk(entry, g.action) === "high" && opts.go !== "GO")
      throw new Error("高風險取用須人類 exact「GO」");
    g.approved = true;
    this.#log(actor, "approve-use", "ok", { target: g.entryId, hash: g.paramsHash });
  }
  redeemUse(actor: Actor, grantId: string): { entryId: string; action: string; sourceRef: string } {
    this.#checkUnlocked(actor, "redeem-use");
    const g = this.#grants.get(grantId);
    if (!g || g.used || !g.approved || this.#now() > g.expiresAt) throw new Error("授權未核准／已用／逾期（fail-closed）");
    g.used = true;
    const entry = this.#entries.get(g.entryId)!;
    this.#log(actor, "redeem-use", "ok", { target: g.entryId, hash: g.paramsHash });
    return { entryId: g.entryId, action: g.action, sourceRef: entry.sourceRef };
  }

  healthCheck(actor: Actor): { total: number; findings: { id?: string; name: string; kind: string }[] } {
    this.#checkUnlocked(actor, "health");
    const now = new Date(this.#now()); const findings = [];
    for (const e of this.#entries.values()) {
      const d = daysUntilDue(e, now);
      if (d !== null && d < 0) findings.push({ id: e.id, name: e.name, kind: "已逾期" });
      else if (d !== null && d <= 30) findings.push({ id: e.id, name: e.name, kind: "待輪換" });
      if (e.category === "password" && e.twoFactorStatus === "未啟用")
        findings.push({ id: e.id, name: e.name, kind: "2FA未啟用" });
      if (!e.sourceRef) findings.push({ id: e.id, name: e.name, kind: "缺參照" });
    }
    return { total: this.#entries.size, findings };
  }
}

/** D2 每週健康彙總（最小揭露；同雜湊安靜去重由呼叫端比對 sha256）。 */
export function buildWeeklyReport(entries: VaultEntry[], skipped: { name: string; reason: string }[] = [],
  now = new Date()): { total: number; dueSoon: number; pendingCreate: number; pendingFix: number; sha256: string } {
  const dueSoon = entries.filter((e) => { const d = daysUntilDue(e, now); return d !== null && d <= 30 && e.status !== "已封存"; }).length;
  const pendingCreate = skipped.filter((s) => s.reason.includes("待建立")).length;
  const pendingFix = entries.filter((e) => (e.tags ?? []).includes("待修復")).length
    + skipped.filter((s) => s.reason.includes("待修復")).length;
  const body = { total: entries.length, dueSoon, pendingCreate, pendingFix };
  return { ...body, sha256: hashOf(body) };
}

/** D3 repo 介面對齊：evidence-gate GuardrailSpec 形狀（只轉換不 import repo 碼）。 */
export function toGuardrailSpec(entry: VaultEntry, action: string) {
  return {
    tool: `vault.${action}`,
    category: "credential",
    risk: classifyRisk(entry, action),
    requiresHumanApproval: true,
    requiresGo: classifyRisk(entry, action) === "high",
    evidenceTtlSeconds: 3600,
    argsHash: repoArgsHash(`vault.${action}`, { entryId: entry.id, action }),
  };
}
