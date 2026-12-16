/**
 * CrewAI 1.15.52 saved flow state — read-only inspection & deterministic
 * comparison for JunAiKey acceptance/debugging.
 *
 * Upstream (official changelog, verified 2026-12-16): `crewai flow states`
 * lists persisted flow states, a single saved state can be inspected
 * read-only, and persisted states can be compared deterministically —
 * without re-running the workflow.
 *
 * This module never executes/kickoffs a flow and never mutates input:
 * every view returned is a deep-frozen clone, lists are sorted
 * deterministically (id, then savedAt), and diffs walk keys in sorted
 * order so equal states always produce byte-identical reports.
 */
import { createHash } from "node:crypto";
import { Type, type Static } from "@sinclair/typebox";
import { TypeCompiler } from "@sinclair/typebox/compiler";

export const SavedFlowStateSchema = Type.Object(
  {
    id: Type.String({ minLength: 1 }),
    flowId: Type.Optional(Type.String()),
    savedAt: Type.Optional(Type.String()),
    state: Type.Unknown(),
  },
  { additionalProperties: true },
);
export type SavedFlowState = Static<typeof SavedFlowStateSchema> & {
  [key: string]: unknown;
};

const validateState = TypeCompiler.Compile(SavedFlowStateSchema);

export class FlowStateError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FlowStateError";
  }
}

/** Official CLI entry (1.15.52). Read-only listing; no rerun flags invented. */
export function crewaiFlowStatesCommand(): readonly string[] {
  return Object.freeze(["crewai", "flow", "states"]);
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function deepFreeze<T>(value: T): Readonly<T> {
  if (value !== null && typeof value === "object") {
    for (const v of Object.values(value as Record<string, unknown>)) deepFreeze(v);
    Object.freeze(value);
  }
  return value;
}

function clone<T>(value: T): T {
  return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T);
}

/**
 * Parse a saved-states payload (array, or `{states:[...]}` / `{flows:[...]}`)
 * into a deterministically sorted, deep-frozen read-only list.
 * Accepts `state_id`/`flow_id`/`saved_at` aliases from persisted records.
 */
export function listSavedFlowStates(
  payload: unknown,
): readonly Readonly<SavedFlowState>[] {
  const raw: unknown = Array.isArray(payload)
    ? payload
    : isRecord(payload) && Array.isArray(payload.states)
      ? payload.states
      : isRecord(payload) && Array.isArray(payload.flows)
        ? payload.flows
        : undefined;
  if (!Array.isArray(raw)) {
    throw new FlowStateError(
      "saved flow states payload must be an array or {states:[...]} / {flows:[...]}",
    );
  }
  const states = raw.map((entry, i) => {
    if (!isRecord(entry)) throw new FlowStateError(`saved state #${i} is not an object`);
    const normalized: Record<string, unknown> = { ...entry };
    if (normalized.id === undefined && typeof entry.state_id === "string")
      normalized.id = entry.state_id;
    if (normalized.flowId === undefined && typeof entry.flow_id === "string")
      normalized.flowId = entry.flow_id;
    if (normalized.savedAt === undefined && typeof entry.saved_at === "string")
      normalized.savedAt = entry.saved_at;
    if (!("state" in normalized)) normalized.state = null;
    if (!validateState.Check(normalized)) {
      throw new FlowStateError(`saved state #${i} missing non-empty string id`);
    }
    return clone(normalized) as SavedFlowState;
  });
  states.sort(
    (a, b) =>
      a.id.localeCompare(b.id) ||
      String(a.savedAt ?? "").localeCompare(String(b.savedAt ?? "")),
  );
  return deepFreeze(states) as readonly Readonly<SavedFlowState>[];
}

/** Read-only view of one saved state by id. Throws if absent; never reruns. */
export function inspectSavedFlowState(
  payload: unknown,
  id: string,
): Readonly<SavedFlowState> {
  if (!id || id.trim() === "") throw new FlowStateError("id must be non-empty");
  const found = listSavedFlowStates(payload).find((s) => s.id === id);
  if (!found) throw new FlowStateError(`saved flow state not found: ${id}`);
  return found;
}

/** Canonical JSON: sorted keys recursively — the deterministic compare basis. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  const keys = Object.keys(value as Record<string, unknown>).sort();
  return `{${keys
    .map((k) => `${JSON.stringify(k)}:${canonicalJson((value as Record<string, unknown>)[k])}`)
    .join(",")}}`;
}

export function savedFlowStateHash(state: unknown): string {
  return createHash("sha256").update(canonicalJson(state)).digest("hex");
}

export interface FlowStateChange {
  path: string;
  kind: "added" | "removed" | "changed";
  before?: unknown;
  after?: unknown;
}

export interface FlowStateComparison {
  equal: boolean;
  beforeHash: string;
  afterHash: string;
  changes: readonly FlowStateChange[];
}

function diff(path: string, before: unknown, after: unknown, out: FlowStateChange[]): void {
  if (canonicalJson(before) === canonicalJson(after)) return;
  if (isRecord(before) && isRecord(after)) {
    for (const key of [...new Set([...Object.keys(before), ...Object.keys(after)])].sort()) {
      const p = path ? `${path}.${key}` : key;
      if (!(key in before)) out.push({ path: p, kind: "added", after: clone(after[key]) });
      else if (!(key in after)) out.push({ path: p, kind: "removed", before: clone(before[key]) });
      else diff(p, before[key], after[key], out);
    }
    return;
  }
  if (Array.isArray(before) && Array.isArray(after)) {
    const len = Math.max(before.length, after.length);
    for (let i = 0; i < len; i++) {
      const p = `${path}[${i}]`;
      if (i >= before.length) out.push({ path: p, kind: "added", after: clone(after[i]) });
      else if (i >= after.length) out.push({ path: p, kind: "removed", before: clone(before[i]) });
      else diff(p, before[i], after[i], out);
    }
    return;
  }
  out.push({ path: path || "$", kind: "changed", before: clone(before), after: clone(after) });
}

/**
 * Deterministic comparison of two saved states (or raw state values).
 * Sorted-key walk: same inputs always yield the same change list & hashes.
 */
export function compareSavedFlowStates(
  before: unknown,
  after: unknown,
): Readonly<FlowStateComparison> {
  const b = isRecord(before) && "state" in before && "id" in before ? before.state : before;
  const a = isRecord(after) && "state" in after && "id" in after ? after.state : after;
  const changes: FlowStateChange[] = [];
  diff("", b, a, changes);
  return deepFreeze({
    equal: changes.length === 0,
    beforeHash: savedFlowStateHash(b),
    afterHash: savedFlowStateHash(a),
    changes,
  }) as Readonly<FlowStateComparison>;
}
