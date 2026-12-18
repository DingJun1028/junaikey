import { test } from "node:test";
import assert from "node:assert/strict";
import { CONNECTOR_ACTIVATION, assertActivationSafe } from "../src/connector-state.ts";

test("activation healthy safe-subset", () => {
  assert.equal(assertActivationSafe(), true);
  assert.equal(CONNECTOR_ACTIVATION.activatedAt, "2026-12-18T20:34:56+08:00");
  assert.equal(CONNECTOR_ACTIVATION.checksPassed, 5);
});
test("boundaries closed", () => {
  assert.equal(CONNECTOR_ACTIVATION.bodyInstalled, false);
  assert.equal(CONNECTOR_ACTIVATION.subscriptionOauth, false);
  assert.equal(CONNECTOR_ACTIVATION.accountPool, false);
});
