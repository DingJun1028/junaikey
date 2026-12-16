/**
 * @junaikey/code-proof — Meta code-proof 三 lane 驗證設計模組
 *
 * 來源（2026-12-14 Meta Superintelligence Labs 發布，2026-12-16 查證）：
 * - facebookresearch/code-proof（agent skill，Cert / Flight / Breeze 三 lane）
 * - facebookresearch/proofcert（sequential C verifier，CompCert 語意移植 Lean）
 * - facebookresearch/leanified-hoare-logic（LHL，Lean 4 Hoare logic）
 *
 * 本模組不執行 Lean 證明；它把「證明取代抽測」的適用邊界編碼成
 * JunAiKey 驗證決策：選 lane、明示 scope 與 unchecked、不可證明時
 * 降級測試，並禁止無 lane/scope/unchecked 的「已驗證」宣稱。
 * 真正證明由 code-proof skill（npx skills add facebookresearch/code-proof）
 * 在 .code-proof/ 產出 report / ledger / Lean 檔 / replay script。
 */

export type Lane = "cert" | "flight" | "breeze";
export type Budget = "minutes" | "days-weeks";
export type Outcome = "proof" | "counterexample" | "inconclusive";

export interface LaneProfile {
  lane: Lane;
  goal: "prove-absence" | "find-bugs";
  semanticsSource: string;
  languages: string;
  timescale: Budget;
  /** 證明成立時，結論的強度上限（不得宣稱超過此強度）。 */
  proofStrength: string;
  exclusions: readonly string[];
}

export const LANE_PROFILES: Record<Lane, LaneProfile> = {
  cert: {
    lane: "cert",
    goal: "prove-absence",
    semanticsSource: "CompCert C 語意移植 Lean（ProofCert verifier）",
    languages: "sequential C，Linux x86_64 only",
    timescale: "days-weeks",
    proofStrength:
      "在 CompCert C 語意與明示 spec 下無 undefined behavior 且後置條件成立（範圍內每個輸入）",
    exclusions: [
      "signed overflow",
      "termination",
      "stack overflow",
      "unmodeled concurrency",
      "compiled binary 行為",
      "spec 未涵蓋的性質",
    ],
  },
  flight: {
    lane: "flight",
    goal: "find-bugs",
    semanticsSource: "LLM 為該程式生成語意，經 compiler/interpreter conformance tests 查核",
    languages: "多語言（README 15 套 bootstrapped 語意，含 C++/Python/Rust/JS/TS）",
    timescale: "days-weeks",
    proofStrength:
      "相對於 AI 生成且經 conformance tests 查核的語意成立；語意本身可能偏離真實語言",
    exclusions: ["語意未建模的語言特性", "conformance tests 未涵蓋的行為", "spec 未涵蓋的性質"],
  },
  breeze: {
    lane: "breeze",
    goal: "find-bugs",
    semanticsSource: "程式直接映射進小型 LHL 語言，附 candidate specs 與 approximation ledger",
    languages: "任何語言（小範圍函數）",
    timescale: "minutes",
    proofStrength:
      "僅在 Lean 模型與原程式相符的範圍內成立；approximation ledger 所列簡化皆為未檢項",
    exclusions: ["ledger 所列 approximations", "模型外函數與副作用", "spec 未涵蓋的性質"],
  },
};

/** 三 lane 皆不涵蓋、必須降級測試（或另行工具）的性質。 */
export const UNPROVABLE_PROPERTIES: readonly string[] = [
  "termination",
  "stack overflow",
  "signed overflow",
  "concurrency",
  "performance",
  "timing",
  "filesystem resolution",
];

export interface PlanInput {
  language: string;
  platform?: string;
  sequential?: boolean;
  /** 驗證範圍描述（函數/模組/協定），必填，明示 scope。 */
  scope: string;
  property: string;
  budget: Budget;
  /** 是否跨多函數/協定（Flight 適用訊號）。 */
  multiFunction?: boolean;
}

export interface Plan {
  lane: Lane | null;
  /** lane 為 null 時的降級路線。 */
  fallback: "tests" | null;
  rationale: string[];
  unchecked: string[];
}

export function planVerification(input: PlanInput): Plan {
  if (!input.scope?.trim()) throw new Error("scope 必填：證明宣稱必須明示範圍");
  if (!input.property?.trim()) throw new Error("property 必填：要證明的性質必須明示");
  const rationale: string[] = [];
  const prop = input.property.toLowerCase();
  const unprovable = UNPROVABLE_PROPERTIES.find((p) => prop.includes(p));
  if (unprovable) {
    return {
      lane: null,
      fallback: "tests",
      rationale: [`性質含「${unprovable}」，三 lane 皆不涵蓋，降級測試/專用工具`],
      unchecked: [input.property],
    };
  }
  const isC = input.language.trim().toLowerCase() === "c";
  if (isC && input.platform === "linux-x86_64" && input.sequential && input.budget === "days-weeks") {
    rationale.push("sequential C + Linux x86_64 + 充足預算 → Cert（唯一證明無 bug 的 lane）");
    return { lane: "cert", fallback: null, rationale, unchecked: [...LANE_PROFILES.cert.exclusions] };
  }
  if (isC) rationale.push("C 但未同時滿足 sequential/Linux x86_64/days-weeks，Cert 不適用");
  if (input.budget === "days-weeks" && input.multiFunction) {
    rationale.push("跨多函數/協定且預算充足 → Flight（找 bug，語意經 conformance tests 查核）");
    return { lane: "flight", fallback: null, rationale, unchecked: [...LANE_PROFILES.flight.exclusions] };
  }
  rationale.push("小範圍/分鐘級 → Breeze（找 bug，counterexample 須 replay 回原程式）");
  return { lane: "breeze", fallback: null, rationale, unchecked: [...LANE_PROFILES.breeze.exclusions] };
}

export interface ClaimInput {
  lane: Lane;
  scope: string;
  unchecked: readonly string[];
  outcome: Outcome;
  /** counterexample 是否已 replay 回原程式確認。 */
  replayed?: boolean;
}

/**
 * 產生合規宣稱文字。缺 lane/scope/unchecked 一律 throw：
 * 永不裸稱「已驗證」（code-proof README 明示邊界）。
 */
export function assessClaim(input: ClaimInput): string {
  if (!input.scope?.trim()) throw new Error("宣稱缺 scope，拒絕產生「已驗證」文字");
  if (!input.unchecked?.length) throw new Error("宣稱缺 unchecked 清單，拒絕產生「已驗證」文字");
  const profile = LANE_PROFILES[input.lane];
  const tail = `範圍：${input.scope}；未檢：${input.unchecked.join("、")}`;
  if (input.outcome === "counterexample") {
    return input.replayed
      ? `[${input.lane}] counterexample 已 replay 回原程式，確認為真 bug。${tail}`
      : `[${input.lane}] counterexample 未 replay，僅為模型內反例，不得宣稱真 bug。${tail}`;
  }
  if (input.outcome === "inconclusive") {
    return `[${input.lane}] 證明未完成，降級測試覆蓋。${tail}`;
  }
  return `[${input.lane}] 證明成立：${profile.proofStrength}。${tail}`;
}

/** Breeze/Flight 的 proof 不是「無 bug」證明；只有 Cert 可宣稱 prove-absence。 */
export function canClaimAbsence(lane: Lane): boolean {
  return LANE_PROFILES[lane].goal === "prove-absence";
}
