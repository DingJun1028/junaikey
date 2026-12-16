// Live verify：需 GEMINI_API_KEY（AI Studio 建立，env 注入，永不印出）。
// 打一題 noul + 一題 choice，驗證 answers 形狀與機率範圍。未設定金鑰直接退出說明。
const key = process.env.GEMINI_API_KEY;
if (!key) {
  console.log("GEMINI_API_KEY 未設定：至 Google AI Studio 建立金鑰後以環境變數注入再跑。");
  process.exit(2);
}
const res = await fetch("https://generativelanguage.googleapis.com/v1beta/decisions", {
  method: "POST",
  headers: { "content-type": "application/json", "x-goog-api-key": key },
  body: JSON.stringify({
    model: "gemini-decision-2",
    input: "The blue mug I ordered on Monday arrived cracked on Wednesday.",
    questions: {
      is_damaged: { type: "noul", instructions: "Did the item arrive damaged?" },
      queue: {
        type: "choice",
        instructions: "Which queue should handle this?",
        criteria: { returns: "damaged item or return", support: "general help" },
      },
    },
  }),
});
const data = await res.json().catch(() => undefined);
if (!res.ok) {
  console.error(`Decisions API ${res.status}`, JSON.stringify(data)?.slice(0, 500));
  process.exit(1);
}
const a = data.answers ?? {};
const ok =
  typeof a.is_damaged?.noul === "number" &&
  a.is_damaged.noul >= 0 && a.is_damaged.noul <= 1 &&
  typeof a.queue?.choice === "string";
console.log(JSON.stringify(a, null, 2));
console.log(ok ? "live-verify OK" : "live-verify FAIL: answers 形狀不符");
process.exit(ok ? 0 : 1);
