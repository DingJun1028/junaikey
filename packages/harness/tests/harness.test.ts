import { test } from "node:test";
import assert from "node:assert/strict";
import { Harness, type Middleware } from "../src/harness.ts";

const mw = (name: string, fn: Middleware["beforeTool"]): Middleware =>
  ({ name, slot: "middleware", beforeTool: fn });

test("middleware 鏈依序攔截改寫", async () => {
  const h = new Harness({ systemPromptTemplate: "你是 {{role}}" });
  h.use(mw("tag", (c) => ({ action: "allow", call: { ...c, args: { ...c.args, tagged: true } } })));
  const r = await h.dispatch({ tool: "read", args: {} });
  assert.equal(r.action, "allow");
  if (r.action === "allow") assert.equal(r.call.args.tagged, true);
});

test("同名 middleware 可換、remove 生效", async () => {
  const h = new Harness({ systemPromptTemplate: "x" });
  h.use(mw("m", () => ({ action: "deny", reason: "no" })));
  const old = h.use(mw("m", (c) => ({ action: "allow", call: c })));
  assert.equal(old?.name, "m");
  assert.deepEqual(h.middlewareNames(), ["m"]);
  assert.equal((await h.dispatch({ tool: "read", args: {} })).action, "allow");
  assert.equal(h.remove("m"), true);
  assert.deepEqual(h.middlewareNames(), []);
});

test("middleware deny 停止鏈 fail-closed", async () => {
  const h = new Harness({ systemPromptTemplate: "x" });
  let reached = false;
  h.use(mw("a", () => ({ action: "deny", reason: "blocked" })));
  h.use(mw("b", (c) => { reached = true; return { action: "allow", call: c }; }));
  const r = await h.dispatch({ tool: "read", args: {} });
  assert.equal(r.action, "deny"); assert.equal(reached, false);
});

test("system prompt 可讀改寫、修訂與雜湊綁定、render 缺變數拋錯", () => {
  const h = new Harness({ systemPromptTemplate: "你是 {{role}}" });
  const a = h.readSystemPrompt();
  assert.equal(h.renderSystemPrompt({ role: "萬能代理" }), "你是 萬能代理");
  assert.throws(() => h.renderSystemPrompt({}));
  const b = h.rewriteSystemPrompt("新模板 {{role}}");
  assert.equal(b.revision, a.revision + 1);
  assert.notEqual(b.sha256, a.sha256);
  assert.throws(() => h.rewriteSystemPrompt("  "));
});

test("高風險工具未掛證據閘門 deny；掛載後依 verify 放行", async () => {
  const h = new Harness({ systemPromptTemplate: "x" });
  assert.equal((await h.dispatch({ tool: "merge", args: { pr: 1 } })).action, "deny");
  h.mountGate({ verify: (c) => c.args.pr === 1 ? { decision: "ALLOW" } : { decision: "DENY", reason: "args mismatch" } });
  assert.equal((await h.dispatch({ tool: "merge", args: { pr: 1 } })).action, "allow");
  assert.equal((await h.dispatch({ tool: "merge", args: { pr: 2 } })).action, "deny");
  // 一般工具不經閘門
  assert.equal((await h.dispatch({ tool: "read", args: {} })).action, "allow");
});
