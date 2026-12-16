import assert from "node:assert/strict";
import { test } from "node:test";
import { ScaleDownClient, ScaleDownConfigError, ScaleDownError, isFreeWindow, routeTask } from "../src/scaledown.ts";

const IN_WINDOW = new Date("2026-12-16T14:00:00Z");
const AFTER = new Date("2027-01-05T00:00:00Z");

test("free window: 至 2026-12-31", () => {
  assert.equal(isFreeWindow(IN_WINDOW), true);
  assert.equal(isFreeWindow(AFTER), false);
});

test("route: 例行五任務窗口內分流 ScaleDown", () => {
  for (const kind of ["classify", "extract", "toolcall", "summarize", "compress"] as const) {
    const d = routeTask(kind, { hasApiKey: true, now: IN_WINDOW });
    assert.equal(d.target, "scaledown");
    assert.equal(d.model, kind);
    assert.equal(d.free, true);
  }
});

test("route: 無金鑰降級 frontier 並明示", () => {
  const d = routeTask("classify", { hasApiKey: false, now: IN_WINDOW });
  assert.deepEqual([d.target, d.reason], ["frontier", "missing_api_key"]);
});

test("route: 窗口後未核准付費不自動花錢；核准才走", () => {
  assert.equal(routeTask("extract", { hasApiKey: true, now: AFTER }).reason, "free_window_ended");
  assert.equal(routeTask("extract", { hasApiKey: true, now: AFTER, allowPaid: true }).target, "scaledown");
});

test("route: 複雜任務留前沿", () => {
  assert.equal(routeTask("reasoning", { hasApiKey: true, now: IN_WINDOW }).target, "frontier");
});

function mock(handler: (url: string, init: RequestInit) => Response) {
  const calls: { url: string; init: RequestInit }[] = [];
  const client = new ScaleDownClient({
    apiKey: "test-key",
    fetch: (async (url: string, init: RequestInit = {}) => {
      calls.push({ url, init });
      return handler(url, init);
    }) as typeof fetch,
  });
  return { client, calls };
}
const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });

test("classify: POST /classify + x-api-key", async () => {
  const { client, calls } = mock(() => ok({ top_label: "billing", scores: { billing: 0.9 } }));
  const r = await client.classify("退款", [{ name: "billing", rubric: "Does this concern billing?" }]);
  assert.equal(r.top_label, "billing");
  assert.equal(calls[0].url, "https://api.scaledown.ai/classify");
  assert.equal((calls[0].init.headers as any)["x-api-key"], "test-key");
});

test("extract/summarize/toolcall: /v1/chat/completions model 欄", async () => {
  const { client, calls } = mock(() => ok({ choices: [{ message: { content: "{}" } }] }));
  await client.extract("text", { type: "object", properties: {} });
  await client.summarize("long", "short", 99999);
  await client.toolcall([{ role: "user", content: "hi" }], [{ type: "function", function: { name: "f" } }]);
  const models = calls.map((c) => JSON.parse(c.init.body as string).model);
  assert.deepEqual(models, ["extract", "summarize", "toolcall"]);
  assert.ok(calls.every((c) => c.url.endsWith("/v1/chat/completions")));
  assert.equal(JSON.parse(calls[1].init.body as string).max_tokens, 4000);
});

test("compress: POST /compress/raw/ rate 驗證", async () => {
  const { client, calls } = mock(() => ok({ results: { compressed_prompt: "x" } }));
  await client.compress("ctx", "q");
  assert.equal(calls[0].url, "https://api.scaledown.ai/compress/raw/");
  assert.deepEqual(JSON.parse(calls[0].init.body as string).scaledown, { rate: "auto" });
  assert.throws(() => client.compress("c", "q", 2), ScaleDownConfigError);
});

test("無金鑰呼叫明示錯誤；401 映射", async () => {
  const saved = process.env.SCALEDOWN_API_KEY;
  delete process.env.SCALEDOWN_API_KEY;
  try {
    const c = new ScaleDownClient({ fetch: (async () => ok({})) as typeof fetch });
    assert.equal(c.hasApiKey, false);
    await assert.rejects(() => c.classify("t", [{ name: "a", rubric: "?" }]), ScaleDownConfigError);
  } finally {
    if (saved !== undefined) process.env.SCALEDOWN_API_KEY = saved;
  }
  const { client } = mock(() => new Response("{}", { status: 401 }));
  await assert.rejects(() => client.listModels(), ScaleDownError);
});
