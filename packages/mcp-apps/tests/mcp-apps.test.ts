import { test } from "node:test";
import assert from "node:assert/strict";
import {
  declareUiResource, toolUiMeta, validateToolUiLink, canCall,
  negotiateHost, toolResult, createApprovalForm, parseApprovalSubmission, UI_MIME,
} from "../src/mcp-apps.ts";

const html = "<!doctype html><html><body>核准</body></html>";
const res = () => declareUiResource({ uri: "ui://junaikey/approval.html", name: "Approval", html });

test("UI resource declaration validates scheme/mime/html/csp", () => {
  const r = res();
  assert.equal(r.mimeType, UI_MIME);
  assert.throws(() => declareUiResource({ uri: "https://x", name: "n", html }));
  assert.throws(() => declareUiResource({ uri: "ui://x", name: "n", html: "not html" }));
  assert.throws(() => declareUiResource({ uri: "ui://x", name: "n", html, connectDomains: ["https://*.example.com"] }));
  assert.throws(() => declareUiResource({ uri: "ui://x", name: "n", html, connectDomains: ["http://a.example.com"] }));
});

test("tool-UI link exact match, deprecated flat key rejected", () => {
  const tool = { name: "approve", ...toolUiMeta("ui://junaikey/approval.html", ["app"]) };
  assert.deepEqual(validateToolUiLink(tool, [res()]).visibility, ["app"]);
  assert.throws(() => validateToolUiLink(tool, []));
  assert.throws(() => validateToolUiLink({ _meta: { "ui/resourceUri": "ui://junaikey/approval.html" } }, [res()]));
  assert.throws(() => toolUiMeta("ui://x", []));
});

test("visibility caller check fail-closed", () => {
  assert.equal(canCall(["app"], "app"), true);
  assert.equal(canCall(["app"], "model"), false);
  assert.equal(canCall(["model", "app"], "subagent"), false);
});

test("host negotiation text-only fallback", () => {
  assert.equal(negotiateHost({ extensions: { "io.modelcontextprotocol/ui": {} } }).mode, "ui");
  assert.equal(negotiateHost({}).mode, "text-only");
  assert.equal(negotiateHost(null).render, false);
});

test("tool result requires meaningful text, secrets rejected", () => {
  const r = toolResult({ text: "待核准：合併 #85", structured: { pr: 85 } });
  assert.equal(r.content[0].text, "待核准：合併 #85");
  assert.throws(() => toolResult({ text: "  " }));
  assert.throws(() => toolResult({ text: "x", structured: { apiKey: "k" } }));
});

test("approval form binds action hash, submission exact", () => {
  const form = createApprovalForm({
    id: "f1", action: "merge", params: { pr: 85 }, summary: "合併 #85", fields: ["note"],
  });
  assert.equal(form.highRisk, true);
  const ok = parseApprovalSubmission(form, {
    formId: "f1", actionHash: form.actionHash, approverKind: "human",
    decision: "approve", values: { note: "ok" },
  });
  assert.equal(ok.decision, "approve");
  assert.throws(() => parseApprovalSubmission(form, {
    formId: "f1", actionHash: "deadbeef", approverKind: "human", decision: "approve", values: { note: "" },
  }));
  assert.throws(() => parseApprovalSubmission(form, {
    formId: "f1", actionHash: form.actionHash, approverKind: "agent", decision: "approve", values: { note: "" },
  }));
  assert.throws(() => parseApprovalSubmission(form, {
    formId: "f1", actionHash: form.actionHash, approverKind: "human", decision: "maybe", values: { note: "" },
  }));
  assert.throws(() => parseApprovalSubmission(form, {
    formId: "f1", actionHash: form.actionHash, approverKind: "human", decision: "reject", values: {},
  }));
});

test("changed params change hash", () => {
  const a = createApprovalForm({ id: "f", action: "merge", params: { pr: 85 }, summary: "s" });
  const b = createApprovalForm({ id: "f", action: "merge", params: { pr: 86 }, summary: "s" });
  assert.notEqual(a.actionHash, b.actionHash);
});
