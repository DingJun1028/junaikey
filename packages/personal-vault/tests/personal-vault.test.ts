import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PersonalVault, createEntry, validateEntry, normalizeTags, setEntryIcon,
  buildWeeklyReport, toGuardrailSpec, repoArgsHash, canonicalJson,
} from "../src/personal-vault.ts";

const human = { type: "human" as const, id: "DingJun" };
const ai = { type: "ai" as const, id: "muse" };
function unlockedVault(now = () => Date.parse("2026-12-17T10:00:00+08:00")) {
  const v = new PersonalVault({ now });
  v.unlock(human, "secure-vault");
  return v;
}
function intake(v: PersonalVault, category: Parameters<PersonalVault["proposeCreate"]>[1], data: Record<string, unknown>) {
  const p = v.proposeCreate(ai, category, data);
  return v.approveAndApply(human, p.id, p.hash);
}

test("五類範本/預設圖示/90天輪換/標籤別名", () => {
  const api = createEntry("api", { name: "Meta Model", sourceRef: "env:MODEL_API_KEY", envVarName: "MODEL_API_KEY" },
    new Date("2026-12-17T10:00:00+08:00"));
  assert.equal(api.icon, "🔌");
  assert.equal(api.expiresAt, "2027-03-17");
  assert.deepEqual(normalizeTags(["元鑰", "junaikey", "登入"]), ["junaikey", "登入"]);
  for (const [cat, icon] of [["document", "📄"], ["certificate", "🪪"], ["program", "💻"], ["password", "🔑"]] as const) {
    assert.equal(createEntry(cat, { name: "x", sourceRef: "ref" }).icon, icon);
  }
});

test("metadata only: 禁止欄位與疑似密鑰值拒絕", () => {
  assert.ok(validateEntry({ name: "x", category: "api", sourceRef: "r", status: "使用中", secret: "v" }).length > 0);
  assert.throws(() => createEntry("api", { name: "x", sourceRef: "ghp_1234567890" }), /疑似密鑰值/);
  assert.throws(() => createEntry("certificate", { name: "x", sourceRef: "r", certificateType: "護照", 證件號碼: "A123" }), /禁止欄位/);
});

test("圖示可更換, fill 拉伸拒絕", () => {
  const e = createEntry("password", { name: "itch.io", sourceRef: "vault:itchio" });
  assert.equal(setEntryIcon(e, "🗝️").icon, "🗝️");
  assert.throws(() => setEntryIcon(e, { type: "image", src: "a.png", fit: "fill" }), /禁止拉伸/);
  assert.equal(setEntryIcon(e, { type: "image", src: "a.png", fit: "contain" }).icon !== undefined, true);
});

test("未解鎖 fail-closed; AI 不得解鎖; 逾時上鎖", () => {
  let t = Date.parse("2026-12-17T10:00:00+08:00");
  const v = new PersonalVault({ now: () => t });
  assert.throws(() => v.list(ai), /未解鎖/);
  assert.throws(() => v.unlock(ai, "secure-vault"), /AI 不得解鎖/);
  v.unlock(human, "passkey");
  assert.deepEqual(v.list(ai), []);
  t += 16 * 60 * 1000;
  assert.throws(() => v.list(ai), /未解鎖/);
  assert.equal(v.status().state, "locked");
});

test("AI 直接讀, 寫入提案逐項核准, 自核/雜湊不符拒絕", () => {
  const v = unlockedVault();
  const p = v.proposeCreate(ai, "program", { name: "JunAiKey", sourceRef: "repo:DingJun1028/junaikey", tags: ["元鑰"] });
  assert.equal(v.list(ai).length, 0); // 提案不落盤
  assert.throws(() => v.approveAndApply(ai, p.id, p.hash), /自核/);
  assert.throws(() => v.approveAndApply(human, p.id, "bad"), /雜湊不符/);
  const e = v.approveAndApply(human, p.id, p.hash);
  assert.deepEqual(e.tags, ["junaikey"]);
  assert.equal(v.list(ai, { tag: "元鑰" }).length, 1);
  assert.throws(() => v.approveAndApply(human, p.id, p.hash), /已使用/);
  const audit = v.audit(human);
  assert.ok(audit.every((a) => !JSON.stringify(a).includes("repo:DingJun1028")));
});

test("封存取代刪除; 搜尋/提醒/匯出", () => {
  const v = unlockedVault();
  const a = intake(v, "api", { name: "舊 API", sourceRef: "env:OLD", expiresAt: "2026-12-20" });
  intake(v, "password", { name: "itch.io", sourceRef: "vault:itchio", tags: ["待修復"], twoFactorStatus: "未啟用" });
  assert.equal(v.search(ai, { tags: ["即將到期"] }).length, 1);
  assert.equal(v.reminders(ai)[0].level, "緊急");
  assert.throws(() => v.exportMetadata(ai, { confirm: true }), /AI 不得代匯/);
  const exp = v.exportMetadata(human, { confirm: true, format: "csv" });
  assert.match(exp.content, /itch\.io/);
  assert.equal(exp.sha256.length, 64);
  const p = v.proposeArchive(ai, a.id!);
  v.approveAndApply(human, p.id, p.hash);
  assert.equal(v.search(ai).length, 1);
  assert.equal(v.healthCheck(ai).findings.some((f) => f.kind === "2FA未啟用"), true);
});

test("取用授權: evidence+人類核准+高風險 GO+單次只回參照", () => {
  const t = Date.parse("2026-12-17T10:00:00+08:00");
  const v = unlockedVault(() => t);
  const e = intake(v, "password", { name: "GitHub", sourceRef: "vault:github" });
  assert.throws(() => v.requestUse(ai, e.id!, "login"), /evidence/);
  const g = v.requestUse(ai, e.id!, "login", { evidence: { verdict: "allow", issuedAt: t } });
  assert.equal(g.risk, "high");
  assert.throws(() => v.redeemUse(ai, g.id), /未核准/);
  assert.throws(() => v.approveUse(human, g.id, { go: "go" }), /exact「GO」/);
  v.approveUse(human, g.id, { go: "GO" });
  assert.deepEqual(v.redeemUse(ai, g.id), { entryId: e.id, action: "login", sourceRef: "vault:github" });
  assert.throws(() => v.redeemUse(ai, g.id), /已用/);
});

test("每週彙總與 repo 介面對齊形狀", () => {
  const entries = [createEntry("api", { name: "a", sourceRef: "env:A", expiresAt: "2026-12-25" })];
  const r = buildWeeklyReport(entries, [{ name: "ScaleDown", reason: "待建立" }],
    new Date("2026-12-17T10:00:00+08:00"));
  assert.deepEqual([r.total, r.dueSoon, r.pendingCreate], [1, 1, 1]);
  const spec = toGuardrailSpec(entries[0], "rotate");
  assert.equal(spec.category, "credential");
  assert.equal(spec.requiresGo, true);
  assert.equal(canonicalJson({ b: 1, a: 2 }), canonicalJson({ a: 2, b: 1 }));
  assert.equal(repoArgsHash("vault.login", { a: 1 }).length, 64);
});
