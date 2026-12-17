// 個人聖櫃 D2：健康檢查排程化（2026-12-17）
// 每週一約 08:00 Asia/Taipei，metadata only 定期報告：
// 到期／90 天輪換將屆、待建立、待修復三類彙總。
// 最小揭露：只回名稱／分類／天數，不含存放參照、備註或任何密鑰值。
// 無發現或與上次報告雜湊相同 → 不提醒（去重安靜）。

import { createHash } from "node:crypto";

export const HEALTH_SCHEDULE = Object.freeze({
  id: "omnivault-health-weekly",
  title: "個人聖櫃健康檢查（每週）",
  owner: "goal:omnivault",
  kind: "weekly",
  dow: ["Mon"],
  time: "08:00",
  timezone: "Asia/Taipei",
  cron: "0 8 * * 1",
  dueWithinDays: 30,
});

const SECRET_VALUE = /(sb_secret_|sbp_|ghp_|github_pat_|sk-[A-Za-z0-9]|-----BEGIN [A-Z ]*PRIVATE KEY-----|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.)/;
const DAY = 86400000;

// Asia/Taipei 無日光節約，固定 UTC+8
export function nextRun(from = new Date()) {
  const tpe = new Date(from.getTime() + 8 * 3600000);
  const d = new Date(Date.UTC(tpe.getUTCFullYear(), tpe.getUTCMonth(), tpe.getUTCDate(), 8, 0, 0));
  let add = (8 - d.getUTCDay()) % 7; // 下一個週一（getUTCDay: Mon=1）
  if (add === 0 && tpe.getTime() >= d.getTime()) add = 7;
  if (d.getUTCDay() === 1 && tpe.getTime() < d.getTime()) add = 0;
  else if (d.getUTCDay() !== 1) add = (8 - d.getUTCDay()) % 7 || 7;
  const runTpe = new Date(d.getTime() + add * DAY);
  return new Date(runTpe.getTime() - 8 * 3600000); // 回 UTC instant
}

function daysLeft(entry, now) {
  const due = entry.expiresAt ?? entry.validUntil;
  if (!due) return null;
  const t = Date.parse(`${due}T00:00:00+08:00`);
  return Number.isFinite(t) ? Math.ceil((t - now.getTime()) / DAY) : null;
}

export function buildWeeklyReport({ entries = [], skipped = [] } = {}, now = new Date()) {
  const active = entries.filter((e) => e.status !== "已封存");
  const due = [], repair = [];
  for (const e of active) {
    const left = daysLeft(e, now);
    if (left !== null && left <= HEALTH_SCHEDULE.dueWithinDays)
      due.push({ name: e.name, category: e.category, daysLeft: left,
        level: left < 0 ? "已逾期" : left <= 7 ? "緊急" : "即將到期" });
    if ((e.tags ?? []).includes("待修復"))
      repair.push({ name: e.name, category: e.category });
  }
  due.sort((a, b) => a.daysLeft - b.daysLeft);
  const pending = skipped
    .filter((s) => String(s.disposition ?? "").includes("待建立"))
    .map((s) => ({ name: s.name, category: s.category }));
  const report = {
    generatedAt: now.toISOString(),
    schedule: HEALTH_SCHEDULE.cron,
    timezone: HEALTH_SCHEDULE.timezone,
    total: active.length,
    due, pending, repair,
    findingCount: due.length + pending.length + repair.length,
  };
  const text = JSON.stringify(report);
  if (SECRET_VALUE.test(text)) throw new Error("報告疑似含密鑰值，拒絕產出（fail-closed）");
  report.hash = createHash("sha256")
    .update(JSON.stringify({ due, pending, repair })).digest("hex");
  return report;
}

// 無發現或與上次相同 → 安靜；有新發現才提醒
export function shouldNotify(report, previousHash = null) {
  return report.findingCount > 0 && report.hash !== previousHash;
}

export function renderBriefingLines(report) {
  if (!report.findingCount) return [];
  const lines = [`個人聖櫃健康檢查（${report.total} 筆）：`];
  for (const d of report.due)
    lines.push(`- ${d.level}：${d.name}（${d.daysLeft < 0 ? `逾期 ${-d.daysLeft}` : `剩 ${d.daysLeft}`} 天）`);
  for (const p of report.pending) lines.push(`- 待建立：${p.name}`);
  for (const r of report.repair) lines.push(`- 待修復：${r.name}`);
  return lines;
}

export function cronJobSpec() {
  return {
    id: HEALTH_SCHEDULE.id,
    title: HEALTH_SCHEDULE.title,
    owner: HEALTH_SCHEDULE.owner,
    schedule: { kind: "weekly", dow: [...HEALTH_SCHEDULE.dow],
      time: HEALTH_SCHEDULE.time, timezone: HEALTH_SCHEDULE.timezone, timing: "window" },
    body: [
      "個人聖櫃每週健康檢查（metadata only，不觸碰任何密鑰值）。",
      "讀 ~/workspace/goals/omnivault/files/個人聖櫃-D1入櫃清冊-2026-12-17.json（及後續入櫃清冊），",
      "用 files/個人聖櫃-A1A2/personal-vault-health-schedule.mjs 的 buildWeeklyReport 產報告：",
      "到期／90 天輪換將屆（30 天內）、待建立、待修復三類彙總，最小揭露不含存放參照。",
      "與上次報告雜湊（hidden_files/health-state.json）相同或無發現 → 安靜不提醒；",
      "有新發現才以繁體中文精簡回報並更新雜湊。輪換／修復／解鎖仍逐項核准，不自動執行。",
    ].join("\n"),
  };
}
