// 階段 F 測試：待觸發就緒系統，不預登記、不臆測、不觸碰密鑰值
import assert from "node:assert/strict";
import { F_ITEMS, confirmKeyCreated, designateEntry, resolveItchIo,
  evaluateStageF, previewWeeklyHealth } from "./personal-vault-stage-f.mjs";
import { runD1Intake, D1_SKIPPED } from "./personal-vault-d1-intake.mjs";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const human = { type: "human", id: "DingJun" };
const ai = { type: "ai", id: "muse" };
const now = new Date("2026-12-17T03:30:00Z");

// 登記表齊全
ok(F_ITEMS.length === 6, "F 六項");
ok(F_ITEMS.every((i) => i.trigger && i.owner), "每項有觸發與負責人");

// 現況判定：D1 12 筆，文件/證件/兩 key blocked，itch blocked，健康 scheduled
const { entries } = runD1Intake({ now: () => now });
const ev = evaluateStageF({ entries, now });
const byId = Object.fromEntries(ev.items.map((i) => [i.id, i.state]));
ok(byId["document-designation"] === "blocked", "文件待指定");
ok(byId["certificate-designation"] === "blocked", "證件待指定");
ok(byId["scaledown-key"] === "blocked" && byId["gemini-key"] === "blocked", "兩 key 待建立");
ok(byId["itchio-repair"] === "blocked", "itch 待修復");
ok(byId["weekly-health-first"] === "scheduled", "健康首次排程中");
ok(ev.secretsTouched === false, "未觸碰密鑰");

// key 確認：AI 代確認拒絕、env 名不符拒絕、密鑰欄位拒絕
assert.throws(() => confirmKeyCreated("gemini-key", { envVarName: "GEMINI_API_KEY", createdAt: "2026-12-17" }, ai)); n++;
assert.throws(() => confirmKeyCreated("gemini-key", { envVarName: "OTHER", createdAt: "2026-12-17" }, human)); n++;
assert.throws(() => confirmKeyCreated("gemini-key", { envVarName: "GEMINI_API_KEY", createdAt: "2026-12-17", apiKey: "x" }, human)); n++;
const gem = confirmKeyCreated("gemini-key", { envVarName: "GEMINI_API_KEY", createdAt: "2026-12-17" }, human);
ok(gem.applied === false && gem.draft.category === "api", "草稿不落盤");
ok(gem.draft.expiresAt === "2027-03-17", "90 天輪換日");
ok(!JSON.stringify(gem).includes("sk-"), "草稿無密鑰值");
const sd = confirmKeyCreated("scaledown-key", { envVarName: "SCALEDOWN_API_KEY", createdAt: "2026-12-20" }, human);
ok(sd.draft.name === "ScaleDown API", "ScaleDown 草稿");

// 文件/證件指定：缺必填拒絕、證件號碼拒絕、齊全產草稿
assert.throws(() => designateEntry("document-designation", { name: "x" }, human)); n++;
assert.throws(() => designateEntry("certificate-designation",
  { name: "護照", sourceRef: "正本", certificateType: "護照", validUntil: "2030-01-01",
    originalLocationRef: "家中", idNumber: "A123" }, human)); n++;
const doc = designateEntry("document-designation",
  { name: "範例報告書", sourceRef: "Drive", documentType: "報告書", project: "ESG GO", storageRef: "Drive/範例" }, human);
ok(doc.draft.category === "document" && doc.applied === false, "文件草稿");
assert.throws(() => designateEntry("document-designation",
  { name: "x", sourceRef: "y", documentType: "報告書", project: "ESG GO", storageRef: "z" }, ai)); n++;

// itch 處置
assert.throws(() => resolveItchIo("whatever", human)); n++;
const itch = resolveItchIo("github-only", human);
ok(itch.updateDraft.removeTags.includes("待修復") && itch.updateDraft.loginMethod === "GitHub", "itch 提案草稿");
assert.throws(() => resolveItchIo("github-only", ai)); n++;

// 確認後 ready、入櫃後 done
const ev2 = evaluateStageF({ entries, confirmations: { "gemini-key": true }, now });
ok(ev2.items.find((i) => i.id === "gemini-key").state === "ready", "確認後 ready");
const ev3 = evaluateStageF({ entries: [...entries, gem.draft, doc.draft], now: new Date("2026-12-21T01:00:00Z") });
ok(ev3.items.find((i) => i.id === "gemini-key").state === "done", "入櫃後 done");
ok(ev3.items.find((i) => i.id === "document-designation").state === "done", "文件入櫃 done");
ok(ev3.items.find((i) => i.id === "weekly-health-first").state === "due", "12-21 健康到期");

// 健康預覽最小揭露
const rep = previewWeeklyHealth({ entries, skipped: D1_SKIPPED }, now);
ok(rep.total === 12 && rep.pending.length === 2 && rep.repair.length === 1, "預覽三類彙總");
ok(!JSON.stringify(rep).includes("sourceRef"), "預覽無存放參照");

console.log(`test-personal-vault-stage-f PASS (${n} assertions)`);
