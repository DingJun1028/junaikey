import assert from "node:assert";
// 以 tsx-less 方式：測試前由 tsc 編譯至 dist，或直接測邏輯鏡像——此處 import 編譯產物
import { chromeDevtoolsMcpConfig, assertCruxBlocked, screenshotPlan, checkSlot, visualQaVerdict, VIEWPORTS } from "../dist/index.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// 設定：CrUX 必擋
const cfg = chromeDevtoolsMcpConfig();
ok(cfg.command === "npx" && cfg.args.includes("chrome-devtools-mcp@latest"), "npx latest");
ok(cfg.args.includes("--no-performance-crux"), "擋 CrUX");
ok(cfg.args.includes("--no-usage-statistics") && cfg.args.includes("--isolated"), "關統計+隔離");
assertCruxBlocked(cfg); n++;
assert.throws(() => assertCruxBlocked({ command: "npx", args: ["chrome-devtools-mcp@latest"] })); n++;
ok(chromeDevtoolsMcpConfig({ slim: true }).args.includes("--slim"), "slim");

// 截圖計畫：mobile+desktop × 全頁+首屏
const plan = screenshotPlan("arena");
ok(plan.length === VIEWPORTS.length * 2, "每 viewport 2 張");
ok(plan.every((s) => s.tool === "take_screenshot" && s.filePath.startsWith("visual-qa/arena-")), "路徑");
assert.throws(() => screenshotPlan("../etc")); n++;

// 逐槽驗收
ok(checkSlot({ id: "a", naturalWidth: 800, naturalHeight: 600, renderedWidth: 400, renderedHeight: 300, objectFit: "contain" }).pass, "等比例 contain 過");
ok(checkSlot({ id: "b", naturalWidth: 800, naturalHeight: 600, renderedWidth: 400, renderedHeight: 400, objectFit: "cover" }).pass, "cover 裁切過");
ok(!checkSlot({ id: "c", naturalWidth: 800, naturalHeight: 600, renderedWidth: 400, renderedHeight: 400, objectFit: "fill" }).pass, "fill 變形擋");
ok(!checkSlot({ id: "d", naturalWidth: 0, naturalHeight: 0, renderedWidth: 400, renderedHeight: 300, objectFit: "contain" }).pass, "空白擋");
ok(!checkSlot({ id: "e", naturalWidth: 800, naturalHeight: 600, renderedWidth: 400, renderedHeight: 200, objectFit: "none" }).pass, "比例偏離擋");

// 總判定：零槽位不算通過
ok(!visualQaVerdict([]).pass, "零槽位 fail-closed");
const v = visualQaVerdict([
  { id: "a", naturalWidth: 100, naturalHeight: 100, renderedWidth: 50, renderedHeight: 50, objectFit: "contain" },
  { id: "b", naturalWidth: 100, naturalHeight: 100, renderedWidth: 50, renderedHeight: 50, objectFit: "fill" },
]);
ok(!v.pass && v.checked === 2 && v.failures.length === 1 && v.failures[0].id === "b", "彙總失敗槽");

console.log(`visual-qa ${n} assertions PASS`);
