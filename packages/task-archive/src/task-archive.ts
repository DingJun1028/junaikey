/**
 * JunAiKey · Task Archive（任務記憶／斷線接手）
 * 模式來源：ichenpipi/task-archive（MIT）https://github.com/ichenpipi/task-archive
 * 原生實作，不 vendoring 上游碼、不安裝 skill/plugin。
 * 計畫／修訂／證據存本機 `.agent-archive/`，新 session 不靠對話摘要接手；
 * 接手前須驗證 live 檔案與版控狀態，存檔不是核准、不是現況證明。
 */
import { createHash } from "node:crypto";
import { Type, type Static } from "@sinclair/typebox";
import { Value } from "@sinclair/typebox/value";

export const TaskStatusSchema = Type.Union([
  Type.Literal("draft"), Type.Literal("active"), Type.Literal("blocked"),
  Type.Literal("done"), Type.Literal("abandoned"),
]);
export type TaskStatus = Static<typeof TaskStatusSchema>;

export const EvidenceSchema = Type.Object({
  name: Type.String({ minLength: 1 }),
  kind: Type.Union([Type.Literal("report"), Type.Literal("screenshot"), Type.Literal("log"), Type.Literal("other")]),
  sha256: Type.String({ minLength: 64, maxLength: 64 }),
  bytes: Type.Integer({ minimum: 0 }),
  addedAt: Type.String({ minLength: 1 }),
});
export type Evidence = Static<typeof EvidenceSchema>;

export const RevisionSchema = Type.Object({
  at: Type.String({ minLength: 1 }),
  kind: Type.Union([Type.Literal("plan"), Type.Literal("decision"), Type.Literal("rejected"), Type.Literal("checkpoint"), Type.Literal("handoff")]),
  note: Type.String({ minLength: 1 }),
});
export type Revision = Static<typeof RevisionSchema>;

export const TaskArchiveSchema = Type.Object({
  id: Type.String({ pattern: "^[0-9]{8}_[a-z0-9][a-z0-9-]*$" }),
  title: Type.String({ minLength: 1 }),
  goal: Type.String({ minLength: 1 }),
  constraints: Type.Array(Type.String()),
  steps: Type.Array(Type.Object({ text: Type.String({ minLength: 1 }), done: Type.Boolean() })),
  status: TaskStatusSchema,
  refs: Type.Array(Type.String()),
  revisions: Type.Array(RevisionSchema),
  evidence: Type.Array(EvidenceSchema),
  sessions: Type.Array(Type.Object({
    id: Type.String({ minLength: 1 }),
    state: Type.Union([Type.Literal("active"), Type.Literal("superseded"), Type.Literal("closed")]),
    startedAt: Type.String({ minLength: 1 }),
  })),
  createdAt: Type.String({ minLength: 1 }),
  updatedAt: Type.String({ minLength: 1 }),
});
export type TaskArchive = Static<typeof TaskArchiveSchema>;

const SECRET = /(api[_-]?key|password|secret|token)\s*[:=]\s*\S+|-----BEGIN [A-Z ]*PRIVATE KEY-----/i;
function assertNoSecret(text: string): void {
  if (SECRET.test(text)) throw new Error("task-archive: 偵測到疑似密鑰，拒絕存檔（只記 metadata）");
}
export function slugify(title: string): string {
  const s = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return s || "task";
}
export function createTask(input: { title: string; goal: string; constraints?: string[]; steps?: string[]; refs?: string[]; sessionId: string; now?: string }): TaskArchive {
  assertNoSecret(input.title + input.goal + (input.constraints ?? []).join(" "));
  const now = input.now ?? new Date().toISOString();
  const day = now.slice(0, 10).replace(/-/g, "");
  return {
    id: `${day}_${slugify(input.title)}`, title: input.title, goal: input.goal,
    constraints: input.constraints ?? [], steps: (input.steps ?? []).map((text) => ({ text, done: false })),
    status: "active", refs: input.refs ?? [],
    revisions: [{ at: now, kind: "plan", note: input.goal }],
    evidence: [], sessions: [{ id: input.sessionId, state: "active", startedAt: now }],
    createdAt: now, updatedAt: now,
  };
}
export function checkpoint(task: TaskArchive, note: string, opts: { kind?: Revision["kind"]; status?: TaskStatus; doneSteps?: number[]; now?: string } = {}): TaskArchive {
  assertNoSecret(note);
  const now = opts.now ?? new Date().toISOString();
  const steps = task.steps.map((s, i) => opts.doneSteps?.includes(i) ? { ...s, done: true } : s);
  return { ...task, steps, status: opts.status ?? task.status, updatedAt: now,
    revisions: [...task.revisions, { at: now, kind: opts.kind ?? "checkpoint", note }] };
}
export function addEvidence(task: TaskArchive, name: string, kind: Evidence["kind"], content: string | Uint8Array, now?: string): TaskArchive {
  const bytes = typeof content === "string" ? Buffer.byteLength(content) : content.byteLength;
  const sha256 = createHash("sha256").update(content).digest("hex");
  const at = now ?? new Date().toISOString();
  return { ...task, updatedAt: at, evidence: [...task.evidence, { name, kind, sha256, bytes, addedAt: at }] };
}
/** 新 session 接手：舊 active session 標 superseded，產出精簡摘要；須再驗證 live 狀態。 */
export function resume(task: TaskArchive, sessionId: string, now?: string): { task: TaskArchive; summary: string } {
  const at = now ?? new Date().toISOString();
  const next: TaskArchive = { ...task, updatedAt: at,
    sessions: [...task.sessions.map((s) => s.state === "active" ? { ...s, state: "superseded" as const } : s),
      { id: sessionId, state: "active", startedAt: at }],
    revisions: [...task.revisions, { at, kind: "handoff", note: `session ${sessionId} 接手（先驗證 live 檔案/版控）` }] };
  const open = next.steps.filter((s) => !s.done).map((s) => `- [ ] ${s.text}`).join("\n") || "- （無未完步驟）";
  const rejected = next.revisions.filter((r) => r.kind === "rejected").map((r) => `- 已排除：${r.note}`).join("\n");
  return { task: next, summary: `# ${next.title} [${next.status}]\n目標：${next.goal}\n未完：\n${open}${rejected ? `\n${rejected}` : ""}\n證據 ${next.evidence.length} 件；接手前驗證 live 狀態，存檔不是核准。` };
}
export function archivePaths(task: TaskArchive): Record<string, string> {
  const base = `.agent-archive/tasks/${task.id}`;
  return {
    [`${base}/meta.json`]: JSON.stringify(task, null, 2),
    [`${base}/TASK.md`]: `# ${task.title}\n\n目標：${task.goal}\n\n## 約束\n${task.constraints.map((c) => `- ${c}`).join("\n")}\n\n## 步驟\n${task.steps.map((s) => `- [${s.done ? "x" : " "}] ${s.text}`).join("\n")}\n`,
    [`${base}/CHANGELOG.md`]: task.revisions.map((r) => `- ${r.at} [${r.kind}] ${r.note}`).join("\n") + "\n",
    [`${base}/SESSIONS.md`]: task.sessions.map((s) => `- ${s.id} ${s.state} ${s.startedAt}`).join("\n") + "\n",
  };
}
export function renderIndex(tasks: TaskArchive[]): string {
  const open = tasks.filter((t) => ["draft", "active", "blocked"].includes(t.status));
  return `# Task Archive Index\n\nOpen ${open.length} / total ${tasks.length}\n\n` +
    tasks.map((t) => `- \`${t.id}\` [${t.status}] ${t.title}（updated ${t.updatedAt.slice(0, 10)}）`).join("\n") + "\n";
}
export interface DoctorIssue { taskId: string; issue: string }
export function doctor(tasks: TaskArchive[], opts: { now?: string; staleDays?: number; existingRefs?: Set<string> } = {}): DoctorIssue[] {
  const now = Date.parse(opts.now ?? new Date().toISOString());
  const staleMs = (opts.staleDays ?? 7) * 86400000;
  const issues: DoctorIssue[] = [];
  for (const t of tasks) {
    if (!Value.Check(TaskArchiveSchema, t)) issues.push({ taskId: (t as { id?: string }).id ?? "?", issue: "schema invalid" });
    if (["draft", "active", "blocked"].includes(t.status) && now - Date.parse(t.updatedAt) > staleMs)
      issues.push({ taskId: t.id, issue: "stale open task" });
    if (["done", "abandoned"].includes(t.status) && t.sessions.some((s) => s.state === "active"))
      issues.push({ taskId: t.id, issue: "closed task has active session" });
    for (const r of t.refs) {
      if (/^(\/tmp\/|%TEMP%|[A-Za-z]:\\)/.test(r)) issues.push({ taskId: t.id, issue: `temp/absolute ref: ${r}` });
      else if (opts.existingRefs && !opts.existingRefs.has(r)) issues.push({ taskId: t.id, issue: `missing ref: ${r}` });
    }
  }
  return issues;
}
export function serialize(tasks: TaskArchive[]): string { return JSON.stringify(tasks); }
export function deserialize(json: string): TaskArchive[] {
  const parsed: unknown = JSON.parse(json);
  if (!Array.isArray(parsed) || !parsed.every((t) => Value.Check(TaskArchiveSchema, t)))
    throw new Error("task-archive: deserialize schema invalid");
  return parsed as TaskArchive[];
}
