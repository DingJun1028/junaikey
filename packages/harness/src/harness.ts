// JunAiKey harness — Sakana Code 對照模式（原生實作，未 vendoring 上游碼）
// 查證 2026-12-16：Sakana Code 核心引擎+CLI Apache-2.0；控制迴圈/工具/middleware/UI
// 可換外掛（WASM，wit/tool|middleware|engine）；system prompt 為內建 middleware 模板，
// 可讀可改寫。模型 Fugu Max v2 為 hosted API，非開源權重。
import { createHash } from "node:crypto";
import { Type, type Static } from "@sinclair/typebox";
import { Value } from "@sinclair/typebox/value";

export const PluginSlot = Type.Union([
  Type.Literal("engine"), Type.Literal("tools"),
  Type.Literal("middleware"), Type.Literal("ui"),
]);
export type PluginSlot = Static<typeof PluginSlot>;

export interface ToolCall { tool: string; args: Record<string, unknown>; }
export type MiddlewareResult =
  | { action: "allow"; call: ToolCall }
  | { action: "deny"; reason: string };
export interface Middleware {
  name: string;
  slot: "middleware";
  // 可攔截/改寫每個工具動作；回 deny 即 fail-closed 停止鏈
  beforeTool(call: ToolCall): MiddlewareResult | Promise<MiddlewareResult>;
}

// 證據閘門掛載點：與 @junaikey/evidence-gate verify() 相容的最小介面，
// 不硬相依；未掛載時高風險工具一律 deny（fail-closed）。
export interface EvidenceGateHook {
  verify(call: ToolCall): { decision: "ALLOW" | "DENY"; reason?: string };
}
const HIGH_RISK = new Set(["merge", "send", "delete", "publish", "pay", "login", "credential"]);

export class Harness {
  #middleware: Middleware[] = [];
  #gate?: EvidenceGateHook;
  #promptTemplate: string;
  #promptRevision = 1;

  constructor(opts: { systemPromptTemplate: string; gate?: EvidenceGateHook }) {
    this.#promptTemplate = opts.systemPromptTemplate;
    this.#gate = opts.gate;
  }

  // 可換 middleware：同名取代、順序即執行序；回傳被取代者（無則 undefined）
  use(mw: Middleware): Middleware | undefined {
    const i = this.#middleware.findIndex((m) => m.name === mw.name);
    if (i >= 0) { const old = this.#middleware[i]; this.#middleware[i] = mw; return old; }
    this.#middleware.push(mw); return undefined;
  }
  remove(name: string): boolean {
    const i = this.#middleware.findIndex((m) => m.name === name);
    if (i < 0) return false; this.#middleware.splice(i, 1); return true;
  }
  middlewareNames(): string[] { return this.#middleware.map((m) => m.name); }
  mountGate(gate: EvidenceGateHook): void { this.#gate = gate; }

  // system prompt 可讀可改寫：改寫升修訂、雜湊綁定，舊修訂不可冒充現行
  readSystemPrompt(): { template: string; revision: number; sha256: string } {
    return { template: this.#promptTemplate, revision: this.#promptRevision,
      sha256: createHash("sha256").update(this.#promptTemplate).digest("hex") };
  }
  rewriteSystemPrompt(template: string): { revision: number; sha256: string } {
    if (!template.trim()) throw new Error("system prompt template must not be empty");
    this.#promptTemplate = template; this.#promptRevision += 1;
    const { revision, sha256 } = this.readSystemPrompt(); return { revision, sha256 };
  }
  renderSystemPrompt(vars: Record<string, string>): string {
    return this.#promptTemplate.replace(/\{\{(\w+)\}\}/g, (_, k) => {
      if (!(k in vars)) throw new Error(`missing prompt variable: ${k}`);
      return vars[k];
    });
  }

  // 工具動作管線：middleware 鏈 → 證據閘門掛載點 → 放行
  async dispatch(call: ToolCall): Promise<MiddlewareResult> {
    if (!Value.Check(Type.Object({ tool: Type.String({ minLength: 1 }) }), call))
      return { action: "deny", reason: "invalid tool call" };
    let current = call;
    for (const mw of this.#middleware) {
      const r = await mw.beforeTool(current);
      if (r.action === "deny") return { action: "deny", reason: `${mw.name}: ${r.reason}` };
      current = r.call;
    }
    if (HIGH_RISK.has(current.tool)) {
      if (!this.#gate) return { action: "deny", reason: "evidence gate not mounted (fail-closed)" };
      const v = this.#gate.verify(current);
      if (v.decision !== "ALLOW") return { action: "deny", reason: `evidence-gate: ${v.reason ?? "DENY"}` };
    }
    return { action: "allow", call: current };
  }
}
