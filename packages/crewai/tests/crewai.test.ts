import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CrewAIClient,
  CrewAIConfigError,
  CrewAIError,
  CrewAIExecutionError,
  CrewAIPollTimeoutError,
  CrewAIResponseError,
} from "../src/crewai.ts";

const BASE = "https://demo-crew.crewai.com";

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

type Handler = (url: string, init: RequestInit) => Response | Promise<Response>;

function mockClient(handler: Handler, extra: object = {}) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchMock = (async (url: string, init: RequestInit = {}) => {
    calls.push({ url, init });
    return handler(url, init);
  }) as typeof fetch;
  const client = new CrewAIClient({
    baseUrl: BASE,
    token: "test-token",
    fetch: fetchMock,
    retryBaseMs: 1,
    sleep: async () => {},
    ...extra,
  });
  return { client, calls };
}

test("config guards: missing baseUrl/token, non-https, bad URL throw before fetch", () => {
  const savedBase = process.env.CREWAI_BASE_URL;
  const savedToken = process.env.CREWAI_TOKEN;
  delete process.env.CREWAI_BASE_URL;
  delete process.env.CREWAI_TOKEN;
  try {
    assert.throws(() => new CrewAIClient({ token: "t" }), CrewAIConfigError);
    assert.throws(() => new CrewAIClient({ baseUrl: BASE }), CrewAIConfigError);
    assert.throws(
      () => new CrewAIClient({ baseUrl: "http://crew.example.com", token: "t" }),
      CrewAIConfigError,
    );
    assert.throws(
      () => new CrewAIClient({ baseUrl: "not a url", token: "t" }),
      CrewAIConfigError,
    );
    // localhost http is allowed for local dev/tests
    assert.ok(new CrewAIClient({ baseUrl: "http://localhost:8000", token: "t" }));
  } finally {
    if (savedBase !== undefined) process.env.CREWAI_BASE_URL = savedBase;
    if (savedToken !== undefined) process.env.CREWAI_TOKEN = savedToken;
  }
});

test("env fallback: CREWAI_BASE_URL / CREWAI_TOKEN", async () => {
  const savedBase = process.env.CREWAI_BASE_URL;
  const savedToken = process.env.CREWAI_TOKEN;
  process.env.CREWAI_BASE_URL = BASE;
  process.env.CREWAI_TOKEN = "env-token";
  try {
    const calls: RequestInit[] = [];
    const client = new CrewAIClient({
      fetch: (async (_u: string, init: RequestInit = {}) => {
        calls.push(init);
        return jsonResponse({ inputs: [] });
      }) as typeof fetch,
    });
    await client.getInputs();
    assert.equal(
      (calls[0].headers as Record<string, string>).Authorization,
      "Bearer env-token",
    );
  } finally {
    if (savedBase === undefined) delete process.env.CREWAI_BASE_URL;
    else process.env.CREWAI_BASE_URL = savedBase;
    if (savedToken === undefined) delete process.env.CREWAI_TOKEN;
    else process.env.CREWAI_TOKEN = savedToken;
  }
});

test("getInputs sends bearer auth and returns body", async () => {
  const { client, calls } = mockClient(() =>
    jsonResponse({ inputs: [{ name: "topic" }] }),
  );
  const out = await client.getInputs();
  assert.deepEqual(out.inputs, [{ name: "topic" }]);
  assert.equal(calls[0].url, `${BASE}/inputs`);
  assert.equal(calls[0].init.method, "GET");
  assert.equal(
    (calls[0].init.headers as Record<string, string>).Authorization,
    "Bearer test-token",
  );
});

test("kickoff posts {inputs} and returns kickoff_id; trailing slash normalized", async () => {
  const { client, calls } = mockClient(() => jsonResponse({ kickoff_id: "k-1" }), {
    baseUrl: `${BASE}/`,
  });
  const out = await client.kickoff({ topic: "ESG" });
  assert.equal(out.kickoff_id, "k-1");
  assert.equal(calls[0].url, `${BASE}/kickoff`);
  assert.deepEqual(JSON.parse(calls[0].init.body as string), {
    inputs: { topic: "ESG" },
  });
});

test("getStatus URL-encodes kickoff_id and rejects empty id locally", async () => {
  const { client, calls } = mockClient(() => jsonResponse({ state: "running" }));
  await client.getStatus("a/b c");
  assert.equal(calls[0].url, `${BASE}/status/a%2Fb%20c`);
  await assert.rejects(() => client.getStatus(""), CrewAIConfigError);
});

test("error mapping: 400/401/404/422/500 -> typed kinds, no retry on 4xx", async () => {
  const cases: [number, string][] = [
    [400, "bad_request"],
    [401, "unauthorized"],
    [404, "not_found"],
    [422, "validation"],
    [500, "server"],
  ];
  for (const [status, kind] of cases) {
    const { client, calls } = mockClient(() => jsonResponse({ detail: "x" }, status), {
      maxRetries: 0,
    });
    await assert.rejects(
      () => client.getInputs(),
      (e: unknown) => e instanceof CrewAIError && e.status === status && e.kind === kind,
    );
    assert.equal(calls.length, 1);
  }
});

test("429 retries with backoff then succeeds; Retry-After respected", async () => {
  let n = 0;
  const sleeps: number[] = [];
  const { client } = mockClient(
    () => (++n === 1 ? jsonResponse({}, 429, { "retry-after": "2" }) : jsonResponse({ inputs: [] })),
    { sleep: async (ms: number) => void sleeps.push(ms) },
  );
  await client.getInputs();
  assert.equal(n, 2);
  assert.deepEqual(sleeps, [2000]);
});

test("GET 5xx retries; POST kickoff 5xx does NOT retry (not idempotent)", async () => {
  let getN = 0;
  const { client: c1 } = mockClient(() =>
    ++getN === 1 ? jsonResponse({}, 503) : jsonResponse({ inputs: [] }),
  );
  await c1.getInputs();
  assert.equal(getN, 2);

  let postN = 0;
  const { client: c2 } = mockClient(() => {
    postN++;
    return jsonResponse({}, 500);
  });
  await assert.rejects(() => c2.kickoff({}), CrewAIError);
  assert.equal(postN, 1);
});

test("429 retries exhausted -> rate_limited", async () => {
  const { client, calls } = mockClient(() => jsonResponse({}, 429), { maxRetries: 2 });
  await assert.rejects(
    () => client.getInputs(),
    (e: unknown) => e instanceof CrewAIError && e.kind === "rate_limited",
  );
  assert.equal(calls.length, 3);
});

test("malformed kickoff response -> CrewAIResponseError", async () => {
  const { client } = mockClient(() => jsonResponse({ nope: true }));
  await assert.rejects(() => client.kickoff({}), CrewAIResponseError);
});

test("runAndWait: polls running -> completed, returns result, onPoll called", async () => {
  let polls = 0;
  const { client } = mockClient((url) =>
    url.endsWith("/kickoff")
      ? jsonResponse({ kickoff_id: "k-9" })
      : jsonResponse(
          ++polls < 3 ? { state: "running" } : { state: "completed", result: "done" },
        ),
  );
  const seen: (string | undefined)[] = [];
  const out = await client.runAndWait(
    { topic: "x" },
    { pollIntervalMs: 1, onPoll: (s) => seen.push(s.state) },
  );
  assert.equal(out.result, "done");
  assert.deepEqual(seen, ["running", "running", "completed"]);
});

test("runAndWait: status field alias + failure state -> CrewAIExecutionError", async () => {
  const { client } = mockClient((url) =>
    url.endsWith("/kickoff")
      ? jsonResponse({ kickoff_id: "k-2" })
      : jsonResponse({ status: "failed", result: "boom" }),
  );
  await assert.rejects(
    () => client.runAndWait({}, { pollIntervalMs: 1 }),
    (e: unknown) =>
      e instanceof CrewAIExecutionError && e.kickoffId === "k-2" && e.state === "failed",
  );
});

test("runAndWait: timeout keeps kickoff_id for resume", async () => {
  const { client } = mockClient((url) =>
    url.endsWith("/kickoff")
      ? jsonResponse({ kickoff_id: "k-3" })
      : jsonResponse({ state: "running" }),
  );
  await assert.rejects(
    () => client.runAndWait({}, { pollIntervalMs: 10, timeoutMs: 15 }),
    (e: unknown) =>
      e instanceof CrewAIPollTimeoutError &&
      e.kickoffId === "k-3" &&
      e.lastState === "running",
  );
});

test("runAndWait: abort signal stops polling", async () => {
  const controller = new AbortController();
  const { client } = mockClient((url) => {
    if (url.endsWith("/kickoff")) return jsonResponse({ kickoff_id: "k-4" });
    controller.abort();
    return jsonResponse({ state: "running" });
  });
  await assert.rejects(
    () =>
      client.runAndWait(
        {},
        { pollIntervalMs: 1, signal: controller.signal },
      ),
    (e: unknown) => e instanceof DOMException && e.name === "AbortError",
  );
});
