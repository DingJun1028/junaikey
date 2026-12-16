// 待 SCALEDOWN_API_KEY 注入後執行：列模型 + 一次 classify 煙霧測試。
const key = process.env.SCALEDOWN_API_KEY;
if (!key) { console.error("SCALEDOWN_API_KEY 未設定，無法 live-verify"); process.exit(2); }
const r = await fetch("https://api.scaledown.ai/v1/models", { headers: { "x-api-key": key } });
console.log("GET /v1/models", r.status);
console.log(JSON.stringify(await r.json()).slice(0, 500));
