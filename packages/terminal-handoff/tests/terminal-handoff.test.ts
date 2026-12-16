import { test } from "node:test";
import assert from "node:assert/strict";
import {
  TerminalHandoff, detectSecretPrompt, redactSecrets,
  JUNAIKEY_HANDOFF_CONFIG, assertHandoffConfig,
} from "../src/terminal-handoff.ts";

test("password prompt hands keyboard to human", () => {
  const t = new TerminalHandoff();
  const r = t.observeOutput("Enter password:");
  assert.equal(r.handoff, true); assert.equal(r.reason, "password");
  assert.equal(t.owner, "human");
});

test("2FA / OTP / 中文驗證碼 prompts detected", () => {
  assert.equal(detectSecretPrompt("Two-factor code:"), "two_factor");
  assert.equal(detectSecretPrompt("OTP:"), "otp");
  assert.equal(detectSecretPrompt("請輸入驗證碼："), "password");
  assert.equal(detectSecretPrompt("build succeeded"), null);
});

test("agent input blocked while human holds keyboard", () => {
  const t = new TerminalHandoff();
  t.observeOutput("Password:");
  assert.equal(t.agentInput("hunter2").ok, false);
  assert.equal(t.audit.at(-1)?.event, "agent_input_blocked");
});

test("agent must not type secrets even when holding keyboard", () => {
  const t = new TerminalHandoff();
  assert.equal(t.agentInput("password: hunter2").ok, false);
});

test("human input never enters transcript or audit", () => {
  const t = new TerminalHandoff();
  t.observeOutput("Password:");
  assert.equal(t.humanInput("s3cr3t-value").ok, true);
  assert.ok(!t.transcript.join(" ").includes("s3cr3t-value"));
  assert.ok(!JSON.stringify(t.audit).includes("s3cr3t-value"));
});

test("ctrl+t toggles takeover and return", () => {
  const t = new TerminalHandoff();
  assert.equal(t.ctrlT(), "human");
  assert.equal(t.ctrlT(), "agent");
});

test("timeout does not auto-return to agent (fail-closed)", () => {
  let now = 0;
  const t = new TerminalHandoff({ timeoutMs: 1000, now: () => now });
  t.observeOutput("Password:");
  now = 5000;
  assert.equal(t.checkTimeout(), true);
  assert.equal(t.owner, "human");
  assert.equal(t.releaseByHuman(), "agent");
});

test("redactSecrets masks values and 6-digit codes", () => {
  assert.ok(!redactSecrets("token: abc123 code 123456").includes("abc123"));
  assert.ok(!redactSecrets("code 123456").includes("123456"));
});

test("config boundary cannot be weakened", () => {
  assert.equal(assertHandoffConfig(JUNAIKEY_HANDOFF_CONFIG).toggleKey, "ctrl+t");
  assert.throws(() => assertHandoffConfig({ ...JUNAIKEY_HANDOFF_CONFIG, agentMayTypeSecrets: true }));
});
