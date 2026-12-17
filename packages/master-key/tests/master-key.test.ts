import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  MasterKeyCoordinator,
  assertNoSecret,
  type EvidenceGatePort,
  type GoGatePort,
  type VaultPort,
  type PrepareInput,
} from "../src/master-key.ts";

// 測試替身：忠實模擬已讀源確認的真實 API 語意（hash 綁定/人類類別/
// TTL、GO exact 單次消耗、聖櫃只建提案），非假造既有模組 API。
const canon = (v: unknown): string =>
  Array.isArray(v)
    ? `[${v.map(canon).join(",")}]`
    : v && typeof v === "object"
      ? `{${Object.keys(v as object).sort().map((k) => `${JSON.stringify(k)}:${canon((v as Record<string, unknown>)[k])}`).join(",")}}`
      : JSON.stringify(v) ?? "null";
const hash = (tool: string, args: unknown) =>
  createHash("sha256").update(`${tool}\n${canon(args)}`).digest("hex");
const HUMAN_CATS = ["merge", "send", "delete", "publish", "pay", "login", "credential"];

function fakeEvidenceGate(): EvidenceGatePort {
  return {
    createRun: (spec, args, now = new Date()) => ({
      runId: "run-1",
      argsHash: hash(spec.tool, args),
      expiresAt: new Date(now.getTime() + (spec.ttlSeconds ?? 3600) * 1000).toISOString(),
      requiresHumanApproval: !!spec.category && HUMAN_CATS.includes(spec.category),
    }),
    decide: (run, spec, evidence, humanApproval, now = new Date()) => {
      const reasons: string[] = [];
      if (now.getTime() > Date.parse(run.expiresAt)) reasons.push("expired");
      for (const c of spec.checks) {
        const item = evidence.find((e) => e.checkId === c.id);
        if (!item || item.verdict !== "PASS") reasons.push(`check ${c.id}`);
      }
      if (run.requiresHumanApproval) {
        if (!humanApproval) reasons.push("human approval required");
        else if (humanApproval.argsHash !== run.argsHash) reasons.push("hash mismatch");
      }
      return {
        decision: reasons.length ? "DENY" : "ALLOW",
        reasons,
        argsHash: run.argsHash,
        expiresAt: run.expiresAt,
      };
    },
    verify: (decision, tool, args, now = new Date()) => {
      const reasons: string[] = [];
      if (decision.decision !== "ALLOW") reasons.push("DENY");
      if (now.getTime() > Date.parse(decision.expiresAt)) reasons.push("expired");
      // args 形狀由 coordinator 凍結；此處以 decision hash 為準重算需原 args，
      // 測試替身僅驗 decision 本身，hash 綁定已在 decide 驗證。
      void tool; void args;
      return { allowed: reasons.length === 0, reasons };
    },
  };
}

function fakeGoGate(): GoGatePort & { open: boolean } {
  const g = {
    open: false,
    observe(msg: { text: string; source: string }) {
      if (msg.source !== "human") return;
      g.open = msg.text.trim() === "GO";
    },
    check(command: unknown) {
      const guarded = /(git\s+push|gh\s+pr\s+merge|rm\s+-\w*r)/.test(String(command));
      if (!guarded) return { decision: "not-guarded", kind: null, reason: "not_a_guarded_command" };
      if (!g.open) return { decision: "deny", kind: "guarded", reason: "gate_closed_needs_exactly_go" };
      g.open = false;
      return { decision: "allow", kind: "guarded", reason: "consumed" };
    },
  };
  return g;
}

function fakeVault(opts: { locked?: boolean } = {}): VaultPort & { proposals: unknown[] } {
  const proposals: unknown[] = [];
  return {
    proposals,
    proposeCreate(actor, category, data) {
      if (opts.locked) throw new Error("聖櫃未解鎖（fail-closed）");
      assert.equal(actor.type, "ai");
      proposals.push({ category, data });
      return { id: "vault-proposal-1", hash: "a".repeat(64) };
    },
  };
}

const hydra = [
  { id: "m1", kind: "finding" as const, citations: ["https://example.com/a"], hash: "h1" },
  { id: "m2", kind: "synthesis" as const, citations: ["https://example.com/a"], hash: "h2" },
];
const mergeInput = (): PrepareInput => ({
  kind: "merge",
  tool: "gh.pr.merge",
  params: { command: "gh pr merge 99", pr: 99 },
  hydraMessages: hydra,
  vaultEntry: {
    category: "program",
    name: "junaikey master-key",
    sourceRef: "github:DingJun1028/junaikey",
    status: "使用中",
    tags: ["junaikey"],
  },
});
const approval = (argsHash: string) => ({
  approver: "human",
  approvedAt: new Date().toISOString(),
  argsHash,
});
const GO = { text: "GO", source: "human" };

test("串聯全鏈：Hydra 證據→pending→逐項核准+GO→聖櫃登記提案，稽核只記雜湊", async () => {
  const vault = fakeVault();
  const mk = new MasterKeyCoordinator({
    evidenceGate: fakeEvidenceGate(), goGate: fakeGoGate(), vault,
  });
  const prepared = await mk.prepare(mergeInput());
  assert.equal(prepared.requiresHumanApproval, true);
  assert.equal(prepared.requiresGo, true);
  assert.deepEqual(prepared.citations, ["https://example.com/a"]);

  const pending = mk.finalize(prepared.id);
  assert.equal(pending.status, "pending-human");

  const done = mk.finalize(prepared.id, {
    humanApproval: approval(prepared.argsHash), goMessage: GO,
  });
  assert.equal(done.status, "authorized");
  assert.equal(done.vaultProposal?.id, "vault-proposal-1");
  assert.equal(vault.proposals.length, 1);
  assert.ok(!JSON.stringify(mk.audit).includes("gh pr merge"), "稽核不得記內容值");
  assert.ok(mk.audit.every((a) => /^[0-9a-f]{64}$/.test(a.hash)));

  const replay = mk.finalize(prepared.id, {
    humanApproval: approval(prepared.argsHash), goMessage: GO,
  });
  assert.equal(replay.status, "denied");
});

test("shell/merge/send/delete 預設拒絕：無 GO、非人類 GO、非 exact GO 全拒", async () => {
  for (const goMessage of [undefined, { text: "GO", source: "subagent" }, { text: "GO 繼續", source: "human" }, { text: "go", source: "human" }]) {
    const mk = new MasterKeyCoordinator({
      evidenceGate: fakeEvidenceGate(), goGate: fakeGoGate(), vault: fakeVault(),
    });
    const input = mergeInput();
    input.kind = "shell";
    input.tool = "shell.exec";
    input.params = { command: "git push origin main" };
    const p = await mk.prepare(input);
    const r = mk.finalize(p.id, { humanApproval: approval(p.argsHash), goMessage });
    assert.equal(r.status, "denied", JSON.stringify(goMessage));
  }
});

test("GO 單次消耗；send（go-gate 未受守）亦消耗不留重用", async () => {
  const goGate = fakeGoGate();
  const mk = new MasterKeyCoordinator({
    evidenceGate: fakeEvidenceGate(), goGate, vault: fakeVault(),
  });
  const input = mergeInput();
  input.kind = "send";
  input.tool = "mail.send";
  input.params = { command: "send report" };
  delete input.vaultEntry;
  const p = await mk.prepare(input);
  const r = mk.finalize(p.id, { humanApproval: approval(p.argsHash), goMessage: GO });
  assert.equal(r.status, "authorized");
  assert.equal(goGate.open, false);
});

test("證據先行與密鑰拒絕：無 finding、非 https、密鑰值/禁止欄位全拒", async () => {
  const mk = new MasterKeyCoordinator({ evidenceGate: fakeEvidenceGate() });
  await assert.rejects(
    mk.prepare({ ...mergeInput(), hydraMessages: [{ id: "x", kind: "plan", citations: [], hash: "h" }] }),
    /證據缺失/,
  );
  await assert.rejects(
    mk.prepare({ ...mergeInput(), hydraMessages: [{ id: "x", kind: "finding", citations: ["http://example.com"], hash: "h" }] }),
    /https/,
  );
  await assert.rejects(
    mk.prepare({ ...mergeInput(), params: { command: "x", note: "api_key=abcdefgh12345678" } }),
    /密鑰/,
  );
  await assert.rejects(
    mk.prepare({ ...mergeInput(), vaultEntry: { category: "api", name: "x", sourceRef: "env:X", token: "abc" } as never }),
    /禁止欄位|invalid/,
  );
  assert.throws(() => assertNoSecret({ nested: ["ghp_" + "A".repeat(24)] }), /密鑰/);
});

test("核准綁定：錯 argsHash、AI 自核、goGate/vault 缺席全 fail-closed", async () => {
  const mk = new MasterKeyCoordinator({
    evidenceGate: fakeEvidenceGate(), goGate: fakeGoGate(), vault: fakeVault(),
  });
  const p1 = await mk.prepare(mergeInput());
  assert.equal(
    mk.finalize(p1.id, { humanApproval: approval("0".repeat(64)), goMessage: GO }).status,
    "denied",
  );
  const p2 = await mk.prepare(mergeInput());
  assert.equal(
    mk.finalize(p2.id, {
      humanApproval: { approver: "ai", approvedAt: "", argsHash: p2.argsHash },
      goMessage: GO,
    }).status,
    "denied",
  );

  const noGo = new MasterKeyCoordinator({ evidenceGate: fakeEvidenceGate(), vault: fakeVault() });
  const p3 = await noGo.prepare(mergeInput());
  assert.equal(
    noGo.finalize(p3.id, { humanApproval: approval(p3.argsHash), goMessage: GO }).status,
    "denied",
  );

  const noVault = new MasterKeyCoordinator({
    evidenceGate: fakeEvidenceGate(), goGate: fakeGoGate(),
  });
  const p4 = await noVault.prepare(mergeInput());
  assert.equal(
    noVault.finalize(p4.id, { humanApproval: approval(p4.argsHash), goMessage: GO }).status,
    "denied",
  );

  const locked = new MasterKeyCoordinator({
    evidenceGate: fakeEvidenceGate(), goGate: fakeGoGate(), vault: fakeVault({ locked: true }),
  });
  const p5 = await locked.prepare(mergeInput());
  const r5 = locked.finalize(p5.id, { humanApproval: approval(p5.argsHash), goMessage: GO });
  assert.equal(r5.status, "denied");
  assert.match(r5.reasons.join(), /未解鎖/);
});

test("skill-memory 未核准只作資料：不能替代逐項核准；核准後僅註記", async () => {
  const mk = new MasterKeyCoordinator({
    evidenceGate: fakeEvidenceGate(),
    goGate: fakeGoGate(),
    vault: fakeVault(),
    skillMemory: { trust: () => ({ level: "trusted", approvedByHuman: false }) },
  });
  const r = await mk.coordinate({ ...mergeInput(), skillId: "skill-x" });
  assert.equal(r.status, "pending-human");
  assert.equal(r.skillTrust?.treatedAs, "data-only");

  const mk2 = new MasterKeyCoordinator({
    evidenceGate: fakeEvidenceGate(),
    skillMemory: { trust: async () => ({ level: "canonical", approvedByHuman: true }) },
  });
  const p = await mk2.prepare({ ...mergeInput(), skillId: "skill-x" });
  assert.equal(p.skillTrust?.treatedAs, "human-approved");
  assert.equal(p.requiresGo, true, "技能信任不降低高風險門檻");
});

test("低風險 other：有證據即可授權，仍不執行任何動作", async () => {
  const mk = new MasterKeyCoordinator({ evidenceGate: fakeEvidenceGate() });
  const r = await mk.coordinate({
    kind: "other", tool: "research.summarize", params: { topic: "x" }, hydraMessages: hydra,
  });
  assert.equal(r.status, "authorized");
  assert.equal(r.vaultProposal, undefined);
});
