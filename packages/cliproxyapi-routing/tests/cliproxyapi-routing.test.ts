import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildRouteProposal,
  quotaDecision,
  status,
  INSTALL_CHECKLIST,
  UnsafeRouteError,
} from "../src/cliproxyapi-routing.ts";

test("官方通道提案綁 SHA-256、明標不安裝本體", () => {
  const p = buildRouteProposal({
    alias: "coding",
    provider: "gemini",
    protocol: "openai",
    model: "gemini-flash-latest",
  });
  assert.equal(p.accountPool, false);
  assert.equal(p.subscriptionOauth, false);
  assert.match(p.proposalSha256, /^[0-9a-f]{64}$/);
  assert.match(p.status, /body not installed/);
  const again = buildRouteProposal({
    alias: "coding",
    provider: "gemini",
    protocol: "openai",
    model: "gemini-flash-latest",
  });
  assert.equal(again.proposalSha256, p.proposalSha256);
});

test("訂閱通道／未知協定拒絕", () => {
  assert.throws(
    () => buildRouteProposal({ alias: "x", provider: "codex-subscription", protocol: "openai", model: "m" }),
    UnsafeRouteError,
  );
  assert.throws(
    () => buildRouteProposal({ alias: "x", provider: "gemini", protocol: "codex", model: "m" }),
    UnsafeRouteError,
  );
});

test("密鑰形狀／帳號池字樣拒絕", () => {
  assert.throws(
    () => buildRouteProposal({ alias: "x", provider: "gemini", protocol: "openai", model: "sk-abc123" }),
    UnsafeRouteError,
  );
  assert.throws(
    () => buildRouteProposal({ alias: "account-pool", provider: "gemini", protocol: "openai", model: "m" }),
    UnsafeRouteError,
  );
});

test("429 硬停；檢查清單與狀態明標邊界", () => {
  assert.equal(quotaDecision(429), "hard-stop");
  assert.equal(quotaDecision(200), "proceed");
  assert.equal(INSTALL_CHECKLIST.length, 10);
  const s = status();
  assert.equal(s.bodyInstalled, false);
  assert.equal(s.accountGiven, false);
  assert.equal(s.sessionTouched, false);
});
