import assert from "node:assert/strict";
import { test } from "node:test";
import {
  FlowStateError,
  canonicalJson,
  compareSavedFlowStates,
  crewaiFlowStatesCommand,
  inspectSavedFlowState,
  listSavedFlowStates,
  savedFlowStateHash,
} from "../src/flow-state.ts";

test("command is the official read-only listing, frozen", () => {
  assert.deepEqual(crewaiFlowStatesCommand(), ["crewai", "flow", "states"]);
  assert.ok(Object.isFrozen(crewaiFlowStatesCommand()));
});

test("list: array/{states}/{flows}, aliases, deterministic sort", () => {
  const payload = [
    { state_id: "b", flow_id: "f1", saved_at: "2026-12-16T02:00:00Z", state: { n: 2 } },
    { id: "a", savedAt: "2026-12-16T03:00:00Z", state: { n: 1 } },
    { id: "a", savedAt: "2026-12-16T01:00:00Z", state: { n: 0 } },
  ];
  const list = listSavedFlowStates(payload);
  assert.deepEqual(list.map((s) => `${s.id}@${s.savedAt}`), [
    "a@2026-12-16T01:00:00Z",
    "a@2026-12-16T03:00:00Z",
    "b@2026-12-16T02:00:00Z",
  ]);
  assert.equal(list[2].flowId, "f1");
  assert.equal(listSavedFlowStates({ states: payload }).length, 3);
  assert.equal(listSavedFlowStates({ flows: payload }).length, 3);
});

test("list/inspect are read-only: frozen clones, input untouched", () => {
  const payload = [{ id: "s1", state: { nested: { x: 1 } } }];
  const view = inspectSavedFlowState(payload, "s1");
  assert.ok(Object.isFrozen(view));
  assert.ok(Object.isFrozen(view.state as object));
  assert.throws(() => {
    (view.state as { nested: { x: number } }).nested.x = 9;
  }, TypeError);
  assert.equal(payload[0].state.nested.x, 1);
});

test("inspect missing/empty id and bad payload throw FlowStateError", () => {
  assert.throws(() => inspectSavedFlowState([], "nope"), FlowStateError);
  assert.throws(() => inspectSavedFlowState([], ""), FlowStateError);
  assert.throws(() => listSavedFlowStates({ nope: 1 }), FlowStateError);
  assert.throws(() => listSavedFlowStates([{ state: {} }]), FlowStateError);
});

test("canonicalJson/hash ignore key order, differ on value", () => {
  assert.equal(canonicalJson({ b: 1, a: { d: 4, c: 3 } }), '{"a":{"c":3,"d":4},"b":1}');
  assert.equal(savedFlowStateHash({ a: 1, b: 2 }), savedFlowStateHash({ b: 2, a: 1 }));
  assert.notEqual(savedFlowStateHash({ a: 1 }), savedFlowStateHash({ a: 2 }));
});

test("compare: equal states (key order shuffled) -> no changes", () => {
  const cmp = compareSavedFlowStates(
    { id: "s1", state: { a: 1, list: [1, { y: 2, x: 1 }] } },
    { id: "s2", state: { list: [1, { x: 1, y: 2 }], a: 1 } },
  );
  assert.equal(cmp.equal, true);
  assert.deepEqual(cmp.changes, []);
  assert.equal(cmp.beforeHash, cmp.afterHash);
});

test("compare: added/removed/changed in sorted deterministic order", () => {
  const cmp = compareSavedFlowStates(
    { keep: 1, gone: "x", nested: { v: 1 }, list: [1, 2] },
    { keep: 1, nested: { v: 2 }, list: [1, 3, 4], fresh: true },
  );
  assert.equal(cmp.equal, false);
  assert.deepEqual(
    cmp.changes.map((c) => `${c.kind}:${c.path}`),
    ["added:fresh", "removed:gone", "changed:list[1]", "added:list[2]", "changed:nested.v"],
  );
  // deterministic: rerun yields identical report
  assert.deepEqual(
    compareSavedFlowStates(
      { keep: 1, gone: "x", nested: { v: 1 }, list: [1, 2] },
      { keep: 1, nested: { v: 2 }, list: [1, 3, 4], fresh: true },
    ),
    cmp,
  );
});

test("compare: type change and root scalar change", () => {
  const cmp = compareSavedFlowStates({ a: { x: 1 } }, { a: "text" });
  assert.deepEqual(cmp.changes, [
    { path: "a", kind: "changed", before: { x: 1 }, after: "text" },
  ]);
  assert.equal(compareSavedFlowStates(1, 2).changes[0].path, "$");
  assert.ok(Object.isFrozen(cmp.changes));
});
