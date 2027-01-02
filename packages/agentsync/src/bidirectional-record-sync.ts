import { Type, type Static } from "@sinclair/typebox";
import { TypeCompiler } from "@sinclair/typebox/compiler";

const IsoDateTimeSchema = Type.String({
  pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d+)?(Z|[+-]\\d{2}:\\d{2})$",
});

export const SyncRecordSchema = Type.Object({
  id: Type.String({ minLength: 1, maxLength: 160 }),
  title: Type.String({ minLength: 1, maxLength: 500 }),
  content: Type.String({ maxLength: 1_000_000 }),
  category: Type.String({ minLength: 1, maxLength: 160 }),
  tags: Type.Array(Type.String({ minLength: 1, maxLength: 80 }), { maxItems: 100 }),
  updatedAt: IsoDateTimeSchema,
  source: Type.Union([
    Type.Literal("junai"),
    Type.Literal("user"),
    Type.Literal("system"),
    Type.Literal("external"),
  ]),
  confidence: Type.Number({ minimum: 0, maximum: 1 }),
}, { additionalProperties: false });

export type SyncRecord = Static<typeof SyncRecordSchema>;

const SyncRecordValidator = TypeCompiler.Compile(SyncRecordSchema);
const SENSITIVE_VALUE =
  /(sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|Bearer\s+[A-Za-z0-9._-]{16,})/;

export interface PlannedRecordWrite {
  record: SyncRecord;
  /** Target's current version; adapters must compare this before writing. */
  expectedUpdatedAt: string | null;
}

export interface SyncConflict {
  id: string;
  reason: "diverged-without-baseline" | "both-sides-changed" | "missing-with-baseline";
}

export interface BidirectionalSyncPlan {
  dryRun: true;
  toLocal: PlannedRecordWrite[];
  toRemote: PlannedRecordWrite[];
  conflicts: SyncConflict[];
  /** Shared content baseline to persist only after both sides accept all writes. */
  nextBaseline: SyncRecord[];
}

function assertRecords(value: unknown, side: string): SyncRecord[] {
  if (!Array.isArray(value)) throw new Error(`${side} records must be an array`);
  const seen = new Set<string>();
  const records: SyncRecord[] = [];

  for (const candidate of value) {
    if (!SyncRecordValidator.Check(candidate)) {
      const error = SyncRecordValidator.Errors(candidate).First();
      throw new Error(`${side} record is invalid at ${error?.path || "/"}`);
    }
    const record = candidate as SyncRecord;
    if (Number.isNaN(Date.parse(record.updatedAt))) {
      throw new Error(`${side} record has an invalid updatedAt`);
    }
    if (seen.has(record.id)) throw new Error(`${side} contains duplicate record IDs`);
    seen.add(record.id);

    for (const value of [record.id, record.title, record.content, record.category, ...record.tags]) {
      if (SENSITIVE_VALUE.test(value)) {
        throw new Error(`${side} contains a record rejected by the secret-value guard`);
      }
    }
    records.push(record);
  }

  return records;
}

function contentKey(record: SyncRecord): string {
  return JSON.stringify({
    id: record.id,
    title: record.title,
    content: record.content,
    category: record.category,
    tags: record.tags,
    source: record.source,
    confidence: record.confidence,
  });
}

function asMap(records: SyncRecord[]): Map<string, SyncRecord> {
  return new Map(records.map((record) => [record.id, record]));
}

/**
 * Create a conflict-aware three-way sync plan. This function is read-only:
 * callers must review conflicts and apply writes through a compare-and-set adapter.
 * Missing records with an existing baseline are never interpreted as deletions.
 */
export function planBidirectionalRecordSync(
  localInput: unknown,
  remoteInput: unknown,
  baselineInput: unknown = [],
): BidirectionalSyncPlan {
  const localRecords = assertRecords(localInput, "local");
  const remoteRecords = assertRecords(remoteInput, "remote");
  const baselineRecords = assertRecords(baselineInput, "baseline");

  const local = asMap(localRecords);
  const remote = asMap(remoteRecords);
  const baseline = asMap(baselineRecords);
  const ids = new Set([...local.keys(), ...remote.keys(), ...baseline.keys()]);
  const toLocal: PlannedRecordWrite[] = [];
  const toRemote: PlannedRecordWrite[] = [];
  const conflicts: SyncConflict[] = [];
  const next = new Map<string, SyncRecord>();

  for (const id of [...ids].sort()) {
    const localRecord = local.get(id);
    const remoteRecord = remote.get(id);
    const baseRecord = baseline.get(id);

    if (!localRecord || !remoteRecord) {
      if (localRecord && !remoteRecord && !baseRecord) {
        toRemote.push({ record: localRecord, expectedUpdatedAt: null });
        next.set(id, localRecord);
      } else if (remoteRecord && !localRecord && !baseRecord) {
        toLocal.push({ record: remoteRecord, expectedUpdatedAt: null });
        next.set(id, remoteRecord);
      } else {
        conflicts.push({ id, reason: "missing-with-baseline" });
      }
      continue;
    }

    const localKey = contentKey(localRecord);
    const remoteKey = contentKey(remoteRecord);
    if (localKey === remoteKey) {
      next.set(
        id,
        Date.parse(localRecord.updatedAt) >= Date.parse(remoteRecord.updatedAt)
          ? localRecord
          : remoteRecord,
      );
      continue;
    }

    if (!baseRecord) {
      conflicts.push({ id, reason: "diverged-without-baseline" });
      continue;
    }

    const baseKey = contentKey(baseRecord);
    const localChanged = localKey !== baseKey;
    const remoteChanged = remoteKey !== baseKey;

    if (localChanged && remoteChanged) {
      conflicts.push({ id, reason: "both-sides-changed" });
    } else if (localChanged) {
      toRemote.push({ record: localRecord, expectedUpdatedAt: remoteRecord.updatedAt });
      next.set(id, localRecord);
    } else if (remoteChanged) {
      toLocal.push({ record: remoteRecord, expectedUpdatedAt: localRecord.updatedAt });
      next.set(id, remoteRecord);
    } else {
      // Content is unchanged on both sides; retain the newest timestamp.
      next.set(
        id,
        Date.parse(localRecord.updatedAt) >= Date.parse(remoteRecord.updatedAt)
          ? localRecord
          : remoteRecord,
      );
    }
  }

  return {
    dryRun: true,
    toLocal,
    toRemote,
    conflicts,
    nextBaseline: [...next.values()].sort((a, b) => a.id.localeCompare(b.id)),
  };
}
