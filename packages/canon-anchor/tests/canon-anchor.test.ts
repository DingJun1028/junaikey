import { test } from "node:test";
import assert from "node:assert/strict";
import {
  anchorEntry, rulesForFile, reviewKnowledge, reaffirm, supersede,
  pathMatches, junAiKeyCanonSeed,
} from "../src/canon-anchor.ts";

const files = {
  "src/tcg/types/card.ts": "export type OmniKeyCard = {};",
  "src/engine/fsm.ts": "export const fsm = () => {};",
  "packages/evidence-gate/src/gate.ts": "export const verify = () => {};",
  "package.json": "{}",
};

test("glob: ** 跨目錄、* 不跨 /、exact", () => {
  assert.ok(pathMatches("src/**/*.ts", "src/tcg/types/card.ts"));
  assert.ok(pathMatches("src/*.ts", "src/a.ts"));
  assert.ok(!pathMatches("src/*.ts", "src/tcg/card.ts"));
  assert.ok(pathMatches("package.json", "package.json"));
  assert.ok(!pathMatches("package.json", "packages/x/package.json"));
});

test("錨定後讀寫檔案送達適用規則，不適用者不送", () => {
  const e = anchorEntry({
    id: "r1", kind: "rule", title: "卡型正典", body: "JunAiKey",
    anchors: [{ path: "src/tcg/**/*.ts", symbol: "OmniKeyCard" }],
  }, files);
  const read = rulesForFile([e], "src/tcg/types/card.ts", "read");
  assert.equal(read.rules.length, 1);
  assert.equal(read.rules[0].symbol, "OmniKeyCard");
  assert.equal(rulesForFile([e], "src/engine/fsm.ts", "edit").rules.length, 0);
});

test("錨到不存在檔案 fail-closed", () => {
  assert.throws(() => anchorEntry({
    id: "x", kind: "note", title: "t", body: "b",
    anchors: [{ path: "nope/**/*.ts" }],
  }, files));
});

test("底層改變 → needs-review；未變維持 active；輸入不被改", () => {
  const a = anchorEntry({ id: "a", kind: "rule", title: "t", body: "b", anchors: [{ path: "src/tcg/**/*.ts" }] }, files);
  const b = anchorEntry({ id: "b", kind: "rule", title: "t", body: "b", anchors: [{ path: "src/engine/*.ts" }] }, files);
  const changed = { ...files, "src/tcg/types/card.ts": "export type Planeswalker = {};" };
  const { entries, needsReview } = reviewKnowledge([a, b], changed);
  assert.deepEqual(needsReview, ["a"]);
  assert.equal(entries[0].status, "needs-review");
  assert.equal(entries[1].status, "active");
  assert.equal(a.status, "active"); // 原輸入未改
  // needs-review 仍送達並標示，提醒先審查
  assert.equal(rulesForFile(entries, "src/tcg/types/card.ts", "edit").rules[0].status, "needs-review");
});

test("被錨檔案消失 → needs-review", () => {
  const a = anchorEntry({ id: "a", kind: "note", title: "t", body: "b", anchors: [{ path: "src/engine/*.ts" }] }, files);
  const { needsReview } = reviewKnowledge([a], { "package.json": "{}" });
  assert.deepEqual(needsReview, ["a"]);
});

test("reaffirm 重新錨定 revision+1 回 active", () => {
  const a = anchorEntry({ id: "a", kind: "rule", title: "t", body: "b", anchors: [{ path: "src/engine/*.ts" }] }, files);
  const changed = { ...files, "src/engine/fsm.ts": "export const fsm = () => 1;" };
  const [stale] = reviewKnowledge([a], changed).entries;
  const ok = reaffirm(stale, changed);
  assert.equal(ok.status, "active");
  assert.equal(ok.revision, 2);
  assert.deepEqual(reviewKnowledge([ok], changed).needsReview, []);
});

test("supersede：現行裁決優先，舊版保留譜系不送達", () => {
  const old = anchorEntry({ id: "old", kind: "rule", title: "舊名", body: "Planeswalker", anchors: [{ path: "src/**/*.ts" }] }, files);
  const [gone, next] = supersede(old, {
    id: "new", kind: "rule", title: "新名", body: "JunAiKey",
    anchors: [{ path: "src/**/*.ts" }],
  }, files);
  assert.equal(gone.status, "superseded");
  assert.equal(next.supersedes, "old");
  const payload = rulesForFile([gone, next], "src/engine/fsm.ts", "read");
  assert.deepEqual(payload.rules.map((r) => r.id), ["new"]);
  assert.throws(() => reaffirm(gone, files));
});

test("JunAiKey 正典種子只錨定存在的檔案", () => {
  const seed = junAiKeyCanonSeed(files);
  const ids = seed.map((e) => e.id);
  assert.ok(ids.includes("canon-naming"));
  assert.ok(ids.includes("canon-approval"));
  assert.ok(seed.every((e) => e.status === "active" && e.codeHash.length === 64));
  const payload = rulesForFile(seed, "packages/evidence-gate/src/gate.ts", "edit");
  assert.ok(payload.rules.some((r) => r.id === "canon-approval"));
});
