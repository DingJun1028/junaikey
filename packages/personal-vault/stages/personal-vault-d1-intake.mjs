// 個人聖櫃階段 D1：首批 metadata 入櫃（2026-12-17，DingJun 照候選清單逐項核准）
//
// 依「個人聖櫃-階段D首批入櫃候選清單-2026-12-17.md」逐項提案入櫃：
// - 入櫃 12 筆：API 1（Meta Model）、密碼 9（Secure Vault 已存站點名）、程式 2（repo metadata）。
// - 不入櫃：Supabase（不預登記，輪換後 C4 登記）、ScaleDown／Gemini（待建立，非有效條目）、
//   文件／證件（待 DingJun 指定，不臆測）。
// - metadata only：不觸碰任何密鑰值；密碼類只登站點名與 Secure Vault 參照名。
// - 流程走 A4 解鎖閘門＋A3 提案→人類逐項核准（hash 綁定）；本機模型登記，
//   父目標 OmniVault 實際首次解鎖仍逐項核准，不因 D1 自動執行。

import { PersonalVaultAI } from "./personal-vault-ai.mjs";
import { PersonalVaultUnlockGate } from "./personal-vault-unlock.mjs";

export const D1_APPROVAL_BASIS = "DingJun 2026-12-17 照候選清單逐項核准入櫃 D1";

// 逐項候選（順序即入櫃順序）。未知欄位不臆測填入（如 2FA 狀態、上次更換日）。
export const D1_CANDIDATES = [
  {
    category: "api",
    data: {
      name: "Meta Model API",
      service: "Meta Model",
      purpose: "JunAiKey Meta Model API 呼叫",
      environment: "測試", // playground key
      envVarName: "MODEL_API_KEY",
      sourceRef: "custom.meta-model（Secure Vault，2026-12-15 存入）",
      quotaNote: "playground key，計費依 Meta Model 定價",
      rotationDays: 90,
      accessLevel: "一般",
      status: "使用中",
      // 建立日 2026-12-15 起算 90 天
      expiresAt: "2027-03-15",
      lastCheckedAt: "2026-12-17",
      tags: ["junaikey", "僅本人"],
      note: "live verify 曾受 proxy 403 阻擋（非 key 拒絕），待複驗",
    },
  },
  // 密碼 9 站：僅站點名，loginMethod 預設密碼；itch.io 已存密碼被拒、改用 GitHub 登入。
  ...[
    ["Altare 登入", "altare.gg"],
    ["Bitwarden 登入", "bitwarden.com"],
    ["Cloudflare 登入", "cloudflare.com"],
    ["GitHub 登入", "github.com"],
    ["Google 登入", "google.com"],
    ["itch.io 登入", "itch.io"],
    ["Meta 登入", "meta.com"],
    ["ShuffleKit 登入", "shufflekit.com"],
    ["Supabase 登入", "supabase.com"],
  ].map(([name, site]) => ({
    category: "password",
    data: {
      name,
      service: site,
      loginMethod: site === "itch.io" ? "GitHub" : "密碼",
      vaultRef: site,
      sourceRef: "Secure Vault",
      rotationDays: 90,
      status: "使用中",
      lastCheckedAt: "2026-12-17",
      tags: site === "itch.io" ? ["登入", "僅本人", "待修復"] : ["登入", "僅本人"],
      note: site === "itch.io"
        ? "已存密碼登入曾被拒，現以 GitHub 登入成功；待修復／改用 GitHub 登入"
        : "上次更換日未記錄，輪換日以入櫃日起算待確認",
    },
  })),
  {
    category: "program",
    data: {
      name: "JunAiKey repo",
      repoRef: "DingJun1028/junaikey",
      mainBranch: "main",
      owner: "DingJun",
      sourceRef: "GitHub",
      status: "使用中",
      lastCheckedAt: "2026-12-17",
      tags: ["junaikey"],
      note: "萬能元鑰 AI OS；授權方式未定版不臆測",
    },
  },
  {
    category: "program",
    data: {
      name: "OmniCard_TCG repo",
      repoRef: "DingJun1028/OmniCard_TCG",
      mainBranch: "main",
      deployRef: "GitHub Pages／vm.esggo.co／itch.io",
      visibility: "公開",
      ciStatusRef: "required check gate",
      owner: "DingJun",
      sourceRef: "GitHub",
      status: "使用中",
      lastCheckedAt: "2026-12-17",
      tags: ["omnicard"],
      note: "萬能卡牌 TCG 正典 repo",
    },
  },
];

// 不入櫃項目與處置（清冊保留，避免日後誤以為遺漏）。
export const D1_SKIPPED = [
  { name: "Supabase API", category: "api", disposition: "不預登記；父目標金鑰輪換完成後以 C4 登記新 metadata 與輪換日期" },
  { name: "ScaleDown API", category: "api", disposition: "待建立：尚無 API key，待 DingJun 建立並注入 env 後入櫃" },
  { name: "Gemini API", category: "api", disposition: "待建立：尚無 GEMINI_API_KEY，待 DingJun 建立並注入 env 後入櫃" },
  { name: "文件類", category: "document", disposition: "待 DingJun 指定，不臆測填入" },
  { name: "證件類", category: "certificate", disposition: "待 DingJun 指定，不臆測填入；指定後只登 metadata" },
];

// 逐項提案→人類核准入櫃。approver 須人類；同名同類已存在則跳過（冪等，不重複入櫃）。
export function runD1Intake({ now = () => new Date(), approver = { type: "human", id: "DingJun" }, ai = { type: "ai", id: "muse" } } = {}) {
  const vault = new PersonalVaultAI({ now });
  const gate = new PersonalVaultUnlockGate(vault, { now });
  // 本機模型以 DingJun 本次逐項核准為解鎖登記依據；實際 OmniVault 首次解鎖仍走父目標逐項核准。
  gate.unlock(approver, { method: "secure-vault" });

  const applied = [];
  const skippedDuplicates = [];
  for (const { category, data } of D1_CANDIDATES) {
    const existing = gate.list(ai, { category }).some((e) => e.name === data.name);
    if (existing) { skippedDuplicates.push(data.name); continue; }
    const proposal = gate.proposeCreate(ai, category, data);
    const entry = gate.approveAndApply(approver, proposal.proposalId, proposal.hash);
    applied.push({ id: entry.id, category, name: entry.name, proposalHash: proposal.hash });
  }

  const entries = gate.list(ai, {});
  const byCategory = {};
  for (const e of entries) byCategory[e.category] = (byCategory[e.category] ?? 0) + 1;
  return {
    approvalBasis: D1_APPROVAL_BASIS,
    intakeAt: now().toISOString(),
    applied,
    skippedDuplicates,
    skipped: D1_SKIPPED,
    entries,
    byCategory,
    auditGate: gate.auditLog(approver),
    auditVault: vault.auditLog(approver),
    gate,
  };
}
