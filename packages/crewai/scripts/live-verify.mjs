#!/usr/bin/env node
/**
 * Live verification against a real deployed crew.
 * Needs env CREWAI_BASE_URL + CREWAI_TOKEN (never printed).
 * Usage: node scripts/live-verify.mjs [--kickoff]
 *   default: GET /inputs only (read-only).
 *   --kickoff: also POST /kickoff with {} inputs and poll once.
 * Exit: 0 ok / 1 API error / 2 missing env.
 */
const base = process.env.CREWAI_BASE_URL;
const token = process.env.CREWAI_TOKEN;
if (!base || !token) {
  console.error("missing env: CREWAI_BASE_URL and/or CREWAI_TOKEN (values not shown)");
  process.exit(2);
}
const headers = { Authorization: `Bearer ${token}` };
const root = base.replace(/\/+$/, "");

async function call(method, path, body) {
  const res = await fetch(`${root}${path}`, {
    method,
    headers: { ...headers, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = text;
  }
  console.log(`${method} ${path} -> ${res.status}`);
  console.log(JSON.stringify(parsed, null, 2).slice(0, 2000));
  return { status: res.status, body: parsed };
}

try {
  const inputs = await call("GET", "/inputs");
  if (inputs.status !== 200) process.exit(1);
  if (process.argv.includes("--kickoff")) {
    const kick = await call("POST", "/kickoff", { inputs: {} });
    if (kick.status !== 200 || !kick.body?.kickoff_id) process.exit(1);
    const status = await call("GET", `/status/${encodeURIComponent(kick.body.kickoff_id)}`);
    if (status.status !== 200) process.exit(1);
  }
  console.log("live-verify OK");
} catch (err) {
  console.error(`live-verify failed: ${err.message}`);
  process.exit(1);
}
