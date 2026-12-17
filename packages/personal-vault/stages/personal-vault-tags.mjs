// 個人聖櫃階段 B：萬能標籤完全運用（2026-12-17）
// B1 標籤體系（跨五類統一、別名、層級）／B2 搜尋（標籤+關鍵字+到期）
// B3 到期／90 天輪換提醒／B4 自願匯出 metadata（無密鑰值）
// 安全邊界：metadata only；經 A4 解鎖閘門讀取，未解鎖 fail-closed；
// 匯出須人類自願確認，匯出前後雙重掃描疑似密鑰值，命中即拒絕不產出。

import { createHash } from "node:crypto";
import { CATEGORIES, TAG_SYSTEM, normalizeTags, validateEntry } from "./personal-vault.mjs";

export const TAG_DIMENSIONS = {
  "專案": TAG_SYSTEM.project,
  "狀態": TAG_SYSTEM.status,
  "用途": TAG_SYSTEM.purpose,
};
// 層級：父標籤涵蓋子標籤（搜尋父標籤命中子標籤條目）。
// 層級僅維度→標籤與路徑父子；專案不自動繼承用途標籤，避免搜尋誤命中。
export const TAG_HIERARCHY = {
  "專案": TAG_SYSTEM.project,
  "狀態": TAG_SYSTEM.status,
  "用途": TAG_SYSTEM.purpose,
};
const FORBIDDEN_VALUE = /(sb_secret_|sbp_|ghp_|github_pat_|sk-[A-Za-z0-9]|-----BEGIN [A-Z ]*PRIVATE KEY-----|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.)/;
const clone = (v) => JSON.parse(JSON.stringify(v));

export function canonicalTag(raw) {
  const t = String(raw ?? "").trim();
  if (!t) return "";
  // 層級路徑逐段正規化：專案/元鑰 -> 專案/junaikey
  return t.split("/").map((seg) => {
    const s = seg.trim();
    return TAG_SYSTEM.aliases[s] ?? s;
  }).filter(Boolean).join("/");
}
const tagKey = (t) => canonicalTag(t).toLowerCase();

// 展開標籤：自身＋別名正規形＋層級子孫＋路徑末段（專案/junaikey 亦以 junaikey 查得到）
export function expandTag(raw) {
  const out = new Set();
  const queue = [canonicalTag(raw)];
  while (queue.length) {
    const t = queue.shift();
    if (!t || out.has(tagKey(t))) continue;
    out.add(tagKey(t));
    const leaf = t.split("/").at(-1);
    if (leaf !== t) queue.push(leaf);
    for (const child of TAG_HIERARCHY[t] ?? TAG_HIERARCHY[leaf] ?? []) queue.push(child);
  }
  return [...out];
}

function entryTagKeys(entry) {
  const keys = new Set();
  for (const t of entry.tags ?? []) for (const k of expandTag(t)) keys.add(k);
  return keys;
}
export function hasTag(entry, tag) {
  const keys = entryTagKeys(entry);
  return expandTag(tag).some((k) => keys.has(k)) || keys.has(tagKey(tag));
}

function assertEntries(entries) {
  if (!Array.isArray(entries)) throw new Error("entries 須為陣列");
  for (const e of entries) {
    const { id, ...rest } = e ?? {};
    const errors = validateEntry(rest);
    if (errors.length) throw new Error(`條目不合法，拒絕處理（fail-closed）：${errors.join("；")}`);
  }
}

// ---------- B1 標籤體系：跨類索引與標籤樹 ----------
export function buildTagIndex(entries) {
  assertEntries(entries);
  const index = {};
  for (const e of entries) {
    for (const t of normalizeTags(e.tags ?? []).map(canonicalTag)) {
      const leaf = t.split("/").at(-1);
      for (const key of new Set([t, leaf])) {
        index[key] ??= { tag: key, count: 0, categories: {} };
        index[key].count++;
        index[key].categories[e.category] = (index[key].categories[e.category] ?? 0) + 1;
      }
    }
  }
  return Object.values(index).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export function tagTree() {
  return Object.fromEntries(Object.entries(TAG_DIMENSIONS).map(([dim, tags]) => [
    dim, tags.map((t) => ({ tag: t, path: `${dim}/${t}`, children: TAG_HIERARCHY[t] ?? [] })),
  ]));
}

// ---------- 到期／輪換日推導（B2/B3 共用） ----------
const DAY = 86400000;
export function taipeiToday(now = new Date()) {
  return now.toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" });
}
function dateOnlyMs(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s ?? ""));
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : null;
}
export function effectiveDue(entry) {
  if (entry.expiresAt) return { dueAt: String(entry.expiresAt).slice(0, 10),
    kind: ["api", "password"].includes(entry.category) ? "輪換" : "到期" };
  if (entry.category === "certificate" && entry.validUntil)
    return { dueAt: String(entry.validUntil).slice(0, 10), kind: "到期" };
  if ((entry.category === "api" || entry.category === "password")) {
    const base = entry.lastChangedAt ?? entry.createdAt;
    const baseMs = dateOnlyMs(base);
    if (baseMs !== null) {
      const due = new Date(baseMs + (entry.rotationDays ?? 90) * DAY).toISOString().slice(0, 10);
      return { dueAt: due, kind: "輪換" };
    }
  }
  return null;
}
export function daysUntilDue(entry, now = new Date()) {
  const due = effectiveDue(entry);
  if (!due) return null;
  const dueMs = dateOnlyMs(due.dueAt), todayMs = dateOnlyMs(taipeiToday(now));
  return { ...due, days: Math.round((dueMs - todayMs) / DAY) };
}
// 動態狀態標籤（不落盤）：由到期狀態驅動，供 B2/B3 篩選與提醒。
export function derivedTags(entry, now = new Date()) {
  const out = [];
  const d = daysUntilDue(entry, now);
  if (d && !["已封存", "已撤銷"].includes(entry.status)) {
    if (d.days < 0) out.push("已逾期", d.kind === "輪換" ? "待輪換" : "即將到期");
    else if (d.days <= 30) out.push("即將到期", ...(d.kind === "輪換" ? ["待輪換"] : []));
  }
  if (entry.accessLevel === "高風險") out.push("高風險");
  return [...new Set(out)];
}

// ---------- B2 搜尋：標籤＋關鍵字＋到期，只回 metadata ----------
export function searchEntries(entries, criteria = {}, now = new Date()) {
  assertEntries(entries);
  const { tags, query, category, status, dueWithinDays, dueBefore, dueAfter, includeArchived = false } = criteria;
  const wanted = tags ? normalizeTags(tags).map(canonicalTag) : null;
  const q = query ? String(query).toLowerCase() : null;
  const out = [];
  for (const e of entries) {
    if (!includeArchived && ["已封存", "已撤銷"].includes(e.status) && !status) continue;
    if (category && e.category !== category) continue;
    if (status && e.status !== status) continue;
    const withDerived = { ...e, tags: [...new Set([...(e.tags ?? []), ...derivedTags(e, now)])] };
    if (wanted && !wanted.every((t) => hasTag(withDerived, t))) continue;
    if (q) {
      const hay = [e.name, e.sourceRef, e.note, e.service, e.project, CATEGORIES[e.category]?.label,
        ...(withDerived.tags ?? [])].filter(Boolean).join(" ").toLowerCase();
      if (!hay.includes(q)) continue;
    }
    const d = daysUntilDue(e, now);
    if (dueWithinDays !== undefined && (!d || d.days > dueWithinDays)) continue;
    if (dueBefore && (!d || d.dueAt > dueBefore)) continue;
    if (dueAfter && (!d || d.dueAt < dueAfter)) continue;
    out.push({ ...clone(e), derivedTags: derivedTags(e, now), due: d });
  }
  return out.sort((a, b) =>
    (a.due?.days ?? Infinity) - (b.due?.days ?? Infinity) || a.name.localeCompare(b.name));
}

// ---------- B3 提醒：到期／輪換（證件提前 renewReminderDays、其餘 leadDays） ----------
export function reminders(entries, { now = new Date(), leadDays = 30 } = {}) {
  assertEntries(entries);
  const out = [];
  for (const e of entries) {
    if (["已封存", "已撤銷"].includes(e.status)) continue;
    const d = daysUntilDue(e, now);
    if (!d) continue;
    const lead = e.category === "certificate" ? (e.renewReminderDays ?? 90) : leadDays;
    if (d.days > lead) continue;
    const level = d.days < 0 ? "已逾期" : d.days <= 7 ? "緊急" : d.days <= 30 ? "即將到期" : "提前提醒";
    // 提醒最小揭露：名稱／分類／到期／天數／標籤，不含 sourceRef／備註，更不含密鑰值。
    out.push({
      id: e.id ?? null, name: e.name, category: e.category,
      categoryLabel: CATEGORIES[e.category]?.label, kind: d.kind, dueAt: d.dueAt,
      days: d.days, level, tags: [...new Set([...(e.tags ?? []), ...derivedTags(e, now)])],
      message: `${e.name}（${CATEGORIES[e.category]?.label}）${d.kind}日 ${d.dueAt}，` +
        (d.days < 0 ? `已逾期 ${-d.days} 天` : d.days === 0 ? "就是今天" : `剩 ${d.days} 天`),
    });
  }
  return out.sort((a, b) => a.days - b.days || a.name.localeCompare(b.name));
}

// ---------- B4 自願匯出：人類確認＋白名單欄位＋掃描無密鑰 ----------
const EXPORT_FIELDS = ["id", "name", "category", "icon", "tags", "status", "expiresAt",
  "lastCheckedAt", "sourceRef", "createdAt", "updatedAt"];
export function exportMetadata(entries, { actor, confirm, format = "json", now = new Date() } = {}) {
  if (!actor || actor.type !== "human") throw new Error("匯出須人類親自執行（自願匯出），AI 不得代匯");
  if (confirm !== true) throw new Error("匯出須人類明確確認 confirm:true（自願）");
  if (!["json", "csv"].includes(format)) throw new Error("format 須為 json|csv");
  assertEntries(entries);
  const rows = entries.map((e) => {
    const row = {};
    for (const f of EXPORT_FIELDS) if (e[f] !== undefined) row[f] = clone(e[f]);
    for (const f of CATEGORIES[e.category].fields) if (e[f.id] !== undefined) row[f.id] = clone(e[f.id]);
    row.tags = normalizeTags(e.tags ?? []).map(canonicalTag);
    if (row.icon && typeof row.icon === "object") row.icon = row.icon.src; // 只留參照
    return row;
  });
  let content;
  if (format === "json") {
    content = JSON.stringify({
      kind: "omnivault-personal-vault-metadata", version: 1,
      exportedAt: now.toISOString(), count: rows.length,
      note: "metadata only，無密鑰值；密鑰只存 Secure Vault／環境變數",
      entries: rows,
    }, null, 2);
  } else {
    const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
    const esc = (v) => `"${String(Array.isArray(v) ? v.join(";") : v ?? "").replaceAll('"', '""')}"`;
    content = [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
  }
  if (FORBIDDEN_VALUE.test(content)) throw new Error("匯出掃描命中疑似密鑰值，拒絕產出（fail-closed）");
  return {
    format, count: rows.length, content,
    sha256: createHash("sha256").update(content).digest("hex"),
    bytes: Buffer.byteLength(content),
  };
}

// ---------- 包覆 A4 解鎖閘門：未解鎖全 fail-closed，稽核只記動作/筆數/雜湊 ----------
export class PersonalVaultTags {
  #gate; #now; #audit = []; #seq = 0;
  constructor(gate, { now = () => new Date() } = {}) {
    if (!gate?.list) throw new Error("須提供 A4 PersonalVaultUnlockGate");
    this.#gate = gate; this.#now = now;
  }
  #log(actor, action, detail = {}) {
    this.#audit.push({ seq: ++this.#seq, at: this.#now().toISOString(),
      actorType: actor.type, actorId: actor.id, action, ...detail });
  }
  #entries(actor, action) {
    try { return this.#gate.list(actor, {}); }
    catch (err) { this.#log(actor, action, { result: "denied", reason: "locked" }); throw err; }
  }
  tagIndex(actor) {
    const idx = buildTagIndex(this.#entries(actor, "tags.index"));
    this.#log(actor, "tags.index", { result: "ok", count: idx.length });
    return idx;
  }
  search(actor, criteria = {}) {
    const out = searchEntries(this.#entries(actor, "tags.search"), criteria, this.#now());
    this.#log(actor, "tags.search", { result: "ok", count: out.length });
    return out;
  }
  reminders(actor, opts = {}) {
    const out = reminders(this.#entries(actor, "tags.reminders"), { now: this.#now(), ...opts });
    this.#log(actor, "tags.reminders", { result: "ok", count: out.length });
    return out;
  }
  export(actor, opts = {}) {
    const entries = this.#entries(actor, "tags.export");
    try {
      const out = exportMetadata(entries, { actor, now: this.#now(), ...opts });
      this.#log(actor, "tags.export", { result: "ok", count: out.count, format: out.format, sha256: out.sha256 });
      return out;
    } catch (err) {
      this.#log(actor, "tags.export", { result: "denied", reason: err.message.slice(0, 60) });
      throw err;
    }
  }
  auditLog(actor) {
    if (!actor || !["ai", "human"].includes(actor.type)) throw new Error("actor 須為 {type:'ai'|'human', id}");
    return clone(this.#audit);
  }
}
