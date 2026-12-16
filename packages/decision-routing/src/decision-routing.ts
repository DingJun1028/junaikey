/**
 * JunAiKey · Gemini Decision 2 機率分流模組
 *
 * 查證（2026-12-17）：Google 2026-12-15 發布 Gemini Decision 2
 * （model id `gemini-decision-2`），經 Google AI Studio 的 Gemini
 * Decisions API（v1beta）提供，Gemini for business 為 public preview。
 * 決策模型不生成文字：同一份 shared input（text/image/audio/video/PDF）
 * 加固定問題，一次回傳每個選項的機率，output tokens 恆為 0。
 * 價格 $0.10/1M input tokens、output $0，shared input 每請求只計費一次
 * （問題越多越划算）；AI Studio 有 no-cost tier 供 prototyping
 * （免費層資料可能用於改進 Google 產品，付費層不會——敏感輸入走付費層）。
 * 官方：https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-decision-2/
 *
 * 三種問題型（Decisions API 文件）：
 * - noul（yes/no）：回 noul = P(yes) 與 confidence = max(p, 1-p)；
 *   Decision 2 機率全域 0–1（Decision 1 為 0.01–0.99）。
 * - choice：2–255 個選項，回 choice + 每選項 probabilities（和為 1）+ confidence。
 * - score：2–255 個有序 rubric levels，回機率加權 score + probabilities + legend；
 *   Decision 2 的 score confidence 改為 spread-aware（與 Decision 1 不同）。
 * 限制：context 262,144 tokens（input + 全部問題共用）、每請求 1–1,000 題、
 * 問題 key `[A-Za-z0-9_-]{1,64}`、choice 選項 key ≤128 字元；
 * 不支援 context caching / Batch / Flex / Priority（重送同一 input 全額計費）。
 * REST：POST https://generativelanguage.googleapis.com/v1beta/decisions
 * header `x-goog-api-key`，body {model, input, questions}；SDK 需 google-genai ≥3.2 且 pin v1beta。
 *
 * 重要遷移陷阱：Decision 2 不是 drop-in swap——機率全域與 score confidence
 * 定義都變了，Decision 1 調好的閾值必須用自家標籤流量重校準。
 * 本模組把這條做進架構：閾值帶 calibratedFor，模型不符一律 escalate，
 * 不拿舊閾值默默放行。
 *
 * JunAiKey 分流原則：機率只做分流判斷層（工具呼叫選擇、核准前篩、
 * 模型分流），不取代證據閘門與人類逐項核准——高風險動作
 * （merge/send/delete/publish/pay/login/credential）無論機率多高一律 human。
 * 無金鑰 → 明示降級（frontier/human），不靜默假裝已判斷。
 * 金鑰只讀 options / env GEMINI_API_KEY，永不記錄、不回顯。
 */
import { Type, type Static } from "@sinclair/typebox";

export const DECISION_MODEL = "gemini-decision-2";
export const DECISION_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/decisions";
export const DECISION_INPUT_USD_PER_1M = 0.1;
export const DECISION_CONTEXT_TOKENS = 262_144;
export const DECISION_MAX_QUESTIONS = 1_000;
export const DECISION_MAX_OPTIONS = 255;

export const HIGH_RISK_ACTIONS = [
  "merge",
  "send",
  "delete",
  "publish",
  "pay",
  "login",
  "credential",
] as const;
export type HighRiskAction = (typeof HIGH_RISK_ACTIONS)[number];

export function isHighRisk(action: string): action is HighRiskAction {
  return (HIGH_RISK_ACTIONS as readonly string[]).includes(action);
}

/** 成本估算：只計 input，shared input 每請求一次；output 恆 $0。 */
export function estimateCostUsd(inputTokens: number): number {
  if (!Number.isFinite(inputTokens) || inputTokens < 0) {
    throw new DecisionConfigError("inputTokens 須為非負有限數");
  }
  return (inputTokens / 1_000_000) * DECISION_INPUT_USD_PER_1M;
}

// ---- 問題定義（TypeBox，不用 Zod）----

export const NoulQuestionSchema = Type.Object({
  type: Type.Literal("noul"),
  instructions: Type.String({ minLength: 1 }),
  criteria: Type.Optional(
    Type.Object({
      true_description: Type.Optional(Type.String()),
      false_description: Type.Optional(Type.String()),
    }),
  ),
});
export const ChoiceQuestionSchema = Type.Object({
  type: Type.Literal("choice"),
  instructions: Type.String({ minLength: 1 }),
  criteria: Type.Record(Type.String(), Type.String()),
});
export const ScoreQuestionSchema = Type.Object({
  type: Type.Literal("score"),
  instructions: Type.String({ minLength: 1 }),
  criteria: Type.Array(Type.String({ minLength: 1 })),
});
export const DecisionQuestionSchema = Type.Union([
  NoulQuestionSchema,
  ChoiceQuestionSchema,
  ScoreQuestionSchema,
]);
export type DecisionQuestion = Static<typeof DecisionQuestionSchema>;
export type DecisionQuestions = Record<string, DecisionQuestion>;

export class DecisionConfigError extends Error {}
export class DecisionError extends Error {
  readonly status: number;
  readonly body: unknown;
  constructor(status: number, body?: unknown) {
    super(
      `Decisions API ${status}${
        status === 401 || status === 403
          ? ": missing/invalid GEMINI_API_KEY"
          : status === 429
            ? ": rate limited（停，不要重試轟炸）"
            : ""
      }`,
    );
    this.name = "DecisionError";
    this.status = status;
    this.body = body;
  }
}

const QUESTION_KEY = /^[A-Za-z0-9_-]{1,64}$/;

/** 送出前本機驗證（fail-closed）：違反 API 限制直接拒絕，不浪費請求。 */
export function validateQuestions(questions: DecisionQuestions): void {
  const keys = Object.keys(questions);
  if (keys.length < 1 || keys.length > DECISION_MAX_QUESTIONS) {
    throw new DecisionConfigError(`questions 須為 1–${DECISION_MAX_QUESTIONS} 題，收到 ${keys.length}`);
  }
  for (const key of keys) {
    if (!QUESTION_KEY.test(key)) {
      throw new DecisionConfigError(`question key 不合法（[A-Za-z0-9_-]{1,64}）：${key}`);
    }
    const q = questions[key];
    if (!q.instructions?.trim()) {
      throw new DecisionConfigError(`question ${key} instructions 不可為空（模型看不到 key，問題要寫全）`);
    }
    if (q.type === "choice") {
      const opts = Object.keys(q.criteria ?? {});
      if (opts.length < 2 || opts.length > DECISION_MAX_OPTIONS) {
        throw new DecisionConfigError(`choice ${key} 選項須為 2–${DECISION_MAX_OPTIONS}，收到 ${opts.length}`);
      }
      for (const opt of opts) {
        if (opt.length > 128) throw new DecisionConfigError(`choice ${key} 選項 key 超過 128 字元：${opt}`);
      }
    }
    if (q.type === "score") {
      const levels = q.criteria ?? [];
      if (levels.length < 2 || levels.length > DECISION_MAX_OPTIONS) {
        throw new DecisionConfigError(`score ${key} levels 須為 2–${DECISION_MAX_OPTIONS}，收到 ${levels.length}`);
      }
      if (levels.some((l) => !l.trim())) {
        throw new DecisionConfigError(`score ${key} levels 不可有空字串`);
      }
    }
  }
}

// ---- 答案與分流 ----

export interface NoulAnswer {
  noul: number;
  confidence: number;
}
export interface ChoiceAnswer {
  choice: string;
  probabilities: Record<string, number>;
  confidence: number;
}
export interface ScoreAnswer {
  score: number;
  probabilities: Record<string, number>;
  legend?: Record<string, string>;
  confidence: number;
}
export type DecisionAnswer = NoulAnswer | ChoiceAnswer | ScoreAnswer;

function assertProbability(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 1) {
    throw new DecisionConfigError(`${label} 機率須在 0–1，收到 ${value}`);
  }
}

/** 閾值必須標明為哪個模型校準；Decision 1 的閾值不可直接套 Decision 2。 */
export interface Thresholds {
  calibratedFor: string;
  /** noul：p >= accept 判 yes */
  accept: number;
  /** noul：p <= reject 判 no；accept/reject 之間 escalate */
  reject: number;
  /** choice：top 機率下限 */
  minConfidence: number;
  /** choice：top 與次名機率差下限（太接近代表分不出來） */
  minMargin: number;
}

export const DEFAULT_THRESHOLDS: Thresholds = {
  calibratedFor: DECISION_MODEL,
  accept: 0.8,
  reject: 0.2,
  minConfidence: 0.7,
  minMargin: 0.15,
};

export type Route = "act" | "escalate" | "human";
export interface RouteVerdict {
  route: Route;
  reason:
    | "confident_yes"
    | "confident_no"
    | "uncertain_band"
    | "confident_choice"
    | "low_confidence"
    | "low_margin"
    | "high_risk_human"
    | "thresholds_not_calibrated"
    | "missing_api_key";
  detail?: string;
}

function calibrationGuard(t: Thresholds): RouteVerdict | null {
  if (t.calibratedFor !== DECISION_MODEL) {
    return {
      route: "escalate",
      reason: "thresholds_not_calibrated",
      detail: `閾值為 ${t.calibratedFor} 校準，${DECISION_MODEL} 機率全域/confidence 定義已變，須以自家標籤流量重校準後才可自動分流`,
    };
  }
  return null;
}

/** noul 三區閘門：confident yes/no 直接分流，不確定帶 escalate（frontier/人類）。 */
export function routeNoul(
  answer: NoulAnswer,
  opts: { thresholds?: Thresholds; action?: string } = {},
): RouteVerdict {
  assertProbability(answer.noul, "noul");
  if (opts.action && isHighRisk(opts.action)) {
    return { route: "human", reason: "high_risk_human", detail: `${opts.action} 屬高風險，機率再高也要人類逐項核准` };
  }
  const t = opts.thresholds ?? DEFAULT_THRESHOLDS;
  const guard = calibrationGuard(t);
  if (guard) return guard;
  if (answer.noul >= t.accept) return { route: "act", reason: "confident_yes", detail: `p=${answer.noul}` };
  if (answer.noul <= t.reject) return { route: "act", reason: "confident_no", detail: `p=${answer.noul}` };
  return { route: "escalate", reason: "uncertain_band", detail: `p=${answer.noul} 落在 ${t.reject}–${t.accept} 不確定帶` };
}

/** choice 工具呼叫分流：top 機率與 margin 都要過門檻，否則 escalate。 */
export function routeChoice(
  answer: ChoiceAnswer,
  opts: { thresholds?: Thresholds; action?: string } = {},
): RouteVerdict & { choice?: string } {
  const probs = Object.entries(answer.probabilities ?? {}).sort((a, b) => b[1] - a[1]);
  if (probs.length < 2) throw new DecisionConfigError("choice probabilities 至少 2 個選項");
  for (const [k, v] of probs) assertProbability(v, `choice ${k}`);
  const sum = probs.reduce((s, [, v]) => s + v, 0);
  if (Math.abs(sum - 1) > 0.02) {
    throw new DecisionConfigError(`choice probabilities 和應約為 1，收到 ${sum}`);
  }
  if (opts.action && isHighRisk(opts.action)) {
    return { route: "human", reason: "high_risk_human", choice: answer.choice, detail: `${opts.action} 屬高風險，機率再高也要人類逐項核准` };
  }
  const t = opts.thresholds ?? DEFAULT_THRESHOLDS;
  const guard = calibrationGuard(t);
  if (guard) return { ...guard, choice: answer.choice };
  const [topKey, topP] = probs[0];
  const margin = topP - probs[1][1];
  if (topP < t.minConfidence) {
    return { route: "escalate", reason: "low_confidence", choice: topKey, detail: `top=${topKey} p=${topP} < ${t.minConfidence}` };
  }
  if (margin < t.minMargin) {
    return { route: "escalate", reason: "low_margin", choice: topKey, detail: `margin=${margin.toFixed(3)} < ${t.minMargin}，前兩名太接近` };
  }
  return { route: "act", reason: "confident_choice", choice: topKey, detail: `top=${topKey} p=${topP} margin=${margin.toFixed(3)}` };
}

/**
 * 以自家標籤樣本校準 noul 閾值（Decision 2 遷移必做）：
 * grid search accept/reject 對稱帶，取 accuracy 最高、escalate 率最低者。
 * 樣本不足（<20）拒絕校準——小樣本調出的閾值不可信。
 */
export function calibrateNoulThresholds(
  samples: { p: number; label: boolean }[],
  opts: { minSamples?: number } = {},
): Thresholds & { samples: number; accuracy: number; escalateRate: number } {
  const min = opts.minSamples ?? 20;
  if (samples.length < min) {
    throw new DecisionConfigError(`校準樣本不足：${samples.length} < ${min}，先累積標籤流量再調閾值`);
  }
  for (const s of samples) assertProbability(s.p, "sample p");
  let best: { accept: number; accuracy: number; escalateRate: number } | null = null;
  for (let accept = 0.55; accept <= 0.951; accept += 0.05) {
    const reject = 1 - accept;
    let correct = 0;
    let decided = 0;
    for (const s of samples) {
      if (s.p >= accept) {
        decided++;
        if (s.label) correct++;
      } else if (s.p <= reject) {
        decided++;
        if (!s.label) correct++;
      }
    }
    const accuracy = decided ? correct / decided : 0;
    const escalateRate = 1 - decided / samples.length;
    if (
      !best ||
      accuracy > best.accuracy ||
      (accuracy === best.accuracy && escalateRate < best.escalateRate)
    ) {
      best = { accept: Math.round(accept * 100) / 100, accuracy, escalateRate };
    }
  }
  const b = best!;
  return {
    calibratedFor: DECISION_MODEL,
    accept: b.accept,
    reject: Math.round((1 - b.accept) * 100) / 100,
    minConfidence: DEFAULT_THRESHOLDS.minConfidence,
    minMargin: DEFAULT_THRESHOLDS.minMargin,
    samples: samples.length,
    accuracy: b.accuracy,
    escalateRate: b.escalateRate,
  };
}

// ---- Client ----

export interface DecisionClientOptions {
  apiKey?: string;
  endpoint?: string;
  fetch?: typeof fetch;
  /** 敏感輸入須走付費層；免費層資料可能用於改進 Google 產品。預設 false 只作標記，不自動切換帳務。 */
  paidTier?: boolean;
}

export class DecisionClient {
  readonly hasApiKey: boolean;
  readonly paidTier: boolean;
  private readonly apiKey?: string;
  private readonly endpoint: string;
  private readonly fetchFn: typeof fetch;

  constructor(opts: DecisionClientOptions = {}) {
    this.apiKey = opts.apiKey ?? process.env.GEMINI_API_KEY;
    this.hasApiKey = Boolean(this.apiKey);
    this.paidTier = opts.paidTier ?? false;
    this.endpoint = opts.endpoint ?? DECISION_ENDPOINT;
    if (!this.endpoint.startsWith("https://") && !this.endpoint.startsWith("http://localhost")) {
      throw new DecisionConfigError(`endpoint must be https: ${this.endpoint}`);
    }
    if (!this.endpoint.includes("/v1beta/")) {
      throw new DecisionConfigError("Decisions API 只在 v1beta，endpoint 須含 /v1beta/（SDK 預設 v1 會打錯）");
    }
    this.fetchFn = opts.fetch ?? fetch;
  }

  /** 無金鑰時的降級裁決：明示 escalate，不假裝已用機率分流。 */
  fallbackVerdict(): RouteVerdict {
    return {
      route: "escalate",
      reason: "missing_api_key",
      detail: "GEMINI_API_KEY 未設定：請至 Google AI Studio 建立金鑰後以環境變數注入；無金鑰時走 frontier/人類分流",
    };
  }

  /**
   * 一次請求多題：shared input 只計費一次，問題打包送。
   * input 可為文字或多模態 parts（原樣透傳，不在本模組捏造格式）。
   */
  async decide(
    input: string | unknown[],
    questions: DecisionQuestions,
  ): Promise<{ answers: Record<string, DecisionAnswer>; raw: unknown }> {
    validateQuestions(questions);
    if (!this.apiKey) throw new DecisionConfigError(this.fallbackVerdict().detail);
    const res = await this.fetchFn(this.endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": this.apiKey },
      body: JSON.stringify({ model: DECISION_MODEL, input, questions }),
    });
    const data: any = await res.json().catch(() => undefined);
    if (!res.ok) throw new DecisionError(res.status, data);
    const answers = (data?.answers ?? {}) as Record<string, DecisionAnswer>;
    for (const key of Object.keys(questions)) {
      if (!(key in answers)) {
        throw new DecisionConfigError(`Decisions API 回應缺 answers.${key}，不猜測結果`);
      }
    }
    return { answers, raw: data };
  }
}
