// 個人聖櫃 CI-2／候選 B：清冊／健康／文件宣稱漂移防護（2026-12-22）
// 只比 metadata 計數與日期，不讀不回傳 secret 值或清冊明細。
// fail-closed：來源缺失、欄位缺失、格式不明、日期無法解析一律報 drift 不放行。
// 分工：健康檢查報到期，漂移防護報不一致；本模組不自動修正任何資料。

export const DRIFT_COUNT_FIELDS = Object.freeze(["total", "due", "pending", "repair"]);
export const DRIFT_DATE_FIELDS = Object.freeze(["earliestExpiry"]);
const INTERNAL_COUNT_FIELDS = Object.freeze(["byCategoryTotal", "applied"]);
const SEVERITY = { total: "high", earliestExpiry: "high", due: "medium", pending: "medium", repair: "medium" };
const DAY = 86400000;

// Asia/Taipei 無日光節約，固定 UTC+8；回台北日曆日 YYYY-MM-DD
export function taipeiDateString(instant) {
  const t = instant instanceof Date ? instant.getTime() : Date.parse(instant);
  if (!Number.isFinite(t)) return null;
  const d = new Date(t + 8 * 3600000);
  const p = (x) => String(x).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`;
}

// 嚴格 YYYY-MM-DD 且為真實日曆日（含閏年），回 UTC 毫秒或 null
export function parseCalendarDate(s) {
  if (typeof s !== "string") return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const [y, mo, da] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = Date.UTC(y, mo - 1, da);
  const d = new Date(t);
  return d.getUTCFullYear() === y && d.getUTCMonth() === mo - 1 && d.getUTCDate() === da ? t : null;
}

const isCount = (v) => Number.isInteger(v) && v >= 0;

// 驗證單一來源快照；任何不明格式都產出 drift（fail-closed），不丟明細進輸出
function normalizeSource(src, drift) {
  if (!src || typeof src !== "object" || Array.isArray(src) || typeof src.name !== "string" || !src.name) {
    drift.push({ field: "source", kind: "invalid-source", severity: "high", values: {} });
    return null;
  }
  const name = src.name;
  const allowedTop = new Set(["name", "counts", "dates", "laterAdditions", "asOfTaipei"]);
  for (const k of Object.keys(src))
    if (!allowedTop.has(k)) drift.push({ field: k, kind: "unknown-field", severity: "high", values: { [name]: "（拒絕回傳）" } });
  const counts = {};
  for (const [k, v] of Object.entries(src.counts ?? {})) {
    if (!DRIFT_COUNT_FIELDS.includes(k) && !INTERNAL_COUNT_FIELDS.includes(k)) {
      drift.push({ field: k, kind: "unknown-count-field", severity: "high", values: { [name]: "（拒絕回傳）" } });
    } else if (!isCount(v)) {
      drift.push({ field: k, kind: "invalid-count", severity: "high", values: { [name]: typeof v } });
    } else counts[k] = v;
  }
  const dates = {};
  for (const [k, v] of Object.entries(src.dates ?? {})) {
    if (!DRIFT_DATE_FIELDS.includes(k)) {
      drift.push({ field: k, kind: "unknown-date-field", severity: "high", values: { [name]: "（拒絕回傳）" } });
    } else if (parseCalendarDate(v) === null) {
      drift.push({ field: k, kind: "invalid-date", severity: "high", values: { [name]: typeof v === "string" ? v.slice(0, 10) : typeof v } });
    } else dates[k] = v;
  }
  let laterAdditions = 0;
  if (src.laterAdditions !== undefined) {
    if (!isCount(src.laterAdditions))
      drift.push({ field: "laterAdditions", kind: "invalid-count", severity: "high", values: { [name]: typeof src.laterAdditions } });
    else laterAdditions = src.laterAdditions;
  }
  if (src.asOfTaipei !== undefined && parseCalendarDate(src.asOfTaipei) === null)
    drift.push({ field: "asOfTaipei", kind: "invalid-date", severity: "high", values: { [name]: typeof src.asOfTaipei } });
  // 內部一致性：分類加總／applied 須等於原始 total（後續新增對帳前）
  for (const k of INTERNAL_COUNT_FIELDS)
    if (counts[k] !== undefined && counts.total !== undefined && counts[k] !== counts.total)
      drift.push({ field: k, kind: "internal-mismatch", severity: "high", values: { [name]: counts[k], [`${name}.total`]: counts.total } });
  const effective = { ...counts };
  if (counts.total !== undefined) effective.total = counts.total + laterAdditions;
  return { name, counts: effective, rawTotal: counts.total, laterAdditions, dates };
}

// 多來源比對：requiredSources／requiredFields 缺一即 drift；共同欄位值不一致即 drift
export function checkDrift(sources, { requiredSources = [], requiredFields = [...DRIFT_COUNT_FIELDS, ...DRIFT_DATE_FIELDS] } = {}) {
  const drift = [];
  if (!Array.isArray(sources) || sources.length < 2)
    drift.push({ field: "sources", kind: "missing-source", severity: "high", values: { count: Array.isArray(sources) ? sources.length : 0 } });
  const norm = (Array.isArray(sources) ? sources : []).map((s) => normalizeSource(s, drift)).filter(Boolean);
  const names = norm.map((s) => s.name);
  for (const n of new Set(names))
    if (names.filter((x) => x === n).length > 1)
      drift.push({ field: "source", kind: "duplicate-source", severity: "high", values: { [n]: names.filter((x) => x === n).length } });
  for (const req of requiredSources)
    if (!names.includes(req)) drift.push({ field: "source", kind: "missing-source", severity: "high", values: { [req]: "missing" } });
  const checkedFields = [];
  for (const field of requiredFields) {
    const isDate = DRIFT_DATE_FIELDS.includes(field);
    const values = {};
    for (const s of norm) {
      const v = isDate ? s.dates[field] : s.counts[field];
      if (v === undefined) drift.push({ field, kind: "missing-field", severity: "high", values: { [s.name]: "missing" } });
      else values[s.name] = v;
    }
    checkedFields.push(field);
    if (new Set(Object.values(values)).size > 1)
      drift.push({ field, kind: "mismatch", severity: SEVERITY[field] ?? "medium", values });
  }
  return {
    pass: drift.length === 0,
    drift,
    checkedFields,
    sources: names,
    timezone: "Asia/Taipei",
    secretsTouched: false,
    autoFixed: false,
  };
}

// health-state.json → 快照（只取計數/日期欄）
export function snapshotFromHealthState(h, name = "health") {
  if (!h || typeof h !== "object") return { name, counts: {}, dates: {} };
  return {
    name,
    counts: { total: h.total, due: h.due, pending: h.pending, repair: h.repair },
    dates: { earliestExpiry: h.earliestExpiry },
    asOfTaipei: taipeiDateString(h.generatedAt) ?? undefined,
  };
}

// D1 清冊 → 快照：只計數/日期。pending＝待建立且尚未入櫃者（已入櫃的歷史 skipped 不計）；
// due＝asOf 台北日起 30 天內到期；laterAdditions＝清冊後新增筆數（對帳 total 用，計數而已）
export function snapshotFromRegistry(reg, { name = "registry", laterAdditions = 0, asOf, dueWithinDays = 30 } = {}) {
  if (!reg || typeof reg !== "object" || !Array.isArray(reg.entries)) return { name, counts: {}, dates: {} };
  const entries = reg.entries;
  const entryNames = entries.map((e) => e?.name).filter((x) => typeof x === "string");
  // 已入櫃判定：同名，或入櫃名為待建立名加括號後綴（如「X API（…）」）
  const resolved = (name) => typeof name === "string" && entryNames.some(
    (en) => en === name || en.startsWith(`${name}（`) || en.startsWith(`${name} (`));
  const pending = (Array.isArray(reg.skipped) ? reg.skipped : [])
    .filter((s) => String(s?.disposition ?? "").includes("待建立") && !resolved(s?.name)).length;
  const repair = entries.filter((e) => (e?.tags ?? []).includes("待修復")).length;
  const expiries = entries.map((e) => e?.expiresAt ?? e?.validUntil).filter((d) => parseCalendarDate(d) !== null).sort();
  const asOfTaipei = asOf ? taipeiDateString(asOf) : null;
  let due;
  if (asOfTaipei) {
    const base = parseCalendarDate(asOfTaipei);
    due = expiries.filter((d) => (parseCalendarDate(d) - base) / DAY <= dueWithinDays).length;
  }
  const counts = { total: entries.length, pending, repair };
  if (due !== undefined) counts.due = due;
  if (reg.byCategory && typeof reg.byCategory === "object")
    counts.byCategoryTotal = Object.values(reg.byCategory).reduce((a, b) => a + (isCount(b) ? b : NaN), 0);
  if (Array.isArray(reg.applied)) counts.applied = reg.applied.length;
  return {
    name, counts,
    dates: expiries.length ? { earliestExpiry: expiries[0] } : {},
    laterAdditions,
    ...(asOfTaipei ? { asOfTaipei } : {}),
  };
}

export function renderDriftLines(result) {
  if (result.pass) return [`漂移防護 PASS（${result.sources.join("／")}，欄位 ${result.checkedFields.join("、")} 一致）`];
  return result.drift.map((d) =>
    `- [${d.severity}] ${d.field} ${d.kind}：${Object.entries(d.values).map(([k, v]) => `${k}=${v}`).join("、")}`);
}
