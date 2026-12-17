/**
 * JunAiKey · Hydra 多 agent 網頁研究協調（2026-12-17）
 *
 * DingJun 對 Feed「Perplexity Hydra 1 Flash」說「加入」：借用其
 * peer 協調模式，原生實作進 JunAiKey，未下載權重、未執行上游
 * harness/shell、未 vendoring 上游碼、未假造 API。
 *
 * 查證（官方 Hugging Face model card，2026-12-17）：
 * - perplexity-ai/hydra-1-flash：321B MoE（288 experts、每 token
 *   8 active），由 GLM-5.3-Flash 以非同步 RL 後訓練，單/多 agent
 *   網頁研究；權重 merged FP8-GPTQ、MIT 授權。
 * - peers 共享同一 policy weights，執行 web search 與 JavaScript
 *   sandbox 程式，經 shared message board 非同步協調。
 * - 官方 quickstart：Rust harness（perplexityai/hydra）提供 JS
 *   Code Mode、共享訊息板、OpenAI-compatible inference；
 *   `hydra chat --model perplexity/hydra-1-flash --peers 4
 *   --allow-shell`。
 *
 * JunAiKey 邊界對照（正典，優先於上游預設）：
 * - `--allow-shell` 是風險面：本模組 shell 預設拒絕，session 層
 *   旗標永遠不夠；shell 逐項人類核准＋exact「GO」＋SHA-256 綁定
 *   單次消耗才放行，且本模組本身不執行任何 shell（executor 注入）。
 * - 搜尋/JS 程式執行走提案→人類逐項核准（AI 自核 fail-closed、
 *   1 小時逾期、hash 綁 action+params）；核准不是批次授權。
 * - 共享訊息板：僅已登記 peer 可貼；疑似密鑰值拒絕入板（密鑰只進
 *   Secure Vault/環境變數，不入聊、不入板）；finding 須附 https
 *   證據引用（evidence 先行），synthesis 引用須為板上證據子集。
 * - 稽核只記動作/雜湊/計數，不記內容值。TypeBox，不用 Zod。
 * - 未實際連 Hydra 模型/harness/API，明說未驗證；PERPLEXITY_API_KEY
 *   等密鑰若未來要用，由 DingJun 建置並經環境注入，永不入聊。
 */
import { createHash, randomUUID } from "node:crypto";
import { Type, type Static } from "@sinclair/typebox";

export const HYDRA_FACTS = {
  model: "perplexity/hydra-1-flash",
  weightsRepo: "perplexity-ai/hydra-1-flash",
  source: "https://huggingface.co/perplexity-ai/hydra-1-flash",
  paramsB: 321,
  architecture: "MoE, 288 experts/layer, 8 active/token",
  baseModel: "zai-org/GLM-5.3-Flash",
  weightsFormat: "merged FP8-GPTQ",
  weightsLicense: "MIT",
  harness: "github.com/perplexityai/hydra",
  coordination: "shared message board, asynchronous peers",
  quickstartPeers: 4,
  quickstartAllowShell: true, // 上游範例；JunAiKey 預設拒絕，見下
  verifiedAt: "2026-12-17",
} as const;

export const ToolKindSchema = Type.Union([
  Type.Literal("web-search"),
  Type.Literal("js-sandbox"),
  Type.Literal("shell"),
]);
export type ToolKind = Static<typeof ToolKindSchema>;

export const MessageKindSchema = Type.Union([
  Type.Literal("plan"),
  Type.Literal("finding"),
  Type.Literal("challenge"),
  Type.Literal("synthesis"),
]);
export type MessageKind = Static<typeof MessageKindSchema>;

const SECRET_RE =
  /(sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:api[_-]?key|password|secret|token)\s*[:=]\s*\S{8,})/i;

export function assertNoSecret(value: unknown, path = "$"): void {
  if (typeof value === "string") {
    if (SECRET_RE.test(value)) throw new Error(`疑似密鑰值拒絕入板/提案: ${path}`);
    return;
  }
  if (Array.isArray(value)) return value.forEach((v, i) => assertNoSecret(v, `${path}[${i}]`));
  if (value && typeof value === "object")
    for (const [k, v] of Object.entries(value)) {
      if (/^(api[_-]?key|password|secret|token|credential)$/i.test(k))
        throw new Error(`禁止欄位拒絕: ${path}.${k}`);
      assertNoSecret(v, `${path}.${k}`);
    }
}

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const actionHash = (kind: string, params: unknown) =>
  sha256(JSON.stringify({ kind, params }));

export interface Peer { id: string; role: string }
export interface BoardMessage {
  id: string; peerId: string; kind: MessageKind; content: string;
  citations: string[]; hash: string; at: number;
}
export interface ToolProposal {
  id: string; peerId: string; kind: ToolKind; params: Record<string, unknown>;
  hash: string; status: "pending" | "approved" | "rejected" | "consumed";
  createdAt: number; expiresAt: number; approvedBy?: string;
}
export interface AuditEntry { action: string; hash: string; at: number }

export interface SessionOptions {
  question: string;
  peerCount?: number; // 預設 4（對照官方 quickstart），1–16
  allowShell?: boolean; // 僅登記意圖；永遠不足以放行 shell
  now?: () => number;
}

export class HydraResearchSession {
  readonly question: string;
  readonly peers: Peer[];
  readonly shellIntent: boolean;
  readonly board: BoardMessage[] = [];
  readonly proposals = new Map<string, ToolProposal>();
  readonly audit: AuditEntry[] = [];
  private claimed = new Map<string, string>(); // taskId -> peerId
  private now: () => number;

  constructor(opts: SessionOptions) {
    if (!opts.question?.trim()) throw new Error("question 必填");
    assertNoSecret(opts.question);
    const n = opts.peerCount ?? HYDRA_FACTS.quickstartPeers;
    if (!Number.isInteger(n) || n < 1 || n > 16) throw new Error("peerCount 須 1–16");
    this.question = opts.question;
    this.shellIntent = opts.allowShell === true;
    this.now = opts.now ?? Date.now;
    const roles = ["搜尋", "查證", "反例挑戰", "綜整"];
    this.peers = Array.from({ length: n }, (_, i) => ({
      id: `peer-${i + 1}`, role: roles[i % roles.length],
    }));
    this.log("session-created", actionHash("session", { q: this.question, n }));
  }

  private log(action: string, hash: string) {
    this.audit.push({ action, hash, at: this.now() });
  }
  private peer(id: string): Peer {
    const p = this.peers.find((x) => x.id === id);
    if (!p) throw new Error(`未登記 peer 拒絕: ${id}`);
    return p;
  }

  /** 子問題 round-robin 分派（確定性，可重現）。 */
  assign(subquestions: string[]): Record<string, string[]> {
    if (!subquestions.length) throw new Error("subquestions 不可空");
    const out: Record<string, string[]> = Object.fromEntries(this.peers.map((p) => [p.id, []]));
    subquestions.forEach((q, i) => { assertNoSecret(q); out[this.peers[i % this.peers.length].id].push(q); });
    return out;
  }

  /** 非同步協調：任務認領，同一任務僅一 peer，防重工。 */
  claim(taskId: string, peerId: string): boolean {
    this.peer(peerId);
    const holder = this.claimed.get(taskId);
    if (holder && holder !== peerId) return false;
    this.claimed.set(taskId, peerId);
    return true;
  }

  post(peerId: string, kind: MessageKind, content: string, citations: string[] = []): BoardMessage {
    this.peer(peerId);
    if (!content.trim()) throw new Error("content 不可空");
    assertNoSecret(content);
    for (const c of citations)
      if (!/^https:\/\/\S+$/.test(c)) throw new Error(`證據引用須 https URL: ${c}`);
    if (kind === "finding" && citations.length === 0)
      throw new Error("finding 須附證據引用（evidence 先行）");
    if (kind === "synthesis") {
      const known = new Set(this.board.flatMap((m) => m.citations));
      if (!citations.length || citations.some((c) => !known.has(c)))
        throw new Error("synthesis 引用須為板上既有證據子集");
    }
    const hash = sha256(JSON.stringify({ peerId, kind, content, citations }));
    const dup = this.board.find((m) => m.hash === hash);
    if (dup) return dup; // 冪等去重
    const msg: BoardMessage = {
      id: randomUUID(), peerId, kind, content, citations: [...citations], hash, at: this.now(),
    };
    this.board.push(msg);
    this.log("board-post", hash);
    return msg;
  }

  read(since = 0): BoardMessage[] { return this.board.filter((m) => m.at >= since); }

  /**
   * 工具提案：搜尋/JS/shell 一律先提案。shell 即使 session 登記
   * allowShell 意圖也只是 pending，預設拒絕執行。
   */
  proposeTool(peerId: string, kind: ToolKind, params: Record<string, unknown>): ToolProposal {
    this.peer(peerId);
    assertNoSecret(params);
    const hash = actionHash(kind, params);
    for (const p of this.proposals.values())
      if (p.hash === hash && p.status === "pending") return p;
    const t = this.now();
    const proposal: ToolProposal = {
      id: randomUUID(), peerId, kind, params, hash,
      status: "pending", createdAt: t, expiresAt: t + 3600_000,
    };
    this.proposals.set(proposal.id, proposal);
    this.log("tool-proposed", hash);
    return proposal;
  }

  /**
   * 人類逐項核准。approver 須為 "human"（AI/peer 自核 fail-closed）；
   * shell 另須 exact「GO」（對照 go-gate：大小寫敏感、全字串相等）。
   */
  approveTool(id: string, opts: { approver: string; decision: "approve" | "reject"; go?: string }): ToolProposal {
    const p = this.proposals.get(id);
    if (!p) throw new Error("提案不存在");
    if (opts.approver !== "human") throw new Error("AI 自核拒絕：須人類逐項核准");
    if (p.status !== "pending") throw new Error(`提案非 pending: ${p.status}`);
    if (this.now() > p.expiresAt) throw new Error("提案逾期失效");
    if (opts.decision === "approve" && p.kind === "shell" && opts.go !== "GO")
      throw new Error("shell 高風險：逐項核准外另須 exact GO");
    p.status = opts.decision === "approve" ? "approved" : "rejected";
    p.approvedBy = "human";
    this.log(`tool-${p.status}`, p.hash);
    return p;
  }

  /**
   * 執行已核准提案：hash 須與核准時一致、單次消耗、未逾期。
   * executor 由呼叫端注入；本模組不內建搜尋/程式/shell 執行。
   */
  async executeTool<T>(
    id: string,
    params: Record<string, unknown>,
    executor: (kind: ToolKind, params: Record<string, unknown>) => Promise<T>,
  ): Promise<T> {
    const p = this.proposals.get(id);
    if (!p) throw new Error("提案不存在");
    if (p.status !== "approved")
      throw new Error(`未核准拒絕執行（shell 預設拒絕）: ${p.status}`);
    if (this.now() > p.expiresAt) throw new Error("核准逾期失效");
    if (actionHash(p.kind, params) !== p.hash) throw new Error("params 與核准 hash 不符");
    p.status = "consumed";
    this.log("tool-executed", p.hash);
    return executor(p.kind, params);
  }

  /**
   * 產生上游 harness 指令「計畫」（不執行）。預設不帶 --allow-shell；
   * 帶入須已有已核准 shell 提案 id，否則拒絕產生。
   */
  planHarnessCommand(opts: { allowShellProposalId?: string } = {}): string[] {
    const argv = ["hydra", "chat", "--model", HYDRA_FACTS.model, "--peers", String(this.peers.length)];
    if (opts.allowShellProposalId) {
      const p = this.proposals.get(opts.allowShellProposalId);
      if (!p || p.kind !== "shell" || p.status !== "approved")
        throw new Error("--allow-shell 須已核准 shell 提案，預設拒絕");
      argv.push("--allow-shell");
    }
    return argv;
  }

  /** 邊界對照表（供報告/文件，非授權）。 */
  boundaryReport() {
    return {
      upstream: "quickstart 含 --allow-shell；peers 直接搜尋/跑 JS sandbox",
      junaikey: [
        "shell 預設拒絕：逐項人類核准＋exact GO＋hash 綁定單次",
        "搜尋/JS：提案→人類逐項核准，AI 自核 fail-closed、1 小時逾期",
        "訊息板：finding 附 https 證據、synthesis 引用板上證據子集",
        "密鑰不入板/不入聊；稽核只記雜湊",
        "本模組不執行 shell/不連 Hydra API，未驗證明說",
      ],
      shellIntentRegistered: this.shellIntent,
      peers: this.peers.length,
      boardMessages: this.board.length,
    };
  }
}
