import { test } from "node:test";
import assert from "node:assert/strict";
import {
  argsHash,
  canonicalJson,
  createRun,
  decide,
  verify,
  type GuardrailSpec,
} from "../src/evidence-gate.ts";

const spec: GuardrailSpec = {
  id: "merge-gate",
  revision: "2026-12-16.1",
  tool: "github.merge_pull_request",
  category: "merge",
  ttlSeconds: 600,
  checks: [
    {
      id: "tests",
      pass: "CI green on head commit",
      block: "CI red",
      unknown: "CI not run",
      evidenceFields: ["commit", "ciResult"],
    },
    {
      id: "scope",
      pass: "diff matches named scope",
      block: "out-of-scope files",
      unknown: "diff unread",
      evidenceFields: ["files"],
    },
  ],
};
const args = { owner: "DingJun1028", repo: "junaikey", pullNumber: 68 };
const passEvidence = [
  { checkId: "tests", verdict: "PASS" as const, evidence: { commit: "abc", ciResult: "green" } },
  { checkId: "scope", verdict: "PASS" as const, evidence: { files: ["a.ts"] } },
];
const t0 = new Date("2026-12-16T14:00:00Z");
const approval = (run: ReturnType<typeof createRun>) => ({
  approver: "DingJun",
  approvedAt: t0.toISOString(),
  argsHash: run.argsHash,
});

test("canonical hash: key order irrelevant, any arg change differs", () => {
  assert.equal(canonicalJson({ b: 1, a: [2] }), canonicalJson({ a: [2], b: 1 }));
  assert.notEqual(argsHash("t", args), argsHash("t", { ...args, pullNumber: 69 }));
  assert.notEqual(argsHash("t", args), argsHash("u", args));
  assert.throws(() => canonicalJson({ f: () => 1 }), TypeError);
});

test("all PASS + human approval bound to exact args -> ALLOW, verify passes", () => {
  const run = createRun(spec, args, t0);
  const d = decide(run, spec, passEvidence, approval(run), t0);
  assert.equal(d.decision, "ALLOW");
  assert.deepEqual(verify(d, spec.tool, { ...args }, t0), { allowed: true, reasons: [] });
});

test("args changed after ALLOW -> verify DENY, must re-evaluate", () => {
  const run = createRun(spec, args, t0);
  const d = decide(run, spec, passEvidence, approval(run), t0);
  const v = verify(d, spec.tool, { ...args, pullNumber: 69 }, t0);
  assert.equal(v.allowed, false);
  assert.match(v.reasons.join(), /args changed/);
});

test("BLOCKED / UNKNOWN / missing evidence -> DENY even with human approval", () => {
  const run = createRun(spec, args, t0);
  for (const ev of [
    [{ ...passEvidence[0], verdict: "BLOCKED" as const }, passEvidence[1]],
    [{ ...passEvidence[0], verdict: "UNKNOWN" as const }, passEvidence[1]],
    [passEvidence[0]],
    [{ ...passEvidence[0], evidence: { commit: "abc" } }, passEvidence[1]],
  ]) {
    assert.equal(decide(run, spec, ev, approval(run), t0).decision, "DENY");
  }
});

test("irreversible category without human approval -> DENY (gate != final approval)", () => {
  const run = createRun(spec, args, t0);
  const d = decide(run, spec, passEvidence, undefined, t0);
  assert.equal(d.decision, "DENY");
  assert.match(d.reasons.join(), /human final approval/);
});

test("human approval for different args -> DENY", () => {
  const run = createRun(spec, args, t0);
  const wrong = { ...approval(run), argsHash: argsHash(spec.tool, { ...args, pullNumber: 1 }) };
  assert.equal(decide(run, spec, passEvidence, wrong, t0).decision, "DENY");
});

test("expired run / decision -> DENY", () => {
  const run = createRun(spec, args, t0);
  const late = new Date(t0.getTime() + 601_000);
  assert.equal(decide(run, spec, passEvidence, approval(run), late).decision, "DENY");
  const d = decide(run, spec, passEvidence, approval(run), t0);
  assert.equal(verify(d, spec.tool, args, late).allowed, false);
});

test("spec revision change -> DENY; invalid spec rejected", () => {
  const run = createRun(spec, args, t0);
  assert.equal(
    decide(run, { ...spec, revision: "2026-12-16.2" }, passEvidence, approval(run), t0).decision,
    "DENY",
  );
  assert.throws(() => createRun({ ...spec, checks: [] }, args, t0), TypeError);
  assert.throws(
    () => createRun({ ...spec, checks: Array(21).fill(spec.checks[0]) }, args, t0),
    TypeError,
  );
});

test("non-human category: evidence alone can ALLOW", () => {
  const readSpec = { ...spec, id: "read-gate", tool: "github.list", category: "read" };
  const run = createRun(readSpec, {}, t0);
  assert.equal(run.requiresHumanApproval, false);
  assert.equal(decide(run, readSpec, passEvidence, undefined, t0).decision, "ALLOW");
});
