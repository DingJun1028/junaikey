import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CustodyLog, auditSessions, custodyReport, evaluateCall, generateCustodyKeys,
  requiresHumanApproval, summarizeParams, verifyChain, verifyReceipt,
} from "../src/agent-custody.ts";

const keys = generateCustodyKeys();

test("observe 預設只記 would-deny、不阻擋", () => {
  const log = new CustodyLog(keys);
  const { evaluation, receipt } = log.check({ kind: "shell", target: "git push --force origin main" });
  assert.equal(evaluation.decision, "would-deny");
  assert.equal(evaluation.blocked, false);
  assert.equal(receipt.ruleId, "force-push");
});

test("enforce 命中 deny 阻擋且拒絕也有收據", () => {
  const log = new CustodyLog(keys, undefined, "enforce");
  const { evaluation, receipt } = log.check({ kind: "shell", target: "terraform destroy -auto-approve" });
  assert.equal(evaluation.decision, "deny");
  assert.equal(evaluation.blocked, true);
  assert.match(receipt.reason!, /terraform/);
  assert.equal(verifyReceipt(receipt, keys.publicKey), true);
});

test("allow 呼叫也簽收據、鏈銜接", () => {
  const log = new CustodyLog(keys);
  log.check({ kind: "shell", target: "terraform plan" });
  log.check({ kind: "mcp", target: "github.list_pull_requests" });
  assert.equal(verifyChain(log.list(), keys.publicKey), true);
  assert.equal(log.list()[1].prevHash, log.list()[0].hash);
});

test("竄改收據驗證失敗、錯公鑰失敗", () => {
  const log = new CustodyLog(keys, undefined, "enforce");
  const { receipt } = log.check({ kind: "shell", target: "rm -rf /" });
  assert.equal(verifyReceipt({ ...receipt, decision: "allow" }, keys.publicKey), false);
  assert.equal(verifyReceipt(receipt, generateCustodyKeys().publicKey), false);
});

test("刪改/重排證據鏈失敗", () => {
  const log = new CustodyLog(keys);
  log.check({ kind: "shell", target: "ls" });
  log.check({ kind: "shell", target: "pwd" });
  const [a, b] = log.list();
  assert.equal(verifyChain([b, a], keys.publicKey), false);
  assert.equal(verifyChain([b], keys.publicKey), false);
});

test("auditSessions 唯讀回放列 would-deny、不寫入", () => {
  const r = auditSessions([
    { kind: "shell", target: "git push origin main" },
    { kind: "shell", target: "git push --force origin main" },
    { kind: "shell", target: "psql -c 'DROP DATABASE prod'" },
  ]);
  assert.equal(r.scanned, 3);
  assert.equal(r.writes, 0);
  assert.deepEqual(r.wouldDeny.map((w) => w.ruleId), ["force-push", "drop-database"]);
});

test("密鑰參數只留 commitment、明文不進收據", () => {
  const s = summarizeParams({ apiKey: "sk-live-123", repo: "junaikey" });
  assert.match(s.apiKey, /^commitment:[0-9a-f]{64}$/);
  assert.ok(!JSON.stringify(s).includes("sk-live-123"));
  const log = new CustodyLog(keys);
  // 用夠長的唯一哨兵值：短字串（如 "abc"）會隨機出現在收據的雜湊/簽章中造成 flaky。
  const sentinel = "sk-live-sentinel-9f27c1-do-not-leak";
  const { receipt } = log.check({ kind: "mcp", target: "x.y", params: { token: sentinel } });
  assert.ok(!JSON.stringify(receipt).includes(sentinel));
});

test("file-edit 密鑰檔命中、一般檔允許", () => {
  assert.equal(evaluateCall({ kind: "file-edit", target: "config/.env" }, [], "enforce").decision, "allow");
  const log = new CustodyLog(keys, undefined, "enforce");
  assert.equal(log.check({ kind: "file-edit", target: "config/.env" }).evaluation.rule?.id, "secret-file-edit");
  assert.equal(log.check({ kind: "file-edit", target: "src/index.ts" }).evaluation.decision, "allow");
});

test("收據不是核准：高風險仍須人類逐項核准、deny 不可覆寫", () => {
  const call = { kind: "mcp" as const, target: "github.merge_pull_request" };
  assert.equal(requiresHumanApproval(call, { decision: "allow", blocked: false }), true);
  assert.equal(requiresHumanApproval(call, { decision: "deny", blocked: true }), false);
  const log = new CustodyLog(keys);
  log.check({ kind: "shell", target: "git push --force" });
  const report = custodyReport(log.list(), keys.publicKey);
  assert.equal(report.chainValid, true);
  assert.equal(report.wouldDeny.length, 1);
});
