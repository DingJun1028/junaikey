import { test } from "node:test";
import assert from "node:assert/strict";
import { GoGate, classifyCommand, dryRunPreview, evaluateGate, isGoMessage } from "../src/go-gate.ts";

const human = (text: string) => ({ text, source: "human" as const });

test("classify: guarded set incl. chained commands", () => {
  assert.equal(classifyCommand("git push origin main"), "git-push");
  assert.equal(classifyCommand("npm publish --access public"), "npm-publish");
  assert.equal(classifyCommand("npm version patch"), "npm-version");
  assert.equal(classifyCommand("gh pr merge 84 --squash"), "gh-pr-merge");
  assert.equal(classifyCommand("gh release create v1"), "gh-release-create");
  assert.equal(classifyCommand("git reset --hard HEAD~1"), "git-reset-hard");
  assert.equal(classifyCommand("git clean -fd"), "git-clean-force");
  assert.equal(classifyCommand("rm -rf dist"), "rm-recursive");
  assert.equal(classifyCommand("npm test && git push"), "git-push");
  assert.equal(classifyCommand("git status"), null);
  assert.equal(classifyCommand("rm file.txt"), null);
  assert.equal(classifyCommand(""), "unparseable");
  assert.equal(classifyCommand(undefined), "unparseable");
});

test("exactly GO only: variants deny", () => {
  assert.equal(isGoMessage(human("GO")), true);
  assert.equal(isGoMessage(human("  GO  ")), true);
  for (const t of ["go", "GO 繼續", "核准", "GO!", "繼續"]) {
    assert.equal(isGoMessage(human(t)), false, t);
    assert.equal(evaluateGate({ command: "git push", lastHumanMessage: human(t) }).decision, "deny");
  }
});

test("allow only with human GO; fail-closed otherwise", () => {
  assert.equal(evaluateGate({ command: "git push", lastHumanMessage: human("GO") }).decision, "allow");
  assert.equal(evaluateGate({ command: "npm publish" }).reason, "no_human_message_fail_closed");
  assert.equal(evaluateGate({ command: "" }).decision, "deny");
  assert.equal(evaluateGate({ command: "git status" }).decision, "not-guarded");
});

test("no inheritance: subagent/plan/tool GO denied", () => {
  for (const source of ["subagent", "plan-file", "tool-result", "unknown"] as const) {
    const d = evaluateGate({ command: "npm publish", lastHumanMessage: { text: "GO", source } });
    assert.equal(d.decision, "deny");
    assert.equal(d.reason, "go_not_inherited_from_non_human");
  }
});

test("dry-run previews, never allows", () => {
  const d = evaluateGate({ command: "git push", lastHumanMessage: human("GO"), dryRun: true });
  assert.equal(d.decision, "deny");
  assert.equal(d.reason, "dry_run_preview_would_allow");
  assert.match(d.preview!, /git-push/);
  const list = dryRunPreview(["git push", "git status"]);
  assert.equal(list[0].reason, "dry_run_preview_needs_go");
  assert.equal(list[1].decision, "not-guarded");
});

test("GoGate: single-use consumption, other message closes", () => {
  const g = new GoGate();
  assert.equal(g.check("git push").decision, "deny");
  g.observe(human("GO"));
  assert.equal(g.isOpen, true);
  assert.equal(g.check("git push").decision, "allow");
  assert.equal(g.check("npm publish").decision, "deny"); // 已消耗，需新 GO
  g.observe(human("GO"));
  g.observe(human("等一下"));
  assert.equal(g.check("git push").decision, "deny");
  assert.deepEqual(g.stats, { consumed: 1, denied: 3 });
});

test("GoGate: dry-run does not consume; non-human does not open/close", () => {
  const g = new GoGate();
  g.observe({ text: "GO", source: "subagent" });
  assert.equal(g.isOpen, false);
  g.observe(human("GO"));
  assert.equal(g.check("git push", { dryRun: true }).decision, "deny");
  assert.equal(g.isOpen, true);
  g.observe({ text: "x", source: "tool-result" });
  assert.equal(g.check("git push").decision, "allow");
});
