/**
 * JunAiKey · Peer Bridge（本機多 AI 交辦／跨廠互審）
 *
 * 模式來源：hwanyong/peer-bridge（MIT，零相依 npm 套件，查證 2026-12-17
 * 0.11.7）https://github.com/hwanyong/peer-bridge
 * 一個本機 daemon（pbridged，Unix socket／Windows Named Pipe＋
 * node:sqlite WAL）接起 Claude Code（cc）、Google Antigravity（agy）、
 * OpenAI Codex CLI（codex），沿用既有登入 headless 交辦工作、
 * cross-review 多輪互審、fanout-join 平行稽核、verifyArtifacts
 * 驗證產出檔真的在磁碟上；全域安裝自動裝 skill，不改
 * settings.json／hooks／.mcp.json，TUI 監看 0 LLM tokens。
 *
 * 本模組為 JunAiKey 原生實作：不 vendoring 上游碼、不全域安裝、
 * 不啟動 daemon、不 spawn 任何 CLI、不改 settings/hooks/.mcp.json、
 * 不假造其 JSON-RPC API。它只產出「計畫」（argv 陣列）與核准收據，
 * 真正執行由人類核准後在自己的終端進行。
 *
 * JunAiKey 邊界（比上游更嚴）：
 * - 交辦／互審／fanout 一律先提案、人類逐項核准（綁內容 SHA-256、
 *   單次消耗、1 小時逾期；批次與 agent 自核一律拒絕）。
 * - 沿用既有登入只登記 loginRef 名稱；密鑰值、token、cookie
 *   形狀的內容拒絕入冊／入提案，稽核只記雜湊。
 * - 互審必須跨廠（author 與 reviewer 不同 runtime）且作者不得
 *   自審自批；同廠互審不算打破 model monoculture。
 * - loop guard：maxHops 上限，交辦鏈不得無限轉手。
 * - 安裝計畫只呈現不執行；全域安裝與改設定檔仍須人類親手。
 * - 互審通過不是高風險動作核准：merge／send／delete／publish／
 *   pay／login／credential 仍須 DingJun 逐項核准。
 */
import { createHash } from "node:crypto";
import { Type, type Static } from "@sinclair/typebox";
import { TypeCompiler } from "@sinclair/typebox/compiler";

// ------------------------------------------------------------------ schemas

export const ActorSchema = Type.Object({
  id: Type.String({ minLength: 1 }),
  kind: Type.Union([Type.Literal("agent"), Type.Literal("human")]),
});
export type Actor = Static<typeof ActorSchema>;

export const RuntimeSchema = Type.Union([
  Type.Literal("cc"),
  Type.Literal("agy"),
  Type.Literal("codex"),
  Type.Literal("custom"),
]);
export type Runtime = Static<typeof RuntimeSchema>;

export const PeerSchema = Type.Object({
  runtime: RuntimeSchema,
  name: Type.String({ minLength: 1, pattern: "^[a-z0-9][a-z0-9-]*$" }),
  project: Type.String({ minLength: 1 }),
  origin: Type.Union([Type.Literal("spawned"), Type.Literal("attached")]),
  /** 只登記登入名稱（如 "claude-code-login"），永遠不是密鑰值。 */
  loginRef: Type.Optional(Type.String({ minLength: 1, maxLength: 80 })),
});
export type Peer = Static<typeof PeerSchema>;

export const DelegationKindSchema = Type.Union([
  Type.Literal("delegate"),
  Type.Literal("cross-review"),
  Type.Literal("fanout"),
]);
export type DelegationKind = Static<typeof DelegationKindSchema>;

const PeerCheck = TypeCompiler.Compile(PeerSchema);
const ActorCheck = TypeCompiler.Compile(ActorSchema);

const SECRET_PATTERNS: RegExp[] = [
  /\bsk-[A-Za-z0-9_-]{16,}\b/,
  /\bghp_[A-Za-z0-9]{20,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\b(api[_-]?key|access[_-]?token|password|cookie)\s*[:=]\s*\S+/i,
];

export function assertNoSecret(text: string, where: string): void {
  for (const re of SECRET_PATTERNS) {
    if (re.test(text)) {
      throw new Error(`suspected secret rejected in ${where}: register a loginRef name, never a value`);
    }
  }
}

export function peerAddress(peer: Peer): string {
  return `${peer.runtime}:${peer.name}`;
}

function hashOf(parts: string[]): string {
  return createHash("sha256").update(parts.join("|"), "utf8").digest("hex");
}

export interface DelegationProposal {
  id: string;
  kind: DelegationKind;
  project: string;
  prompt: string;
  author?: string;
  reviewer?: string;
  workers: string[];
  joiner?: string;
  artifacts: string[];
  requireArtifacts: boolean;
  rounds: number;
  hops: number;
  maxHops: number;
  proposedBy: string;
  contentHash: string;
  status: "pending" | "approved" | "dispatched" | "rejected";
  approvedBy?: string;
  approvedAt?: string;
  expiresAt?: string;
}

export interface Verdict {
  proposalId: string;
  reviewer: string;
  round: number;
  verdict: "APPROVED" | "CHANGES_REQUESTED";
  note?: string;
  at: string;
}

export interface AuditEntry {
  seq: number;
  action: string;
  subject: string;
  actorId: string;
  at: string;
  hash: string;
  prevHash: string;
}

const APPROVAL_TTL_MS = 60 * 60 * 1000;

export function createPeerBridge(now: () => Date = () => new Date()) {
  const peers = new Map<string, Peer>(); // key: project|runtime:name
  const proposals = new Map<string, DelegationProposal>();
  const verdicts: Verdict[] = [];
  const audit: AuditEntry[] = [];
  let seq = 0;

  function record(action: string, subject: string, actorId: string) {
    const prevHash = audit.length ? audit[audit.length - 1].hash : "0".repeat(64);
    const at = now().toISOString();
    const n = ++seq;
    const hash = hashOf([String(n), action, subject, actorId, at, prevHash]);
    audit.push({ seq: n, action, subject, actorId, at, hash, prevHash });
  }

  function key(project: string, address: string) {
    return `${project}|${address}`;
  }

  function registerPeer(peer: Peer): Peer {
    if (!PeerCheck.Check(peer)) throw new Error("invalid peer");
    if (peer.loginRef) assertNoSecret(peer.loginRef, "loginRef");
    const k = key(peer.project, peerAddress(peer));
    if (peers.has(k)) throw new Error(`peer exists in project: ${peerAddress(peer)}`);
    peers.set(k, structuredClone(peer));
    record("register", peerAddress(peer), peer.runtime);
    return structuredClone(peer);
  }

  function listPeers(project?: string): Peer[] {
    return [...peers.values()]
      .filter((p) => !project || p.project === project)
      .map((p) => structuredClone(p));
  }

  function resolve(project: string, address: string): Peer {
    const p = peers.get(key(project, address));
    if (!p) throw new Error(`unknown peer in project ${project}: ${address}`);
    return p;
  }

  function propose(input: {
    kind: DelegationKind;
    project: string;
    prompt: string;
    proposedBy: Actor;
    author?: string;
    reviewer?: string;
    workers?: string[];
    joiner?: string;
    artifacts?: string[];
    requireArtifacts?: boolean;
    rounds?: number;
    hops?: number;
    maxHops?: number;
  }): DelegationProposal {
    if (!ActorCheck.Check(input.proposedBy)) throw new Error("invalid proposer");
    assertNoSecret(input.prompt, "prompt");
    const maxHops = input.maxHops ?? 3;
    const hops = input.hops ?? 1;
    if (hops > maxHops) throw new Error(`loop guard: hops ${hops} exceeds maxHops ${maxHops}`);
    const rounds = input.rounds ?? 2;
    if (rounds < 1 || rounds > 5) throw new Error("rounds must be 1..5");
    const workers = input.workers ?? [];

    if (input.kind === "delegate") {
      if (!input.author) throw new Error("delegate requires author (target peer)");
      resolve(input.project, input.author);
    } else if (input.kind === "cross-review") {
      if (!input.author || !input.reviewer) throw new Error("cross-review requires author and reviewer");
      const a = resolve(input.project, input.author);
      const r = resolve(input.project, input.reviewer);
      if (input.author === input.reviewer) throw new Error("author cannot review own work");
      if (a.runtime === r.runtime) {
        throw new Error("cross-review must cross vendors: same runtime does not break model monoculture");
      }
    } else {
      if (workers.length < 2) throw new Error("fanout requires at least 2 workers");
      if (new Set(workers).size !== workers.length) throw new Error("fanout workers must be distinct");
      workers.forEach((w) => resolve(input.project, w));
      if (input.joiner) resolve(input.project, input.joiner);
    }

    const artifacts = input.artifacts ?? [];
    artifacts.forEach((a) => assertNoSecret(a, "artifact path"));
    const id = `pb-${proposals.size + 1}`;
    const contentHash = hashOf([
      input.kind, input.project, input.prompt, input.author ?? "", input.reviewer ?? "",
      workers.join(","), input.joiner ?? "", artifacts.join(","), String(rounds),
    ]);
    const proposal: DelegationProposal = {
      id,
      kind: input.kind,
      project: input.project,
      prompt: input.prompt,
      ...(input.author ? { author: input.author } : {}),
      ...(input.reviewer ? { reviewer: input.reviewer } : {}),
      workers,
      ...(input.joiner ? { joiner: input.joiner } : {}),
      artifacts,
      requireArtifacts: input.requireArtifacts ?? artifacts.length > 0,
      rounds,
      hops,
      maxHops,
      proposedBy: input.proposedBy.id,
      contentHash,
      status: "pending",
    };
    proposals.set(id, proposal);
    record("propose", id, input.proposedBy.id);
    return structuredClone(proposal);
  }

  function approve(id: string, input: { approver: Actor }): DelegationProposal {
    if (typeof id !== "string") throw new Error("approval is per-item: batch approval is rejected");
    if (input.approver.kind !== "human") throw new Error("only a human can approve delegation");
    const p = proposals.get(id);
    if (!p) throw new Error(`unknown proposal: ${id}`);
    if (p.status !== "pending") throw new Error(`proposal not pending: ${p.status}`);
    p.status = "approved";
    p.approvedBy = input.approver.id;
    p.approvedAt = now().toISOString();
    p.expiresAt = new Date(now().getTime() + APPROVAL_TTL_MS).toISOString();
    record("approve", id, input.approver.id);
    return structuredClone(p);
  }

  function reject(id: string, input: { approver: Actor }): DelegationProposal {
    if (input.approver.kind !== "human") throw new Error("only a human can reject delegation");
    const p = proposals.get(id);
    if (!p) throw new Error(`unknown proposal: ${id}`);
    p.status = "rejected";
    record("reject", id, input.approver.id);
    return structuredClone(p);
  }

  /**
   * 核准後才產出執行計畫（argv，不執行）；核准單次消耗、逾期失效。
   * argv 對應上游公開 CLI：task delegate／workflow cross-review／fanout。
   */
  function dispatchPlan(id: string): { argv: string[]; note: string } {
    const p = proposals.get(id);
    if (!p) throw new Error(`unknown proposal: ${id}`);
    if (p.status !== "approved") throw new Error(`dispatch requires human approval first: ${p.status}`);
    if (p.expiresAt && now().getTime() > Date.parse(p.expiresAt)) {
      throw new Error("approval expired: re-propose and re-approve per item");
    }
    let argv: string[];
    if (p.kind === "delegate") {
      argv = ["pbridge", "task", "delegate", p.author!, p.prompt, "--wait"];
      for (const a of p.artifacts) argv.push("--artifact", a);
      if (p.requireArtifacts) argv.push("--require-artifacts");
    } else if (p.kind === "cross-review") {
      argv = [
        "pbridge", "workflow", "cross-review",
        "--author", p.author!, "--reviewer", p.reviewer!,
        "--prompt", p.prompt, "--rounds", String(p.rounds),
      ];
    } else {
      argv = ["pbridge", "workflow", "fanout", "--workers", p.workers.join(","), "--prompt", p.prompt];
      if (p.joiner) argv.push("--join", p.joiner);
    }
    p.status = "dispatched";
    record("dispatch-plan", id, p.approvedBy ?? "human");
    return {
      argv,
      note: "plan only: nothing was spawned; a human runs this in their own terminal under existing CLI logins",
    };
  }

  /** 互審裁決：只有指定 reviewer 可下，作者自批拒絕；輪次不得超上限。 */
  function recordVerdict(input: {
    proposalId: string;
    reviewer: string;
    round: number;
    verdict: Verdict["verdict"];
    note?: string;
  }): Verdict {
    const p = proposals.get(input.proposalId);
    if (!p) throw new Error(`unknown proposal: ${input.proposalId}`);
    if (p.kind !== "cross-review") throw new Error("verdicts belong to cross-review proposals");
    if (input.reviewer === p.author) throw new Error("author cannot approve own work");
    if (input.reviewer !== p.reviewer) throw new Error(`only designated reviewer ${p.reviewer} can verdict`);
    if (input.round < 1 || input.round > p.rounds) throw new Error(`round must be 1..${p.rounds}`);
    if (input.note) assertNoSecret(input.note, "verdict note");
    const v: Verdict = { ...input, at: now().toISOString() };
    verdicts.push(v);
    record("verdict", input.proposalId, input.reviewer);
    return structuredClone(v);
  }

  function reviewOutcome(proposalId: string): { approved: boolean; roundsUsed: number } {
    const list = verdicts.filter((v) => v.proposalId === proposalId);
    return {
      approved: list.some((v) => v.verdict === "APPROVED"),
      roundsUsed: list.length ? Math.max(...list.map((v) => v.round)) : 0,
    };
  }

  /** verifyArtifacts：呼叫端觀察到的磁碟檔案清單 vs 預期產出。 */
  function verifyArtifacts(proposalId: string, observedPaths: string[]): { ok: boolean; missing: string[] } {
    const p = proposals.get(proposalId);
    if (!p) throw new Error(`unknown proposal: ${proposalId}`);
    const missing = p.artifacts.filter((a) => !observedPaths.includes(a));
    return { ok: missing.length === 0, missing };
  }

  /**
   * 安裝計畫只呈現不執行：全域安裝會寫 skill 到各 CLI 目錄，
   * 須人類親手；本模組不改 settings.json／hooks／.mcp.json。
   */
  function installPlan(): { argv: string[]; touches: string[]; note: string } {
    return {
      argv: ["npm", "install", "-g", "peer-bridge", "--allow-scripts=peer-bridge"],
      touches: ["~/.agents/skills", "~/.claude/skills", "~/.codex/skills (when present)"],
      note: "plan only: global install is a human action; upstream states it does not edit settings.json, hooks, or .mcp.json",
    };
  }

  function verifyAudit(): boolean {
    let prev = "0".repeat(64);
    for (const e of audit) {
      if (e.prevHash !== prev) return false;
      if (e.hash !== hashOf([String(e.seq), e.action, e.subject, e.actorId, e.at, e.prevHash])) return false;
      prev = e.hash;
    }
    return true;
  }

  return {
    registerPeer,
    listPeers,
    propose,
    approve,
    reject,
    dispatchPlan,
    recordVerdict,
    reviewOutcome,
    verifyArtifacts,
    installPlan,
    verifyAudit,
    getProposal: (id: string) => {
      const p = proposals.get(id);
      if (!p) throw new Error(`unknown proposal: ${id}`);
      return structuredClone(p);
    },
    audit: () => structuredClone(audit),
  };
}

export type PeerBridge = ReturnType<typeof createPeerBridge>;

export const peerBridgeTools = [
  { name: "peer_bridge_register", humanOnly: false, note: "登記 peer 與 loginRef 名稱，不觸密鑰值" },
  { name: "peer_bridge_propose", humanOnly: false, note: "交辦/互審/fanout 提案，跨廠與 loop guard 檢查" },
  { name: "peer_bridge_approve", humanOnly: true, note: "逐項人類核准，綁雜湊、單次、1 小時逾期" },
  { name: "peer_bridge_dispatch_plan", humanOnly: false, note: "核准後產 argv 計畫，不 spawn" },
  { name: "peer_bridge_verdict", humanOnly: false, note: "指定 reviewer 裁決，作者自批拒絕" },
  { name: "peer_bridge_verify_artifacts", humanOnly: false, note: "預期產出 vs 觀察清單" },
] as const;
