// CI-2／候選 B 漂移防護測試（合成夾具 fixture，明標；不含清冊明細與 secret 值）
import assert from "node:assert/strict";
import { checkDrift, snapshotFromHealthState, snapshotFromRegistry,
  taipeiDateString, parseCalendarDate, renderDriftLines } from "./personal-vault-drift-guard.mjs";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const snap = (name, total, due, pending, repair, earliestExpiry, extra = {}) =>
  ({ name, counts: { total, due, pending, repair }, dates: { earliestExpiry }, ...extra });
const REQ = { requiredSources: ["health", "registry", "declared"] };

// 正常一致 pass（三方計數/日期相同）
const good = checkDrift([
  snap("health", 24, 0, 0, 0, "2027-03-15"),
  snap("registry", 23, 0, 0, 0, "2027-03-15", { laterAdditions: 1 }),
  snap("declared", 24, 0, 0, 0, "2027-03-15"),
], REQ);
ok(good.pass && good.drift.length === 0, "一致 pass（含後續新增對帳 23+1=24）");
ok(good.secretsTouched === false && good.autoFixed === false, "不碰密鑰、不自動修正");
ok(renderDriftLines(good)[0].includes("PASS"), "渲染 PASS 行");

// 重演 d2d3 漂移：文件/測試宣稱停留舊清冊 12/2/1，現行 24/0/0，須被抓
const d2d3 = checkDrift([
  snap("health", 24, 0, 0, 0, "2027-03-15"),
  snap("registry", 23, 0, 0, 0, "2027-03-15", { laterAdditions: 1 }),
  snap("declared", 12, 0, 2, 1, "2027-03-15"),
], REQ);
ok(!d2d3.pass, "d2d3 舊宣稱被抓");
ok(["total", "pending", "repair"].every((f) => d2d3.drift.some((d) => d.field === f && d.kind === "mismatch")), "total/pending/repair 三欄漂移");
ok(d2d3.drift.find((d) => d.field === "total").severity === "high", "total 漂移 high");
ok(renderDriftLines(d2d3).length === d2d3.drift.length, "漂移逐項渲染");

// 計數差／到期日差
const dateDrift = checkDrift([snap("health", 24, 0, 0, 0, "2027-03-15"), snap("declared", 24, 1, 0, 0, "2027-03-18")]);
ok(!dateDrift.pass && dateDrift.drift.some((d) => d.field === "earliestExpiry" && d.severity === "high"), "到期日差被抓 high");
ok(dateDrift.drift.some((d) => d.field === "due"), "due 計數差被抓");

// 後續新增對帳不符（23+2≠24）不得放行
const badRecon = checkDrift([snap("health", 24, 0, 0, 0, "2027-03-15"),
  snap("registry", 23, 0, 0, 0, "2027-03-15", { laterAdditions: 2 })]);
ok(!badRecon.pass && badRecon.drift.some((d) => d.field === "total"), "對帳不符被抓");

// fail-closed：來源缺失／欄位缺失／來源不足／重複來源
ok(!checkDrift([snap("health", 24, 0, 0, 0, "2027-03-15")], REQ).pass, "來源不足 fail-closed");
const missingSrc = checkDrift([snap("health", 24, 0, 0, 0, "2027-03-15"), snap("declared", 24, 0, 0, 0, "2027-03-15")], REQ);
ok(missingSrc.drift.some((d) => d.kind === "missing-source"), "缺 registry 來源被抓");
const missingField = checkDrift([snap("health", 24, 0, 0, 0, "2027-03-15"),
  { name: "declared", counts: { total: 24, due: 0, pending: 0 }, dates: { earliestExpiry: "2027-03-15" } }]);
ok(!missingField.pass && missingField.drift.some((d) => d.field === "repair" && d.kind === "missing-field"), "缺欄位 fail-closed");
ok(!checkDrift([snap("health", 24, 0, 0, 0, "2027-03-15"), snap("health", 24, 0, 0, 0, "2027-03-15")]).pass, "重複來源被抓");
ok(!checkDrift(null).pass && !checkDrift("x").pass, "非陣列 fail-closed");

// 格式錯誤：非整數/負數/字串計數、非法日期、不明欄位（明細欄位拒絕且不回傳值）
for (const bad of [-1, 1.5, "24", null, NaN]) {
  const r = checkDrift([snap("health", 24, 0, 0, 0, "2027-03-15"), snap("declared", bad, 0, 0, 0, "2027-03-15")]);
  ok(!r.pass && r.drift.some((d) => d.kind === "invalid-count"), `非法計數 ${String(bad)} 被抓`);
}
for (const badDate of ["2027-02-30", "2027-13-01", "2027/03/15", "2027-3-15", 20270315]) {
  const r = checkDrift([snap("health", 24, 0, 0, 0, "2027-03-15"), snap("declared", 24, 0, 0, 0, badDate)]);
  ok(!r.pass && r.drift.some((d) => d.kind === "invalid-date"), `非法日期 ${String(badDate)} 被抓`);
}
const detailLeak = checkDrift([snap("health", 24, 0, 0, 0, "2027-03-15"),
  { ...snap("declared", 24, 0, 0, 0, "2027-03-15"), entries: ["fixture-detail-should-not-echo"] }]);
ok(!detailLeak.pass && !JSON.stringify(detailLeak).includes("fixture-detail-should-not-echo"), "明細欄位拒絕且不回傳");
ok(parseCalendarDate("2028-02-29") !== null && parseCalendarDate("2027-02-29") === null, "閏年日曆日驗證");

// Asia/Taipei 日期邊界：UTC 前一日晚間＝台北當日
ok(taipeiDateString("2026-12-20T23:59:38Z") === "2026-12-21", "台北日曆日換算");
ok(taipeiDateString("2026-12-21T15:59:59Z") === "2026-12-21", "台北 23:59 仍當日");
ok(taipeiDateString("2026-12-21T16:00:00Z") === "2026-12-22", "台北午夜跨日");
ok(taipeiDateString("not-a-date") === null, "無法解析回 null");

// 擷取器夾具：health 快照只取計數/日期
const hs = snapshotFromHealthState({ total: 24, due: 0, pending: 0, repair: 0,
  earliestExpiry: "2027-03-15", generatedAt: "2026-12-20T23:59:38Z", hash: "fixture" });
ok(hs.counts.total === 24 && hs.asOfTaipei === "2026-12-21" && !("hash" in hs), "health 快照擷取");
ok(!checkDrift([hs, snap("declared", 24, 0, 0, 0, "2027-03-15")]).pass === false, "health 快照可比對 pass");

// 擷取器夾具：registry 計數（已入櫃的歷史待建立不計 pending；due 台北 30 天邊界）
const regFixture = {
  entries: [
    { name: "A", expiresAt: "2027-01-20", tags: [] },
    { name: "B", expiresAt: "2027-01-21", tags: ["待修復"] },
    { name: "C", expiresAt: "2027-03-15", tags: [] },
  ],
  skipped: [
    { name: "C", disposition: "待建立：歷史紀錄，已入櫃" },
    { name: "D", disposition: "待建立：尚未入櫃" },
    { name: "E", disposition: "不預登記" },
  ],
  byCategory: { api: 2, document: 1 },
  applied: [1, 2, 3],
};
const rs = snapshotFromRegistry(regFixture, { laterAdditions: 1, asOf: "2026-12-21T16:30:00Z" }); // 台北 12-22
ok(rs.asOfTaipei === "2026-12-22", "registry asOf 台北日");
ok(rs.counts.total === 3 && rs.counts.pending === 1 && rs.counts.repair === 1, "registry 計數擷取");
const suffixResolved = snapshotFromRegistry({
  entries: [{ name: "F API（fixture 後綴）", expiresAt: "2027-03-15", tags: [] }],
  skipped: [{ name: "F API", disposition: "待建立：歷史紀錄" }],
}, { asOf: "2026-12-21T00:00:00Z" });
ok(suffixResolved.counts.pending === 0, "入櫃名括號後綴視為已解決待建立");
ok(rs.counts.due === 2, "due 台北 30 天邊界（12-22 起 01-20=29 天、01-21=30 天皆計入）");
ok(rs.dates.earliestExpiry === "2027-01-20", "registry 最早到期");
const regPass = checkDrift([rs, snap("health", 4, rs.counts.due, 1, 1, "2027-01-20")]);
ok(regPass.pass, "registry 快照對帳 pass（3+1=4）");
// 內部不一致：byCategory 加總≠total 被抓
const badInternal = snapshotFromRegistry({ ...regFixture, byCategory: { api: 9 } }, { asOf: "2026-12-21T00:00:00Z" });
const internalDrift = checkDrift([badInternal, snap("health", 3, badInternal.counts.due, 1, 1, "2027-01-20")]);
ok(!internalDrift.pass && internalDrift.drift.some((d) => d.kind === "internal-mismatch"), "分類加總內部漂移被抓");
// 來源格式不明 fail-closed
ok(!checkDrift([snapshotFromRegistry(null), snap("health", 0, 0, 0, 0, "2027-03-15")]).pass, "registry 缺失 fail-closed");
ok(!checkDrift([snapshotFromHealthState(null), snap("declared", 0, 0, 0, 0, "2027-03-15")]).pass, "health 缺失 fail-closed");

console.log(`PASS test-personal-vault-drift-guard (${n} assertions, fixture)`);
