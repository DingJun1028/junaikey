// 個人聖櫃 A1–A2 定版（2026-12-17，DingJun 照提案核准）
// 安全邊界：metadata only。本模組不接受、不保存任何密鑰值／證件號碼／密碼值；
// 密鑰值只進 Secure Vault／環境變數，聖櫃只存參照名稱與狀態。

export const STATUSES = ["使用中", "待輪換", "已封存", "已撤銷"];

export const COMMON_FIELDS = [
  { id: "name", label: "名稱", required: true },
  { id: "category", label: "分類", required: true },
  { id: "icon", label: "圖示", required: false },
  { id: "tags", label: "萬能標籤", required: false },
  { id: "sourceRef", label: "來源／存放參照", required: true },
  { id: "status", label: "狀態", required: true },
  { id: "expiresAt", label: "到期／輪換日", required: false },
  { id: "lastCheckedAt", label: "上次確認日", required: false },
  { id: "note", label: "備註", required: false },
  { id: "createdAt", label: "建立時間", required: false, auto: true },
  { id: "updatedAt", label: "更新時間", required: false, auto: true },
];

export const CATEGORIES = {
  document: {
    label: "文件", defaultIcon: "📄", alternateIcons: ["📑", "🗂️"],
    fields: [
      { id: "documentType", label: "類型", options: ["合約", "報告書", "簡報", "證明", "其他"] },
      { id: "version", label: "版本" },
      { id: "project", label: "所屬專案", options: ["JunAiKey", "ESG GO", "OmniCard", "SceneStep", "個人"] },
      { id: "storageRef", label: "存放位置參照" },
      { id: "shareStatus", label: "分享狀態" },
    ],
  },
  certificate: {
    label: "證件", defaultIcon: "🪪", alternateIcons: ["🎫", "🛂"],
    fields: [
      { id: "certificateType", label: "證件種類", options: ["身分證", "護照", "駕照", "健保卡", "其他"] },
      { id: "issuer", label: "發證單位" },
      { id: "validUntil", label: "有效期限" },
      { id: "renewReminderDays", label: "換發提醒提前天數", default: 90 },
      { id: "originalLocationRef", label: "正本存放處參照" },
    ],
  },
  program: {
    label: "程式", defaultIcon: "💻", alternateIcons: ["🧩", "⚙️"],
    fields: [
      { id: "repoRef", label: "repo 參照" },
      { id: "mainBranch", label: "主要分支" },
      { id: "deployRef", label: "部署位置" },
      { id: "visibility", label: "授權方式", options: ["公開", "私有"] },
      { id: "ciStatusRef", label: "CI 狀態參照" },
      { id: "owner", label: "負責人" },
    ],
  },
  api: {
    label: "API", defaultIcon: "🔌", alternateIcons: ["🛰️", "🔗"],
    fields: [
      { id: "service", label: "服務名" },
      { id: "purpose", label: "用途" },
      { id: "environment", label: "環境", options: ["正式", "測試"] },
      { id: "envVarName", label: "存放參照（環境變數名）" },
      { id: "quotaNote", label: "額度／計費方式" },
      { id: "rotationDays", label: "輪換週期（天）", default: 90 },
      { id: "accessLevel", label: "取用授權等級", options: ["一般", "高風險"] },
    ],
  },
  password: {
    label: "密碼", defaultIcon: "🔑", alternateIcons: ["🗝️", "🔐"],
    fields: [
      { id: "service", label: "服務名" },
      { id: "loginMethod", label: "登入方式", options: ["密碼", "Google", "GitHub", "Passkey", "OTP"] },
      { id: "vaultRef", label: "Secure Vault 條目參照名" },
      { id: "twoFactorStatus", label: "2FA 狀態", options: ["已啟用", "未啟用"] },
      { id: "lastChangedAt", label: "上次更換日" },
      { id: "rotationDays", label: "輪換週期（天）", default: 90 },
    ],
  },
};

export const TAG_SYSTEM = {
  project: ["junaikey", "esg-go", "omnicard", "scenestep", "個人", "家庭"],
  status: ["待輪換", "即將到期", "已封存", "高風險"],
  purpose: ["登入", "部署", "付款", "對外分享", "僅本人"],
  aliases: { "元鑰": "junaikey", "junaiKey": "junaikey", "JunAiKey": "junaikey" },
};

// 禁止欄位（名稱比對，遞迴掃描）：任何疑似承載密鑰值／號碼的欄位一律拒絕。
const FORBIDDEN_KEY = /(password|passwd|secret|token|api[-_]?key|credential|private[-_]?key|id[-_]?number|card[-_]?number|密碼值|密鑰值|證件號碼|身分證字號|卡號)/i;
// 禁止值樣式：常見密鑰前綴與 JWT，避免誤貼明文入櫃。
const FORBIDDEN_VALUE = /(sb_secret_|sbp_|ghp_|github_pat_|sk-[A-Za-z0-9]|-----BEGIN [A-Z ]*PRIVATE KEY-----|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.)/;

export function normalizeTags(tags = []) {
  const out = [];
  for (const raw of tags) {
    const t = TAG_SYSTEM.aliases[String(raw).trim()] ?? String(raw).trim();
    if (t && !out.includes(t)) out.push(t);
  }
  return out;
}

function scanForbidden(value, path, errors) {
  if (Array.isArray(value)) return value.forEach((v, i) => scanForbidden(v, `${path}[${i}]`, errors));
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      if (FORBIDDEN_KEY.test(k)) errors.push(`禁止欄位：${path}.${k}（metadata only，不存密鑰值）`);
      scanForbidden(v, `${path}.${k}`, errors);
    }
  } else if (typeof value === "string" && FORBIDDEN_VALUE.test(value)) {
    errors.push(`疑似密鑰值：${path}（只存參照，不存值）`);
  }
}

export function validateIcon(icon) {
  if (typeof icon === "string") return icon.trim() ? [] : ["圖示不可為空"];
  if (icon && typeof icon === "object" && icon.type === "image") {
    const errors = [];
    if (!icon.src) errors.push("圖檔圖示需 src 參照");
    if (!["contain", "cover"].includes(icon.fit)) errors.push("圖檔只等比例縮放／裁切（fit=contain|cover），禁止拉伸變形");
    return errors;
  }
  return ["圖示須為 emoji 字串或 {type:'image',src,fit}"];
}

export function validateEntry(entry) {
  const errors = [];
  if (!entry || typeof entry !== "object") return ["條目須為物件"];
  const cat = CATEGORIES[entry.category];
  if (!cat) errors.push(`分類不合法：${entry.category}（文件/證件/程式/API/密碼）`);
  for (const f of COMMON_FIELDS.filter((f) => f.required)) {
    if (!entry[f.id]) errors.push(`必填缺漏：${f.label}`);
  }
  if (entry.status && !STATUSES.includes(entry.status)) errors.push(`狀態不合法：${entry.status}`);
  if (entry.icon !== undefined) errors.push(...validateIcon(entry.icon));
  if (cat) {
    const allowed = new Set([...COMMON_FIELDS.map((f) => f.id), ...cat.fields.map((f) => f.id)]);
    for (const k of Object.keys(entry)) if (!allowed.has(k)) errors.push(`未知欄位：${k}（${cat.label}範本外）`);
    for (const f of cat.fields) {
      if (f.options && entry[f.id] !== undefined && !f.options.includes(entry[f.id]))
        errors.push(`${f.label}不合法：${entry[f.id]}`);
    }
  }
  scanForbidden(entry, "entry", errors);
  return errors;
}

export function createEntry(category, data = {}, now = new Date()) {
  const cat = CATEGORIES[category];
  if (!cat) throw new Error(`分類不合法：${category}`);
  const preErrors = []; scanForbidden(data, "data", preErrors);
  if (preErrors.length) throw new Error(preErrors.join("；"));
  const entry = {
    name: data.name ?? "", category, icon: data.icon ?? cat.defaultIcon,
    tags: normalizeTags(data.tags), sourceRef: data.sourceRef ?? "",
    status: data.status ?? "使用中",
    createdAt: now.toISOString(), updatedAt: now.toISOString(),
  };
  for (const f of cat.fields) {
    if (data[f.id] !== undefined) entry[f.id] = data[f.id];
    else if (f.default !== undefined) entry[f.id] = f.default;
  }
  for (const id of ["expiresAt", "lastCheckedAt", "note"]) if (data[id] !== undefined) entry[id] = data[id];
  // API／密碼預設 90 天輪換（提案定版）；有上次更換日以該日為基準，否則建立日
  if ((category === "api" || category === "password") && !entry.expiresAt) {
    const days = entry.rotationDays ?? 90;
    const base = entry.lastChangedAt ? new Date(`${entry.lastChangedAt}T00:00:00+08:00`) : now;
    entry.expiresAt = new Date(base.getTime() + days * 86400000)
      .toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" });
  }
  const errors = validateEntry(entry);
  if (errors.length) throw new Error(errors.join("；"));
  return entry;
}

// A2：每類與每筆圖示可更換；更換後序列化回讀一致才算完成。
export function setEntryIcon(entry, icon) {
  const errors = validateIcon(icon);
  if (errors.length) throw new Error(errors.join("；"));
  const next = { ...entry, icon, updatedAt: new Date().toISOString() };
  const readback = JSON.parse(JSON.stringify(next));
  if (JSON.stringify(readback.icon) !== JSON.stringify(icon)) throw new Error("圖示回讀不一致");
  return readback;
}

export function setCategoryIcon(category, icon, overrides = {}) {
  if (!CATEGORIES[category]) throw new Error(`分類不合法：${category}`);
  const errors = validateIcon(icon);
  if (errors.length) throw new Error(errors.join("；"));
  const next = { ...overrides, [category]: icon };
  const readback = JSON.parse(JSON.stringify(next));
  if (JSON.stringify(readback[category]) !== JSON.stringify(icon)) throw new Error("分類圖示回讀不一致");
  return readback;
}

export function categoryIcon(category, overrides = {}) {
  return overrides[category] ?? CATEGORIES[category]?.defaultIcon;
}
