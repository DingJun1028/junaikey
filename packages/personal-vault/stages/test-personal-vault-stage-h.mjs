// 階段 H 測試：行動卡 / preflight / dry-run / 完成門；不假造觸發、不碰密鑰值
import assert from "node:assert/strict";
import { H_CARDS, preflight, dryRunPayloadShape, completionGate }
  from "./personal-vault-stage-h.mjs";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const throws = (fn, re, m) => { assert.throws(fn, re, m); n++; };

// 行動卡六張，欄位與序列齊
ok(H_CARDS.length === 6, "六張行動卡");
for (const c of H_CARDS) {
  ok(c.humanAction && c.sequence.length >= 2 && c.acceptance, `${c.itemId} 卡完整`);
  ok(c.forbiddenInputs.some((f) => f.includes("密鑰")), `${c.itemId} 禁止密鑰值`);
}
const sd = H_CARDS.find((c) => c.itemId === "scaledown-key");
ok(sd.requiredInputs.join() === "envVarName,createdAt", "ScaleDown 必填欄位");
ok(sd.sequence.includes("live verify recordLiveVerify"), "key 序列含 live verify");
ok(H_CARDS.find((c) => c.itemId === "weekly-health-first").humanAction.includes("2026-12-21"), "健康卡明示首次日");

// preflight 現況（2026-12-17）：全無訊號、健康排程中、不觸發
const now = new Date("2026-12-17T11:33:00+08:00");
const entries = [{ category: "password", name: "itch.io 登入", tags: ["待修復"] }];
const p = preflight({ entries, envPresence: { SCALEDOWN_API_KEY: false, GEMINI_API_KEY: false }, now });
ok(p.triggered === false && p.secretsTouched === false, "preflight 不觸發不碰密鑰");
ok(p.readyToFire.length === 0, "無訊號不可觸發");
ok(p.items.find((i) => i.itemId === "weekly-health-first").signal === "scheduled", "健康 scheduled");
ok(p.items.find((i) => i.itemId === "weekly-health-first").detail.includes("4 天"), "健康還有 4 天");
ok(p.items.find((i) => i.itemId === "itchio-repair").detail.includes("定版"), "itch 待定版");

// env 存在訊號 ≠ 觸發：只標 signal-detected，仍待人類確認
const p2 = preflight({ entries, envPresence: { GEMINI_API_KEY: true }, now });
ok(p2.readyToFire.join() === "gemini-key" && p2.triggered === false, "訊號偵測不自動觸發");
ok(p2.items.find((i) => i.itemId === "gemini-key").detail.includes("人類確認"), "訊號仍須人類確認");
// env 值誤傳拒絕
throws(() => preflight({ envPresence: { GEMINI_API_KEY: "sk-xxx" }, now }),
  /只准布林/, "env 值拒絕");
// 已入櫃判定
const p3 = preflight({ entries: [...entries, { category: "api", name: "Gemini API" }],
  envPresence: { GEMINI_API_KEY: true }, now });
ok(p3.items.find((i) => i.itemId === "gemini-key").signal === "done", "已入櫃 done");
// 健康到日
ok(preflight({ now: new Date("2026-12-21T08:00:00+08:00") })
  .items.find((i) => i.itemId === "weekly-health-first").signal === "due", "12-21 due");

// dry-run 欄位名形狀
const d1 = dryRunPayloadShape("scaledown-key", ["envVarName", "createdAt"]);
ok(d1.ok && d1.triggered === false && d1.proposalCreated === false, "形狀合格不觸發不提案");
const d2 = dryRunPayloadShape("certificate-designation", ["name", "sourceRef"]);
ok(!d2.ok && d2.missing.includes("validUntil"), "缺必填指出");
const d3 = dryRunPayloadShape("gemini-key", ["envVarName", "createdAt", "apiKey"]);
ok(!d3.ok && d3.forbidden.includes("apiKey"), "禁止欄位名拒絕");
throws(() => dryRunPayloadShape("gemini-key", [{ envVarName: "x" }]), /只收欄位名/, "dry-run 不收值");
throws(() => dryRunPayloadShape("nope", []), /未知/, "未知項目拒絕");

// 完成門：現況全 waiting 不准開 PR；全完成才准
const g0 = completionGate({});
ok(!g0.repoSyncPrAllowed && g0.blockers.length === 6, "全 waiting 擋同步 PR");
const g1 = completionGate({ "document-designation": "applied",
  "certificate-designation": "applied", "scaledown-key": "applied",
  "gemini-key": "verified", "itchio-repair": "applied", "weekly-health-first": "applied" });
ok(!g1.repoSyncPrAllowed && g1.blockers[0].itemId === "scaledown-key"
  && g1.blockers[0].need === "verified", "key 須 verified 才過門");
const g2 = completionGate({ "document-designation": "applied",
  "certificate-designation": "applied", "scaledown-key": "verified",
  "gemini-key": "verified", "itchio-repair": "applied", "weekly-health-first": "applied" });
ok(g2.repoSyncPrAllowed && g2.blockers.length === 0, "六項完成准開同步 PR");

console.log(`PASS ${n} assertions`);
