/** CLIProxyAPI 安全子集連接器啟動狀態（2026-12-18）。
 * 僅記錄 metadata，不含任何密鑰/session/帳號；本體未安裝。 */
export const CONNECTOR_ACTIVATION = Object.freeze({
  connector: "custom.cliproxyapi",
  activated: true,
  activatedAt: "2026-12-18T20:34:56+08:00",
  mode: "safe-subset",
  bodyInstalled: false,
  accountGiven: false,
  sessionTouched: false,
  subscriptionOauth: false,
  accountPool: false,
  networkCallsByConnector: false,
  modelCalls: "existing official connectors only",
  bindIfBodyEverApproved: "127.0.0.1 only",
  quotaRule: "429 = hard stop; no account switching to evade",
  checksPassed: 5,
  checksTotal: 5,
  health: "healthy",
} as const);

export function assertActivationSafe(s = CONNECTOR_ACTIVATION): true {
  if (!s.activated || s.health !== "healthy") throw new Error("not healthy");
  if (s.bodyInstalled || s.accountGiven || s.sessionTouched || s.subscriptionOauth || s.accountPool || s.networkCallsByConnector)
    throw new Error("boundary violated");
  if (s.checksPassed !== s.checksTotal) throw new Error("checks incomplete");
  return true;
}
