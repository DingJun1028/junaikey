import assert from "node:assert/strict";
import test from "node:test";
import {
  ALIAS_REGISTRY,
  assertSafe,
  configTemplate,
  decide,
  selftest,
} from "../src/deep-integration.ts";

test("registry aliases use official providers only", () => {
  for (const entry of Object.values(ALIAS_REGISTRY)) {
    assert.ok(["gemini", "meta-model"].includes(entry.provider));
  }
});

test("quota water levels: 50 proceed, 80 warn, 90 stop, 429 hard stop", () => {
  assert.equal(decide("coding", "50").action, "proceed_via_official_connector");
  assert.equal(decide("coding", "80").action, "proceed_with_warning");
  assert.equal(decide("coding", "90").action, "stop_new_work");
  const hard = decide("coding", "429");
  assert.equal(hard.action, "hard_stop");
  assert.equal(hard.fallbackRequiresApproval, true);
  assert.equal(hard.evasionByAccountSwitch, false);
  assert.match(hard.decisionSha256, /^[0-9a-f]{64}$/);
});

test("unsafe hints rejected", () => {
  assert.throws(() => assertSafe("account-pool"));
  assert.throws(() => assertSafe("auths/"));
  assert.throws(() => decide("coding", "50") && assertSafe("帳號池"));
});

test("config template is local-only and secret-free", () => {
  const cfg = configTemplate();
  assert.equal(cfg.bind, "127.0.0.1");
  assert.equal(cfg.subscriptionOauth, false);
  assert.equal(cfg.accountPool, false);
  assert.equal(cfg.lanOrPublic, false);
});

test("selftest passes, body not installed", () => {
  const result = selftest();
  assert.equal(result.selftest, "PASS");
  assert.equal(result.bodyInstalled, false);
});
