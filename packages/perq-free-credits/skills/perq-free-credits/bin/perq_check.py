#!/usr/bin/env python3
"""Perq 唯讀查詢（JunAiKey 安全子集）：只做公開 GET，不訂閱、不 claim、不送秘密。

白名單端點：GET /api/search、GET /api/offers/<id>。
禁用：POST /api/claim、POST /api/subscribe、/go/<id>、MCP subscribe/early_offers。
查詢字串只放通用需求；結果必附 source_url 與 last_verified。
"""
import argparse, json, re, sys, urllib.parse, urllib.request

BASE = "https://perq.sh"
CANDIDATES = [
    "groq-free-plan", "openrouter-free-models", "cloudflare-workers-ai-free",
    "sambanova-free-tier", "gemini-api-free-tier", "cerebras-promo-credit",
]
ID_RE = re.compile(r"^[a-z0-9][a-z0-9-]{0,80}$")


def get(path):
    req = urllib.request.Request(
        BASE + path,
        headers={"User-Agent": "JunAiKey-Perq-Check/1.0", "Accept": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r)


def show(o):
    print(f"- {o.get('id')} | {o.get('vendor')} | {o.get('status')} | {o.get('credit_value')}")
    print(f"  source: {o.get('source_url')} | verified: {o.get('last_verified')}"
          f" | referral: {bool(o.get('claim_url_is_referral'))}")


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("search"); s.add_argument("query")
    s.add_argument("--category", default="llm-api"); s.add_argument("--limit", type=int, default=5)
    o = sub.add_parser("offer"); o.add_argument("id")
    sub.add_parser("candidates")
    a = ap.parse_args()
    if a.cmd == "search":
        q = urllib.parse.urlencode({"q": a.query, "category": a.category,
                                    "limit": max(1, min(50, a.limit))})
        d = get(f"/api/search?{q}")
        print(f"total_matches={d.get('total_matches')}")
        for x in d.get("results", []):
            show(x)
    elif a.cmd == "offer":
        if not ID_RE.match(a.id):
            sys.exit("invalid offer id")
        show(get(f"/api/offers/{a.id}"))
    else:
        for cid in CANDIDATES:
            try:
                show(get(f"/api/offers/{cid}"))
            except Exception as e:  # 誠實回報，不編造
                print(f"- {cid} | ERROR {e}")


if __name__ == "__main__":
    main()
