import { test } from "node:test";
import assert from "node:assert/strict";
import {
  agentMemoryMcpTools,
  createMemoryStore,
  deserializeMemoryStore,
} from "../src/agent-memory.ts";

const agent = { id: "omni-agent", kind: "agent" as const };
const dingjun = { id: "dingjun", kind: "human" as const };

test("寫入一律 raw，agent 不能直接寫 canonical", () => {
  const s = createMemoryStore();
  const e = s.addNote({
    title: "命名正典",
    content: "一律 JunAiKey，不是 Jun.Ai",
    source: "decision",
    author: agent,
  });
  assert.equal(e.layer, "raw");
  assert.equal(e.promotion, undefined);
});

test("promote_to_canonical：人類非作者核准才升正典並留譜系", () => {
  const s = createMemoryStore();
  const e = s.addNote({
    title: "奉獻用字",
    content: "奉獻，不是犧牲",
    source: "decision",
    author: agent,
  });
  const promoted = s.promoteToCanonical(e.id, {
    approver: dingjun,
    reason: "DingJun 裁決",
  });
  assert.equal(promoted.layer, "canonical");
  assert.equal(promoted.promotion?.approver.id, "dingjun");
  assert.throws(
    () => s.promoteToCanonical(e.id, { approver: dingjun, reason: "再升" }),
    /already canonical/,
  );
});

test("agent 不能自背書：agent 核准與作者自核准一律拒絕", () => {
  const s = createMemoryStore();
  const e = s.addNote({
    title: "自背書測試",
    content: "agent 筆記",
    source: "fact",
    author: agent,
  });
  assert.throws(
    () =>
      s.promoteToCanonical(e.id, {
        approver: { id: "other-agent", kind: "agent" },
        reason: "背書",
      }),
    /only a human/,
  );
  const humanNote = s.addNote({
    title: "人類筆記",
    content: "自己寫的",
    source: "fact",
    author: dingjun,
  });
  assert.throws(
    () =>
      s.promoteToCanonical(humanNote.id, {
        approver: dingjun,
        reason: "自核准",
      }),
    /cannot verify/,
  );
  assert.equal(s.get(e.id).layer, "raw");
});

test("語意搜尋記憶與文件一起排名，命中附信任", () => {
  const s = createMemoryStore();
  s.addNote({
    title: "payments replicas",
    content: "payments-api runs 4 replicas because spike",
    source: "decision",
    author: agent,
    confidence: 0.96,
    owner: "engineering",
  });
  s.addNote({
    title: "午餐",
    content: "今天吃牛肉麵",
    source: "fact",
    author: agent,
  });
  const hits = s.search("how many replicas payments");
  assert.equal(hits.length, 1);
  assert.equal(hits[0].trust.layer, "raw");
  assert.equal(hits[0].trust.confidence, 0.96);
  assert.equal(hits[0].trust.owner, "engineering");
  assert.ok(hits[0].relevance > 0);
});

test("中文語意搜尋（bigram）", () => {
  const s = createMemoryStore();
  s.addNote({
    title: "萬能元鑰核心",
    content: "奉獻換取神器，忠誠三",
    source: "fact",
    author: agent,
  });
  const hits = s.search("奉獻神器");
  assert.equal(hits.length, 1);
});

test("stewardRun：重複／矛盾／陳舊送 review，不自動刪除", () => {
  const s = createMemoryStore();
  const old = new Date("2025-01-01T00:00:00Z");
  s.addNote({
    title: "副本數",
    content: "payments runs 4 replicas",
    source: "decision",
    author: agent,
    now: old,
  });
  s.addNote({
    title: "副本數",
    content: "payments runs 2 replicas",
    source: "decision",
    author: agent,
    now: old,
  });
  const items = s.stewardRun({ now: new Date("2026-12-16T00:00:00Z") });
  assert.ok(items.some((i) => i.kind === "contradiction"));
  assert.ok(items.some((i) => i.kind === "stale"));
  assert.equal(s.list().length, 2);
});

test("driftScan：來源改變或消失標 needs-review", () => {
  const s = createMemoryStore();
  const e = s.addNote({
    title: "部署參數",
    content: "replicas 4",
    source: "decision",
    author: agent,
    sourceFile: "deploy/values.yaml",
    sourceContent: "replicas: 4",
  });
  assert.equal(s.driftScan({ "deploy/values.yaml": "replicas: 4" }).length, 0);
  const items = s.driftScan({ "deploy/values.yaml": "replicas: 2" });
  assert.equal(items[0].kind, "drift");
  assert.equal(s.get(e.id).needsReview, true);
  assert.equal(s.driftScan({ "deploy/values.yaml": null }).length, 1);
});

test("持久化往返；偽造 canonical（無譜系）降回 raw", () => {
  const s = createMemoryStore();
  const e = s.addNote({
    title: "正典",
    content: "ESG GO 不是 InfoOne",
    source: "decision",
    author: agent,
  });
  s.promoteToCanonical(e.id, { approver: dingjun, reason: "裁決" });
  const restored = deserializeMemoryStore(s.serialize());
  assert.equal(restored.get(e.id).layer, "canonical");

  const forged = JSON.parse(s.serialize());
  delete forged.entries[0].promotion;
  const demoted = deserializeMemoryStore(JSON.stringify(forged));
  assert.equal(demoted.get(e.id).layer, "raw");
  assert.equal(demoted.get(e.id).needsReview, true);
});

test("MCP 工具清單：promote 人類專屬明示", () => {
  const promote = agentMemoryMcpTools.find(
    (t) => t.name === "promote_to_canonical",
  );
  assert.equal(promote?.humanOnly, true);
  assert.equal(agentMemoryMcpTools.length, 5);
});
