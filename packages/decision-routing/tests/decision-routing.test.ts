import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DECISION_MODEL,
  DEFAULT_THRESHOLDS,
  DecisionClient,
  DecisionConfigError,
  DecisionError,
  calibrateNoulThresholds,
  estimateCostUsd,
  routeChoice,
  routeNoul,
  validateQuestions,
} from "../src/decision-routing.ts";

test("cost: $0.10/1M input, output $0", () => {
  assert.equal(estimateCostUsd(1_000_000), 0.1);
  assert.equal(estimateCostUsd(0), 0);
  assert.throws(() => estimateCostUsd(-1), DecisionConfigError);
});

test("validateQuestions: limits fail-closed", () => {
  validateQuestions({ ok: { type: "noul", instructions: "Is it damaged?" } });
  assert.throws(() => validateQuestions({}), DecisionConfigError);
  assert.throws(
    () => validateQuestions({ "bad key!": { type: "noul", instructions: "x" } }),
    DecisionConfigError,
  );
  assert.throws(
    () => validateQuestions({ q: { type: "choice", instructions: "x", criteria: { only: "one" } } }),
    DecisionConfigError,
  );
  assert.throws(
    () => validateQuestions({ q: { type: "score", instructions: "x", criteria: ["low", ""] } }),
    DecisionConfigError,
  );
  assert.throws(
    () => validateQuestions({ q: { type: "noul", instructions: "  " } }),
    DecisionConfigError,
  );
});

test("routeNoul: three zones", () => {
  assert.equal(routeNoul({ noul: 0.95, confidence: 0.95 }).reason, "confident_yes");
  assert.equal(routeNoul({ noul: 0.05, confidence: 0.95 }).reason, "confident_no");
  const mid = routeNoul({ noul: 0.5, confidence: 0.5 });
  assert.equal(mid.route, "escalate");
  assert.equal(mid.reason, "uncertain_band");
  // Decision 2 全域機率：0 與 1 合法
  assert.equal(routeNoul({ noul: 1, confidence: 1 }).route, "act");
  assert.throws(() => routeNoul({ noul: 1.2, confidence: 1 }), DecisionConfigError);
});

test("high-risk always human regardless of probability", () => {
  for (const action of ["merge", "send", "delete", "publish", "pay", "login", "credential"]) {
    assert.equal(routeNoul({ noul: 0.999, confidence: 0.999 }, { action }).route, "human");
    assert.equal(
      routeChoice(
        { choice: "a", probabilities: { a: 0.99, b: 0.01 }, confidence: 0.99 },
        { action },
      ).route,
      "human",
    );
  }
});

test("Decision 1 thresholds not calibrated for Decision 2 -> escalate", () => {
  const old = { ...DEFAULT_THRESHOLDS, calibratedFor: "gemini-decision-1" };
  const v = routeNoul({ noul: 0.99, confidence: 0.99 }, { thresholds: old });
  assert.equal(v.route, "escalate");
  assert.equal(v.reason, "thresholds_not_calibrated");
});

test("routeChoice: confidence and margin gates", () => {
  const ok = routeChoice({
    choice: "search",
    probabilities: { search: 0.85, edit: 0.1, other: 0.05 },
    confidence: 0.85,
  });
  assert.equal(ok.route, "act");
  assert.equal(ok.choice, "search");
  assert.equal(
    routeChoice({ choice: "a", probabilities: { a: 0.5, b: 0.3, c: 0.2 }, confidence: 0.5 }).reason,
    "low_confidence",
  );
  assert.throws(
    () => routeChoice({ choice: "a", probabilities: { a: 0.72, b: 0.65 }, confidence: 0.72 }),
    DecisionConfigError, // 和不為 1 先被擋
  );
  assert.equal(
    routeChoice({ choice: "a", probabilities: { a: 0.55, b: 0.45 }, confidence: 0.55 },
      { thresholds: { ...DEFAULT_THRESHOLDS, minConfidence: 0.5 } }).reason,
    "low_margin",
  );
  assert.throws(
    () => routeChoice({ choice: "a", probabilities: { a: 0.9, b: 0.9 }, confidence: 0.9 }),
    DecisionConfigError,
  );
});

test("calibrate: needs enough labeled samples, returns Decision 2 thresholds", () => {
  assert.throws(() => calibrateNoulThresholds([{ p: 0.9, label: true }]), DecisionConfigError);
  const samples = [
    ...Array.from({ length: 15 }, () => ({ p: 0.92, label: true })),
    ...Array.from({ length: 15 }, () => ({ p: 0.08, label: false })),
    ...Array.from({ length: 4 }, () => ({ p: 0.5, label: true })),
  ];
  const t = calibrateNoulThresholds(samples);
  assert.equal(t.calibratedFor, DECISION_MODEL);
  assert.equal(t.samples, 34);
  assert.equal(t.accuracy, 1);
  assert.ok(t.escalateRate > 0 && t.escalateRate < 0.2);
  // 校準後可直接用於分流
  assert.equal(routeNoul({ noul: 0.92, confidence: 0.92 }, { thresholds: t }).route, "act");
});

test("client: request shape, v1beta, header, model; answers keyed back", async () => {
  let seen: any;
  const client = new DecisionClient({
    apiKey: "test-key",
    fetch: (async (url: string, init: any) => {
      seen = { url, init };
      return {
        ok: true,
        status: 200,
        json: async () => ({
          answers: {
            is_damaged: { noul: 0.97, confidence: 0.97 },
            queue: { choice: "returns", probabilities: { returns: 0.9, support: 0.1 }, confidence: 0.9 },
          },
        }),
      };
    }) as any,
  });
  const { answers } = await client.decide("mug arrived cracked", {
    is_damaged: { type: "noul", instructions: "Did the item arrive damaged?" },
    queue: {
      type: "choice",
      instructions: "Which queue should handle this?",
      criteria: { returns: "damaged or return", support: "general help" },
    },
  });
  assert.match(seen.url, /\/v1beta\/decisions$/);
  assert.equal(seen.init.headers["x-goog-api-key"], "test-key");
  const body = JSON.parse(seen.init.body);
  assert.equal(body.model, "gemini-decision-2");
  assert.equal(Object.keys(body.questions).length, 2); // 打包多題，input 只計費一次
  assert.equal((answers.is_damaged as any).noul, 0.97);
});

test("client: missing key downgrades explicitly, never fakes a decision", async () => {
  const client = new DecisionClient({ apiKey: "" });
  // 空字串視為無金鑰時 constructor 會 fallback env；直接測 fallbackVerdict 與 decide 拒絕路徑
  const noKey = new DecisionClient({
    apiKey: "",
    fetch: (async () => { throw new Error("should not fetch"); }) as any,
  });
  assert.equal(noKey.hasApiKey, false);
  {
    assert.equal(noKey.fallbackVerdict().reason, "missing_api_key");
    await assert.rejects(
      () => noKey.decide("x", { q: { type: "noul", instructions: "y?" } }),
      DecisionConfigError,
    );
  }
  assert.ok(client);
});

test("client: 429 typed error; non-v1beta endpoint rejected", async () => {
  assert.throws(
    () => new DecisionClient({ apiKey: "k", endpoint: "https://generativelanguage.googleapis.com/v1/decisions" }),
    DecisionConfigError,
  );
  const client = new DecisionClient({
    apiKey: "k",
    fetch: (async () => ({ ok: false, status: 429, json: async () => ({}) })) as any,
  });
  await assert.rejects(
    () => client.decide("x", { q: { type: "noul", instructions: "y?" } }),
    (e: any) => e instanceof DecisionError && e.status === 429,
  );
});
