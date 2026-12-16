import { test } from "node:test";
import assert from "node:assert/strict";
import {
  LANE_PROFILES,
  planVerification,
  assessClaim,
  canClaimAbsence,
} from "../src/code-proof.ts";

test("cert: sequential C linux-x86_64 days-weeks", () => {
  const p = planVerification({
    language: "C", platform: "linux-x86_64", sequential: true,
    scope: "parse_path()", property: "no undefined behavior", budget: "days-weeks",
  });
  assert.equal(p.lane, "cert");
  assert.ok(p.unchecked.includes("signed overflow"));
});

test("cert 不適用: C 但 concurrent/預算不足 → breeze", () => {
  const p = planVerification({
    language: "C", platform: "linux-x86_64", sequential: false,
    scope: "worker()", property: "memory safety", budget: "minutes",
  });
  assert.equal(p.lane, "breeze");
});

test("flight: 多函數協定 + days-weeks", () => {
  const p = planVerification({
    language: "TypeScript", scope: "auth protocol", property: "no token leak",
    budget: "days-weeks", multiFunction: true,
  });
  assert.equal(p.lane, "flight");
});

test("breeze: 小範圍分鐘級", () => {
  const p = planVerification({
    language: "Python", scope: "clamp()", property: "output in range", budget: "minutes",
  });
  assert.equal(p.lane, "breeze");
  assert.equal(p.fallback, null);
});

test("不可證明性質降級測試", () => {
  for (const property of ["termination", "stack overflow", "concurrency safety"]) {
    const p = planVerification({ language: "C", scope: "f()", property, budget: "days-weeks" });
    assert.equal(p.lane, null, property);
    assert.equal(p.fallback, "tests", property);
  }
});

test("scope/property 必填", () => {
  assert.throws(() => planVerification({ language: "C", scope: " ", property: "x", budget: "minutes" }));
  assert.throws(() => planVerification({ language: "C", scope: "f()", property: "", budget: "minutes" }));
});

test("宣稱缺 scope/unchecked 拒絕", () => {
  assert.throws(() => assessClaim({ lane: "cert", scope: "", unchecked: ["x"], outcome: "proof" }));
  assert.throws(() => assessClaim({ lane: "cert", scope: "f()", unchecked: [], outcome: "proof" }));
});

test("cert proof 宣稱含強度與未檢", () => {
  const s = assessClaim({ lane: "cert", scope: "parse_path()", unchecked: ["signed overflow"], outcome: "proof" });
  assert.match(s, /\[cert\]/);
  assert.match(s, /未檢：signed overflow/);
});

test("breeze counterexample 未 replay 不得稱真 bug", () => {
  const s = assessClaim({ lane: "breeze", scope: "clamp()", unchecked: ["ledger approximations"], outcome: "counterexample" });
  assert.match(s, /不得宣稱真 bug/);
  const s2 = assessClaim({ lane: "breeze", scope: "clamp()", unchecked: ["x"], outcome: "counterexample", replayed: true });
  assert.match(s2, /確認為真 bug/);
});

test("inconclusive 降級測試", () => {
  const s = assessClaim({ lane: "flight", scope: "auth", unchecked: ["x"], outcome: "inconclusive" });
  assert.match(s, /降級測試/);
});

test("只有 cert 可宣稱無 bug", () => {
  assert.equal(canClaimAbsence("cert"), true);
  assert.equal(canClaimAbsence("flight"), false);
  assert.equal(canClaimAbsence("breeze"), false);
});

test("三 lane profile 邊界齊全", () => {
  for (const lane of ["cert", "flight", "breeze"] as const) {
    assert.ok(LANE_PROFILES[lane].exclusions.length >= 3, lane);
    assert.ok(LANE_PROFILES[lane].proofStrength.length > 10, lane);
  }
});
