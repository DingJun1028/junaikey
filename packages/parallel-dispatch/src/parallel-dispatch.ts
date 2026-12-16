import { createHash } from "node:crypto";
import { Type, type Static } from "@sinclair/typebox";
import { Value } from "@sinclair/typebox/value";

/**
 * JunAiKey 多 coding agent 並行調度（wisp pattern，原生實作，未 vendoring 上游碼、
 * 未安裝 wisp-agents）。
 *
 * 查證 2026-12-16：WispAgents/wisp（MIT，Rust，alpha）一處並行跑 Claude Code、
 * Codex、Cursor CLI、opencode、GitHub Copilot CLI、Grok Build、Antigravity 與
 * ACP agent；每任務獨立 git worktree、`.wisp/` 宣告 agents/crew/skills/MCP、
 * ship = commit+push+開 PR，`npx wisp-agents` 試跑，須先有任一 agent 已登入。
 *
 * JunAiKey 邊界（比上游更嚴）：
 * - 並行佇列：每任務獨立 worktree + branch，互不踩檔案；並行上限可調。
 * - 逐項核准：ship（push + 開 PR）須人類核准綁任務 + diff 雜湊，改 diff 重核准。
 * - 不自動合併：merge 永遠不在 agent 權限內，核准也不能授權 agent 合併。
 * - 429 即停：任一任務遇 rate limit，佇列暫停派發，不換 agent 繞道重試。
 * - 登入由人類：harness 未登入只標記 blocked，不代填帳密。
 */

export const HarnessSchema = Type.Union([
  Type.Literal("claude"),
  Type.Literal("codex"),
  Type.Literal("cursor"),
  Type.Literal("opencode"),
  Type.Literal("copilot"),
  Type.Literal("grok"),
  Type.Literal("antigravity"),
  Type.Literal("acp"),
]);
export type Harness = Static<typeof HarnessSchema>;

/** 上游各 harness 的 CLI 指令（查證自 wisp 文件；僅 metadata，不執行）。 */
export const HARNESS_COMMANDS: Record<Harness, string> = {
  claude: "claude",
  codex: "codex",
  cursor: "cursor-agent",
  opencode: "opencode",
  copilot: "copilot",
  grok: "grok",
  antigravity: "agy",
  acp: "acp",
};

export const TaskStatusSchema = Type.Union([
  Type.Literal("queued"),
  Type.Literal("running"),
  Type.Literal("awaiting_approval"),
  Type.Literal("shipped"),
  Type.Literal("failed"),
  Type.Literal("blocked"),
]);
export type TaskStatus = Static<typeof TaskStatusSchema>;

export const DispatchTaskSchema = Type.Object({
  id: Type.String({ minLength: 1 }),
  title: Type.String({ minLength: 1 }),
  harness: HarnessSchema,
  repo: Type.String({ minLength: 1 }),
  branch: Type.String({ minLength: 1 }),
  dependsOn: Type.Array(Type.String()),
});
export type DispatchTask = Static<typeof DispatchTaskSchema>;

export interface TaskRecord extends DispatchTask {
  status: TaskStatus;
  worktree: string;
  diffHash?: string;
  prUrl?: string;
  failure?: string;
}

export interface ShipApproval {
  taskId: string;
  diffHash: string;
  approver: string;
  approverKind: "human" | "agent";
  at: number;
}

export function hashDiff(diff: string): string {
  return createHash("sha256").update(diff, "utf8").digest("hex");
}

export class ParallelDispatch {
  #tasks = new Map<string, TaskRecord>();
  #maxParallel: number;
  #rateLimited = false;

  constructor(maxParallel = 4) {
    if (!Number.isInteger(maxParallel) || maxParallel < 1) {
      throw new Error("maxParallel must be a positive integer");
    }
    this.#maxParallel = maxParallel;
  }

  /** 入列：id / branch 不可重複（worktree 隔離），依賴必須已入列。 */
  enqueue(task: DispatchTask): TaskRecord {
    if (!Value.Check(DispatchTaskSchema, task)) {
      throw new Error(`invalid task: ${[...Value.Errors(DispatchTaskSchema, task)][0]?.message ?? "schema"}`);
    }
    if (this.#tasks.has(task.id)) throw new Error(`duplicate task id: ${task.id}`);
    for (const t of this.#tasks.values()) {
      if (t.repo === task.repo && t.branch === task.branch) {
        throw new Error(`branch already in use in ${task.repo}: ${task.branch}`);
      }
    }
    for (const dep of task.dependsOn) {
      if (!this.#tasks.has(dep)) throw new Error(`unknown dependency: ${dep}`);
    }
    const record: TaskRecord = {
      ...task,
      status: "queued",
      worktree: `.worktrees/${task.repo.split("/").pop()}-${task.id}`,
    };
    this.#tasks.set(task.id, record);
    return record;
  }

  #runningCount(): number {
    return [...this.#tasks.values()].filter((t) => t.status === "running").length;
  }

  /**
   * 派發計畫：依賴已 shipped（或無依賴）且未超並行上限的 queued 任務。
   * 429 暫停期間回空陣列；harness 未登入者標 blocked 不派發。
   */
  planDispatch(signedIn: ReadonlySet<Harness>): TaskRecord[] {
    if (this.#rateLimited) return [];
    const slots = this.#maxParallel - this.#runningCount();
    if (slots <= 0) return [];
    const ready: TaskRecord[] = [];
    for (const t of this.#tasks.values()) {
      if (ready.length >= slots) break;
      if (t.status !== "queued") continue;
      if (!t.dependsOn.every((d) => this.#tasks.get(d)?.status === "shipped")) continue;
      if (!signedIn.has(t.harness)) {
        t.status = "blocked";
        t.failure = `harness not signed in: ${t.harness}（登入由人類完成）`;
        continue;
      }
      ready.push(t);
    }
    return ready;
  }

  start(id: string): TaskRecord {
    const t = this.#must(id);
    if (t.status !== "queued") throw new Error(`task not queued: ${id} (${t.status})`);
    if (this.#rateLimited) throw new Error("dispatch paused: rate limited (429)");
    if (this.#runningCount() >= this.#maxParallel) throw new Error("parallel limit reached");
    t.status = "running";
    return t;
  }

  /** 任務完成產出 diff → awaiting_approval；不自動 ship、不自動合併。 */
  complete(id: string, diff: string): TaskRecord {
    const t = this.#must(id);
    if (t.status !== "running") throw new Error(`task not running: ${id} (${t.status})`);
    t.diffHash = hashDiff(diff);
    t.status = "awaiting_approval";
    return t;
  }

  fail(id: string, reason: string): TaskRecord {
    const t = this.#must(id);
    t.status = "failed";
    t.failure = reason;
    return t;
  }

  /** 任一任務遇 429：全佇列暫停派發（不換 agent 繞道）。人類確認後 resume。 */
  reportRateLimit(): void {
    this.#rateLimited = true;
  }

  resumeAfterRateLimit(approverKind: "human" | "agent"): void {
    if (approverKind !== "human") throw new Error("resume requires human confirmation");
    this.#rateLimited = false;
  }

  get rateLimited(): boolean {
    return this.#rateLimited;
  }

  /**
   * ship = push + 開 PR。須人類逐項核准且綁當下 diff 雜湊；diff 改過即失效。
   * 回傳 ship 指令計畫（metadata），實際執行仍走 evidence-gate。
   */
  ship(id: string, approval: ShipApproval): { branch: string; worktree: string; action: "push_and_open_pr" } {
    const t = this.#must(id);
    if (t.status !== "awaiting_approval") throw new Error(`task not awaiting approval: ${id} (${t.status})`);
    if (approval.approverKind !== "human") throw new Error("ship approval must come from a human");
    if (approval.taskId !== id) throw new Error("approval is for a different task");
    if (approval.diffHash !== t.diffHash) throw new Error("diff changed since approval: re-approval required");
    t.status = "shipped";
    return { branch: t.branch, worktree: t.worktree, action: "push_and_open_pr" };
  }

  /** 合併永遠不在 agent 權限內；逐項核准也只授權 ship，不授權 merge。 */
  merge(_id: string): never {
    throw new Error("merge is never delegated to agents: human merges each PR");
  }

  /** 待人類逐項核准清單（awaiting_approval），附 diff 雜湊供綁定核准。 */
  approvalQueue(): Array<{ id: string; title: string; harness: Harness; branch: string; diffHash: string }> {
    return [...this.#tasks.values()]
      .filter((t) => t.status === "awaiting_approval")
      .map((t) => ({ id: t.id, title: t.title, harness: t.harness, branch: t.branch, diffHash: t.diffHash! }));
  }

  status(): Record<TaskStatus, number> {
    const counts: Record<TaskStatus, number> = {
      queued: 0, running: 0, awaiting_approval: 0, shipped: 0, failed: 0, blocked: 0,
    };
    for (const t of this.#tasks.values()) counts[t.status]++;
    return counts;
  }

  #must(id: string): TaskRecord {
    const t = this.#tasks.get(id);
    if (!t) throw new Error(`unknown task: ${id}`);
    return t;
  }
}
