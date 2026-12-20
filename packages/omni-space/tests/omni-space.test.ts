import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  validateOmniSpace,
  canonicalJson,
  computeCanonicalHash,
  lockOmniSpace,
  verifyOmniSpace,
  guardWrite,
  assertAgentAction,
  toProjection,
  type OmniSpace,
} from "../src/index.js";

const here = dirname(fileURLToPath(import.meta.url));
const load = (name: string): OmniSpace =>
  JSON.parse(readFileSync(join(here, "../../templates", `${name}.json`), "utf8")) as OmniSpace;
const clone = (s: OmniSpace): OmniSpace => JSON.parse(JSON.stringify(s)) as OmniSpace;

// --- valid: 3 重建模板 ---
for (const name of ["omniesggo", "scenestep", "omnicard-tcg"]) {
  test(`valid template: ${name}`, () => {
    const r = validateOmniSpace(load(name));
    assert.equal(r.ok, true, r.errors.join("; "));
  });
}

test("5T 正典五欄與中文標記（真善美信通）", () => {
  const g = load("omniesggo").governance;
  assert.equal(g.traceable.zh, "真");
  assert.equal(g.transparent.zh, "善");
  assert.equal(g.tangible.zh, "美");
  assert.equal(g.trustworthy.zh, "信");
  assert.equal(g.trustworthy.immutable, true);
  assert.equal(g.trackable.zh, "通");
});

// --- invalid ---
test("invalid: tasteful 放入 governance 被拒（非 5T 本體）", () => {
  const s = clone(load("omniesggo")) as unknown as Record<string, unknown>;
  (s.governance as Record<string, unknown>).tasteful = { zh: "美" };
  assert.equal(validateOmniSpace(s).ok, false);
});

test("invalid: trackable 標「真」被拒（正典為通）", () => {
  const s = clone(load("omniesggo"));
  (s.governance.trackable as { zh: string }).zh = "真";
  assert.equal(validateOmniSpace(s).ok, false);
});

test("invalid: trustworthy.immutable=false 被拒（信=不可篡改）", () => {
  const s = clone(load("omniesggo"));
  (s.governance.trustworthy as { immutable: boolean }).immutable = false;
  assert.equal(validateOmniSpace(s).ok, false);
});

test("invalid: 壞 slug / 壞 lifecycle / 壞 slot kind", () => {
  const a = clone(load("scenestep")); a.slug = "Scene Step!";
  assert.equal(validateOmniSpace(a).ok, false);
  const b = clone(load("scenestep")); (b.lifecycle as { phase: string }).phase = "BLOOM";
  assert.equal(validateOmniSpace(b).ok, false);
  const c = clone(load("scenestep")); (c.slots[0] as { kind: string }).kind = "chat";
  assert.equal(validateOmniSpace(c).ok, false);
});

test("invalid: Bento layout 溢出 12x12（語意驗證）", () => {
  const s = clone(load("scenestep"));
  s.slots[0].layout = { col: 10, row: 1, colSpan: 6, rowSpan: 1 };
  const r = validateOmniSpace(s);
  assert.equal(r.ok, false);
  assert.match(r.errors.join(";"), /overflow/);
});

test("invalid: slot id 重複", () => {
  const s = clone(load("scenestep"));
  s.slots[1].id = s.slots[0].id;
  assert.equal(validateOmniSpace(s).ok, false);
});

test("invalid: execute 未走核准門（approvalGate=none）", () => {
  const s = clone(load("omniesggo"));
  s.agentBindings[0].approvalGate = "none";
  const r = validateOmniSpace(s);
  assert.equal(r.ok, false);
  assert.match(r.errors.join(";"), /核准門/);
});

test("invalid: endpointRef 放入 secret 值被拒（只存參照）", () => {
  const s = clone(load("omniesggo"));
  s.slots[1].connector!.endpointRef = "connector://blue/" + "sk-" + "x".repeat(24); // 假 secret-shape fixture
  assert.equal(validateOmniSpace(s).ok, false);
});

// --- canonical ---
test("canonical: 巢狀鍵序穩定（遞迴排序，修正頂層-only bug）", () => {
  const a = { b: { d: 1, c: { f: 2, e: 3 } }, a: [{ y: 1, x: 2 }] };
  const b = { a: [{ x: 2, y: 1 }], b: { c: { e: 3, f: 2 }, d: 1 } };
  assert.equal(canonicalJson(a), canonicalJson(b));
});

test("canonical: 陣列保序（順序不同雜湊不同）", () => {
  assert.notEqual(canonicalJson([1, 2]), canonicalJson([2, 1]));
});

test("canonical: 拒絕非 JSON 值", () => {
  assert.throws(() => canonicalJson({ a: undefined }));
  assert.throws(() => canonicalJson(Number.NaN));
});

// --- lock / verify / frozen ---
test("lock 後 verify 通過，且深層 frozen", () => {
  const locked = lockOmniSpace(load("omnicard-tcg"), "2026-12-20T13:00:00.000Z");
  assert.equal(locked.governance.trustworthy.isFrozen, true);
  assert.match(locked.governance.trustworthy.canonicalHash!, /^[0-9a-f]{64}$/);
  assert.equal(verifyOmniSpace(locked).ok, true);
  assert.equal(Object.isFrozen(locked), true);
  assert.equal(Object.isFrozen(locked.slots), true);
  assert.equal(Object.isFrozen(locked.slots[0].layout), true);
  assert.throws(() => { (locked as { name: string }).name = "tamper"; });
});

test("hash 排除 lock 三欄：不同 lockedAt 重鎖雜湊相同", () => {
  const s = load("scenestep");
  const h1 = lockOmniSpace(s, "2026-12-20T13:00:00.000Z").governance.trustworthy.canonicalHash;
  const h2 = lockOmniSpace(s, "2026-12-21T13:00:00.000Z").governance.trustworthy.canonicalHash;
  assert.equal(h1, h2);
  assert.equal(h1, computeCanonicalHash(s));
});

test("篡改偵測：頂層欄位與巢狀 slot 內容", () => {
  const locked = lockOmniSpace(load("omniesggo"), "2026-12-20T13:00:00.000Z");
  const a = clone(locked); a.name = "tampered";
  assert.equal(verifyOmniSpace(a).ok, false);
  const b = clone(locked); b.slots[0].layout.colSpan = 5;
  assert.equal(verifyOmniSpace(b).ok, false);
  const c = clone(locked); c.governance.trackable.changeLog.push("sneaky");
  assert.equal(verifyOmniSpace(c).ok, false);
});

test("未 lock 的 verify 失敗並說明原因", () => {
  const r = verifyOmniSpace(load("scenestep"));
  assert.equal(r.ok, false);
  assert.match(r.reason!, /not locked/);
});

test("frozen 阻斷：guardWrite 與 agent propose/execute；read 可", () => {
  const locked = lockOmniSpace(load("omniesggo"), "2026-12-20T13:00:00.000Z");
  assert.throws(() => guardWrite(locked), /frozen/);
  assert.throws(() => assertAgentAction(locked, "junaikey-omni-agent", "propose"), /frozen/);
  assert.throws(() => assertAgentAction(locked, "junaikey-omni-agent", "execute", { approved: true }), /frozen/);
  assert.doesNotThrow(() => assertAgentAction(locked, "junaikey-omni-agent", "read"));
});

test("execute 核准門：未核准阻斷、逐項核准後可（未 frozen）", () => {
  const s = load("omniesggo");
  assert.throws(() => assertAgentAction(s, "junaikey-omni-agent", "execute"), /核准門/);
  assert.doesNotThrow(() => assertAgentAction(s, "junaikey-omni-agent", "execute", { approved: true }));
  assert.throws(() => assertAgentAction(s, "unknown-agent", "read"), /no binding/);
});

// --- projection adapter ---
test("投影預設 supabase（正典 SSOT）", () => {
  const p = toProjection(load("omniesggo"));
  assert.equal(p.adapter, "supabase");
  assert.equal(p.table, "omni_spaces");
  assert.equal(p.row.slug, "omniesggo");
  assert.match(String(p.row.canonical_hash), /^[0-9a-f]{64}$/);
});

test("投影 single-table 為可選 adapter（非預設）", () => {
  const p = toProjection(load("scenestep"), "single-table");
  assert.equal(p.adapter, "single-table");
  assert.equal(p.row.entity_type, "OmniSpace");
  assert.equal(typeof p.row.payload, "string");
});
