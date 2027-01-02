#!/usr/bin/env python3
"""AITable REST 客戶端（僅標準庫）。憑證只從環境變數讀，不寫入檔案、不輸出。"""
import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

BASE = os.environ.get("AITABLE_BASE_URL", "https://aitable.ai").rstrip("/")
TOKEN = os.environ.get("AITABLE_API_TOKEN") or os.environ.get("AITABLE_API_KEY") or ""
SPACE = os.environ.get("AITABLE_SPACE_ID", "")
RECORD_BATCH = 10


def _fail(msg, code=2):
    print(json.dumps({"ok": False, "error": msg}, ensure_ascii=False))
    raise SystemExit(code)


def request(method, path, query=None, body=None, retries=2):
    if not TOKEN:
        _fail("缺少憑證：請先設 AITABLE_API_TOKEN（或 AITABLE_API_KEY）")
    url = BASE + path
    if query:
        clean = {k: v for k, v in query.items() if v not in (None, "", [])}
        if clean:
            url += "?" + urllib.parse.urlencode(clean, doseq=True)
    data = json.dumps(body).encode("utf-8") if body is not None else None
    for attempt in range(retries + 1):
        req = urllib.request.Request(url, data=data, method=method)
        req.add_header("Authorization", "Bearer " + TOKEN)
        req.add_header("Content-Type", "application/json")
        req.add_header("Accept", "application/json")
        try:
            with urllib.request.urlopen(req, timeout=45) as resp:
                payload = json.loads(resp.read().decode("utf-8"))
            if payload.get("success") is False:
                _fail(f"上游回錯誤 code={payload.get('code')} message={payload.get('message')}")
            return payload.get("data", payload)
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", "replace")[:400]
            if exc.code in (429, 500, 502, 503, 504) and attempt < retries:
                time.sleep(1.5 * (attempt + 1))
                continue
            _fail(f"HTTP {exc.code}：{detail}")
        except urllib.error.URLError as exc:
            if attempt < retries:
                time.sleep(1.5 * (attempt + 1))
                continue
            _fail(f"連線失敗：{exc.reason}")


def emit(obj):
    print(json.dumps(obj, ensure_ascii=False, indent=2))


def cmd_nodes(args):
    space = args.space or SPACE
    if not space:
        _fail("缺少 space：--space 或 AITABLE_SPACE_ID")
    data = request("GET", f"/fusion/v1/spaces/{space}/nodes", {"type": args.type})
    emit(data)


def cmd_fields(args):
    data = request("GET", f"/fusion/v1/datasheets/{args.datasheet}/fields",
                   {"fieldKey": args.field_key, "viewId": args.view})
    emit(data)


def cmd_list(args):
    query = {
        "viewId": args.view,
        "fieldKey": args.field_key,
        "cellFormat": args.cell_format,
        "filterByFormula": args.filter,
        "sort": json.dumps(json.loads(args.sort)) if args.sort else None,
        "maxRecords": args.max,
        "pageSize": args.page_size,
        "pageNum": None if args.all else args.page,
        "fields": args.fields,
    }
    if not args.all:
        emit(request("GET", f"/fusion/v1/datasheets/{args.datasheet}/records", query))
        return
    page, collected, total = 1, [], None
    while True:
        query["pageNum"] = page
        data = request("GET", f"/fusion/v1/datasheets/{args.datasheet}/records", query)
        total = data.get("total", total)
        batch = data.get("records", [])
        collected.extend(batch)
        if not batch or (total is not None and len(collected) >= total):
            break
        if args.max and len(collected) >= args.max:
            break
        page += 1
        if page > 200:
            _fail("分頁超過 200 頁，停止以免失控")
    emit({"total": total, "fetched": len(collected), "records": collected})


def _load_records(source):
    raw = sys.stdin.read() if source == "-" else open(source, encoding="utf-8").read()
    try:
        obj = json.loads(raw)
    except json.JSONDecodeError as exc:
        _fail(f"records JSON 解析失敗：{exc}")
    rows = obj.get("records", obj) if isinstance(obj, dict) else obj
    if not isinstance(rows, list) or not rows:
        _fail("records 需為非空陣列")
    return rows


def _chunks(rows, size):
    for i in range(0, len(rows), size):
        yield rows[i:i + size]


def cmd_create(args):
    rows = _load_records(args.records)
    payloads = [{"fields": r.get("fields", r)} for r in rows]
    if args.dry_run:
        emit({"dry_run": True, "requests": len(list(_chunks(payloads, args.batch))), "payload": payloads})
        return
    results = []
    for chunk in _chunks(payloads, args.batch):
        data = request("POST", f"/fusion/v1/datasheets/{args.datasheet}/records",
                       {"fieldKey": args.field_key}, {"records": chunk})
        results.extend(data.get("records", []))
    emit({"created": len(results), "records": results})


def cmd_update(args):
    rows = _load_records(args.records)
    missing = [i for i, r in enumerate(rows) if not r.get("recordId")]
    if missing:
        _fail(f"第 {missing[:5]} 筆缺 recordId，更新需要 recordId")
    if args.dry_run:
        emit({"dry_run": True, "payload": rows})
        return
    results = []
    for chunk in _chunks(rows, args.batch):
        data = request("PATCH", f"/fusion/v1/datasheets/{args.datasheet}/records",
                       {"fieldKey": args.field_key}, {"records": chunk})
        results.extend(data.get("records", []))
    emit({"updated": len(results), "records": results})


def cmd_delete(args):
    ids = [i.strip() for i in args.ids.split(",") if i.strip()]
    if not ids:
        _fail("--ids 需為逗號分隔的 recordId")
    if not args.yes:
        emit({"dry_run": True, "would_delete": ids, "hint": "確認後加 --yes 才會真的刪除"})
        return
    for chunk in _chunks(ids, args.batch):
        request("DELETE", f"/fusion/v1/datasheets/{args.datasheet}/records",
                {"recordIds": ",".join(chunk)})
    emit({"deleted": ids})


def self_test():
    checks = []
    checks.append(("批次切分", lambda: len(list(_chunks(list(range(25)), RECORD_BATCH))) == 3))
    checks.append(("記錄包裝", lambda: [{"fields": r.get("fields", r)} for r in [{"a": 1}]][0]["fields"] == {"a": 1}))
    checks.append(("查詢清理", lambda: {k: v for k, v in {"a": None, "b": ""}.items() if v not in (None, "", [])} == {}))
    ok = True
    for name, fn in checks:
        try:
            passed = bool(fn())
        except Exception:
            passed = False
        ok = ok and passed
        print(("PASS " if passed else "FAIL ") + name)
    print("ALL PASS" if ok else "HAS FAILURE")
    raise SystemExit(0 if ok else 1)


def main():
    ap = argparse.ArgumentParser(description="AITable records 客戶端（僅標準庫）")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p = sub.add_parser("nodes", help="列出 space 下的節點（找 datasheet id）")
    p.add_argument("--space", default=None)
    p.add_argument("--type", default=None, help="Datasheet／Folder／Form／Dashboard")
    p.set_defaults(func=cmd_nodes)

    p = sub.add_parser("fields", help="列出欄位（名稱與型別）")
    p.add_argument("--datasheet", required=True)
    p.add_argument("--field-key", default="name", choices=["name", "id"])
    p.add_argument("--view", default=None)
    p.set_defaults(func=cmd_fields)

    p = sub.add_parser("list", help="讀取記錄")
    p.add_argument("--datasheet", required=True)
    p.add_argument("--view", default=None)
    p.add_argument("--field-key", default="name", choices=["name", "id"])
    p.add_argument("--cell-format", default="json", choices=["json", "string"])
    p.add_argument("--filter", default=None, help="filterByFormula，例：{status}=\"open\"")
    p.add_argument("--sort", default=None, help='JSON，例：[{"field":"建立時間","order":"desc"}]')
    p.add_argument("--fields", default=None, help="逗號分隔欄位名")
    p.add_argument("--max", type=int, default=None)
    p.add_argument("--page-size", type=int, default=100)
    p.add_argument("--page", type=int, default=1)
    p.add_argument("--all", action="store_true", help="自動翻頁取全部")
    p.set_defaults(func=cmd_list)

    p = sub.add_parser("create", help="新增記錄（JSON 檔或 stdin）")
    p.add_argument("--datasheet", required=True)
    p.add_argument("--records", required=True, help="JSON 檔路徑，- 代表 stdin")
    p.add_argument("--field-key", default="name", choices=["name", "id"])
    p.add_argument("--batch", type=int, default=RECORD_BATCH)
    p.add_argument("--dry-run", action="store_true")
    p.set_defaults(func=cmd_create)

    p = sub.add_parser("update", help="更新記錄（每筆需 recordId）")
    p.add_argument("--datasheet", required=True)
    p.add_argument("--records", required=True)
    p.add_argument("--field-key", default="name", choices=["name", "id"])
    p.add_argument("--batch", type=int, default=RECORD_BATCH)
    p.add_argument("--dry-run", action="store_true")
    p.set_defaults(func=cmd_update)

    p = sub.add_parser("delete", help="刪除記錄（預設只演練，需 --yes）")
    p.add_argument("--datasheet", required=True)
    p.add_argument("--ids", required=True, help="逗號分隔 recordId")
    p.add_argument("--batch", type=int, default=RECORD_BATCH)
    p.add_argument("--yes", action="store_true")
    p.set_defaults(func=cmd_delete)

    p = sub.add_parser("self-test", help="離線自檢（不連網）")
    p.set_defaults(func=lambda a: self_test())

    args = ap.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
