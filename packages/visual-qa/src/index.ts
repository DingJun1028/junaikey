// JunAiKey 視覺 QA：chrome-devtools-mcp 截圖驗收
// 原則：agent 自截圖逐槽驗收裁切/比例，不等人工貼圖；
// --no-performance-crux 擋 trace URL 送 Google CrUX API；圖片只等比例縮放/裁切，永不變形。

export interface McpServerConfig {
  command: string;
  args: string[];
}

/** MCP client 設定（stdio）。CrUX 與 usage statistics 預設全關，fail-closed。 */
export function chromeDevtoolsMcpConfig(opts: { slim?: boolean } = {}): McpServerConfig {
  const args = ["-y", "chrome-devtools-mcp@latest", "--no-performance-crux", "--no-usage-statistics", "--isolated"];
  if (opts.slim) args.push("--slim");
  return { command: "npx", args };
}

export function assertCruxBlocked(cfg: McpServerConfig): void {
  if (!cfg.args.includes("--no-performance-crux")) {
    throw new Error("chrome-devtools-mcp 設定缺 --no-performance-crux：trace URL 會送往 Google CrUX API，拒絕啟動");
  }
}

export interface Viewport { name: string; width: number; height: number; deviceScaleFactor: number; mobile: boolean }

export const VIEWPORTS: Viewport[] = [
  { name: "mobile", width: 450, height: 920, deviceScaleFactor: 2, mobile: true },
  { name: "desktop", width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
];

export interface ScreenshotStep {
  viewport: string;
  tool: "take_screenshot";
  filePath: string;
  fullPage: boolean;
}

/** 每個 viewport 一張全頁 + 一張首屏，逐槽驗收不漏。 */
export function screenshotPlan(slug: string, viewports: Viewport[] = VIEWPORTS): ScreenshotStep[] {
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`slug 不合法: ${slug}`);
  return viewports.flatMap((v) => [
    { viewport: v.name, tool: "take_screenshot" as const, filePath: `visual-qa/${slug}-${v.name}-full.png`, fullPage: true },
    { viewport: v.name, tool: "take_screenshot" as const, filePath: `visual-qa/${slug}-${v.name}-fold.png`, fullPage: false },
  ]);
}

export interface ImageSlot {
  id: string;
  naturalWidth: number;
  naturalHeight: number;
  renderedWidth: number;
  renderedHeight: number;
  objectFit: "contain" | "cover" | "fill" | "none" | "scale-down";
  blank?: boolean;
}

export interface SlotVerdict { id: string; pass: boolean; issues: string[] }

/**
 * 逐槽驗收：空白、變形（fill 或 rendered 比例偏離 natural 超過容差且非 contain/cover 裁切）皆 fail。
 * contain/cover 是等比例縮放/裁切，允許；fill 拉伸變形，禁止。
 */
export function checkSlot(slot: ImageSlot, tolerance = 0.01): SlotVerdict {
  const issues: string[] = [];
  if (slot.blank || slot.naturalWidth <= 0 || slot.naturalHeight <= 0) issues.push("空白或未載入");
  if (slot.objectFit === "fill") issues.push("object-fit:fill 會拉伸變形");
  if (slot.naturalWidth > 0 && slot.renderedHeight > 0) {
    const natural = slot.naturalWidth / slot.naturalHeight;
    const rendered = slot.renderedWidth / slot.renderedHeight;
    const drift = Math.abs(rendered - natural) / natural;
    if (drift > tolerance && slot.objectFit !== "contain" && slot.objectFit !== "cover") {
      issues.push(`比例偏離 ${(drift * 100).toFixed(1)}%（natural ${natural.toFixed(3)} vs rendered ${rendered.toFixed(3)}）`);
    }
  }
  return { id: slot.id, pass: issues.length === 0, issues };
}

export function visualQaVerdict(slots: ImageSlot[]): { pass: boolean; checked: number; failures: SlotVerdict[] } {
  const verdicts = slots.map((s) => checkSlot(s));
  const failures = verdicts.filter((v) => !v.pass);
  // 零槽位不算通過：沒驗到不能宣稱完成
  return { pass: slots.length > 0 && failures.length === 0, checked: slots.length, failures };
}
