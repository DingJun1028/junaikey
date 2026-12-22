#!/usr/bin/env python3
"""OmniVault 萬能聖櫃 helper v5（正典一份；upnote_vault.py 為相容入口）。

重設計要點（2026-12-22，#120 審查後）：
- 純 stdlib、程序內加密：ChaCha20 + HMAC-SHA256 encrypt-then-MAC，
  HKDF-SHA256 由主金鑰＋每條目隨機 salt 派生 enc/mac 子金鑰，
  隨機 nonce，AAD 綁條目名。金鑰永不進 argv/env/log/檔案內容以外處。
- 金鑰與密文分離：密文/index/audit 在 ~/.omni-vault/（0700/0600），
  主金鑰在 ~/.config/omni-vault/key（0600，目錄 0700）；
  OMNI_VAULT_DIR / OMNI_VAULT_KEY_FILE 可指定（測試夾具用），
  金鑰檔若位於密文目錄內直接拒絕（fail-closed）。
- 核准閘門 fail-closed、不可 env 降級：高風險服務固定清單不可移除，
  seal 需 VAULT_APPROVALS 兩名不同核准者；冷卻期下限 60 分鐘
  （VAULT_COOLDOWN_MIN 只能調高），VAULT_FORCE 已移除——
  冷卻期內重封一律拒絕；新條目必須宣告 VAULT_SERVICE。
- 明文只經 stdin/stdout，不落檔、不輸出 log；audit 只 metadata。
- 舊格式（~/.upnote-vault/*.enc，AES-256-CBC+HMAC）唯讀相容：
  open/verify 可讀（程序內 AES 解密，金鑰不進 argv），
  seal 一律寫新格式；`migrate <name>` 將舊條目重封為新格式
  （明文僅在程序記憶體，舊檔保留 .legacy 備份待人工處置）。
- 威脅模型：防 argv/process-list 金鑰外洩、密文竄改、路徑逃逸、
  備份連同金鑰外洩。不防本機已被入侵且金鑰檔可讀——
  金鑰備份另存 Bitwarden 安全筆記，與密文備份分離。
- 用法：seal/open/list/shred/verify/due/due-within/audit/impact/
  anomaly/check/backup/restore/migrate/selftest
"""
import base64, hashlib, hmac, json, os, re, struct, subprocess, sys
from collections import Counter
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

TZ = ZoneInfo("Asia/Taipei")
NAME_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$")
HIGH_RISK = {"supabase", "github", "cloudflare", "meta", "vercel"}
COOLDOWN_FLOOR_MIN = 60
MAGIC = b"OMNIVAULT2"

def vault_dir() -> Path:
    return Path(os.environ.get("OMNI_VAULT_DIR", Path.home() / ".omni-vault")).expanduser()

def key_file() -> Path:
    default = Path.home() / ".config" / "omni-vault" / "key"
    return Path(os.environ.get("OMNI_VAULT_KEY_FILE", default)).expanduser()

def legacy_dir() -> Path:
    return Path(os.environ.get("OMNI_VAULT_LEGACY_DIR", Path.home() / ".upnote-vault")).expanduser()

def die(msg): print(msg, file=sys.stderr); sys.exit(1)
def now(): return datetime.now(TZ)

def _ensure_dir(d: Path):
    if d.is_symlink(): die(f"refusing symlinked dir: {d}")
    d.mkdir(mode=0o700, parents=True, exist_ok=True)
    os.chmod(d, 0o700)

def _write600(p: Path, data: bytes):
    if p.is_symlink(): die(f"refusing symlinked file: {p.name}")
    tmp = p.with_suffix(p.suffix + ".tmp")
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "wb") as f: f.write(data)
    os.chmod(tmp, 0o600); os.replace(tmp, p); os.chmod(p, 0o600)

def ensure_key() -> bytes:
    vd, kf = vault_dir(), key_file()
    _ensure_dir(vd)
    try:
        if kf.resolve().is_relative_to(vd.resolve()):
            die("key file must not live inside vault dir (key/ciphertext separation)")
    except AttributeError:  # py<3.9 fallback, not expected
        pass
    _ensure_dir(kf.parent)
    if kf.is_symlink(): die("refusing symlinked key file")
    if not kf.exists():
        fd = os.open(kf, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        with os.fdopen(fd, "wb") as f: f.write(os.urandom(32))
    if kf.stat().st_mode & 0o077: die("key file permissions too open (need 0600)")
    key = kf.read_bytes()
    if len(key) != 32: die("key file corrupt (need 32 bytes)")
    return key

def path_for(name):
    if not NAME_RE.match(name) or ".." in name: die("invalid name")
    return vault_dir() / f"{name}.enc"

def index_path(): return vault_dir() / "index.json"
def audit_path(): return vault_dir() / "audit.log"

def load_index():
    try: return json.loads(index_path().read_text())
    except Exception: return {}

def save_index(idx):
    _ensure_dir(vault_dir())
    _write600(index_path(), json.dumps(idx, ensure_ascii=False, indent=2).encode())

def audit(action, name="", detail=""):
    _ensure_dir(vault_dir())
    line = f"{now().isoformat(timespec='seconds')}\t{action}\t{name}\t{detail}\n"
    fd = os.open(audit_path(), os.O_WRONLY | os.O_CREAT | os.O_APPEND, 0o600)
    with os.fdopen(fd, "a") as f: f.write(line)
    os.chmod(audit_path(), 0o600)

# ---------- crypto: HKDF + ChaCha20 + HMAC (encrypt-then-MAC) ----------
def _hkdf(ikm: bytes, salt: bytes, info: bytes, length=32) -> bytes:
    prk = hmac.new(salt, ikm, hashlib.sha256).digest()
    out, t, i = b"", b"", 1
    while len(out) < length:
        t = hmac.new(prk, t + info + bytes([i]), hashlib.sha256).digest()
        out += t; i += 1
    return out[:length]

def _rotl(v, c): return ((v << c) | (v >> (32 - c))) & 0xFFFFFFFF

def _chacha20(key: bytes, nonce: bytes, data: bytes) -> bytes:
    consts = [0x61707865, 0x3320646E, 0x79622D32, 0x6B206574]
    kw = list(struct.unpack("<8I", key)); nw = list(struct.unpack("<3I", nonce))
    out = bytearray()
    for counter in range((len(data) + 63) // 64 or 1):
        st = consts + kw + [counter] + nw
        w = st[:]
        def qr(a, b, c, d):
            w[a] = (w[a] + w[b]) & 0xFFFFFFFF; w[d] = _rotl(w[d] ^ w[a], 16)
            w[c] = (w[c] + w[d]) & 0xFFFFFFFF; w[b] = _rotl(w[b] ^ w[c], 12)
            w[a] = (w[a] + w[b]) & 0xFFFFFFFF; w[d] = _rotl(w[d] ^ w[a], 8)
            w[c] = (w[c] + w[d]) & 0xFFFFFFFF; w[b] = _rotl(w[b] ^ w[c], 7)
        for _ in range(10):
            qr(0,4,8,12); qr(1,5,9,13); qr(2,6,10,14); qr(3,7,11,15)
            qr(0,5,10,15); qr(1,6,11,12); qr(2,7,8,13); qr(3,4,9,14)
        block = struct.pack("<16I", *[((x + y) & 0xFFFFFFFF) for x, y in zip(w, st)])
        chunk = data[counter*64:(counter+1)*64]
        out += bytes(a ^ b for a, b in zip(chunk, block))
    return bytes(out)

def seal_blob(name: str, plain: bytes, master: bytes) -> bytes:
    salt, nonce = os.urandom(16), os.urandom(12)
    enc_key = _hkdf(master, salt, b"omnivault2-enc")
    mac_key = _hkdf(master, salt, b"omnivault2-mac")
    ct = _chacha20(enc_key, nonce, plain)
    mac = hmac.new(mac_key, MAGIC + name.encode() + salt + nonce + ct, hashlib.sha256).digest()
    return b".".join(base64.b64encode(x) for x in (MAGIC, salt, nonce, mac, ct))

def open_blob(name: str, blob: bytes, master: bytes) -> bytes:
    try:
        magic, salt, nonce, mac, ct = (base64.b64decode(x) for x in blob.split(b"."))
    except Exception:
        audit("corrupt", name); die("corrupt vault entry")
    if magic != MAGIC: die("not a v2 entry")
    mac_key = _hkdf(master, salt, b"omnivault2-mac")
    expect = hmac.new(mac_key, MAGIC + name.encode() + salt + nonce + ct, hashlib.sha256).digest()
    if not hmac.compare_digest(mac, expect):
        audit("hmac-fail", name); die("HMAC mismatch: tampered or wrong key")
    return _chacha20(_hkdf(master, salt, b"omnivault2-enc"), nonce, ct)

# ---------- legacy AES-256-CBC decrypt (read-only compat, in-process) ----------
def _gf_mul(a, b):
    p = 0
    for _ in range(8):
        if b & 1: p ^= a
        a = ((a << 1) ^ 0x11B) & 0xFF if a & 0x80 else a << 1
        b >>= 1
    return p

def _sboxes():
    exp, log = [0]*512, [0]*256
    x = 1
    for i in range(255):
        exp[i] = x; log[x] = i; x = _gf_mul(x, 3)
    for i in range(255, 512): exp[i] = exp[i-255]
    inv = [0] + [exp[255 - log[i]] for i in range(1, 256)]
    sbox = [0]*256
    for i in range(256):
        x = inv[i]; s = x
        for r in (1, 2, 3, 4): s ^= ((x << r) | (x >> (8 - r))) & 0xFF
        sbox[i] = (s ^ 0x63) & 0xFF
    inv_sbox = [0]*256
    for i, v in enumerate(sbox): inv_sbox[v] = i
    return sbox, inv_sbox

_SBOX, _INV_SBOX = _sboxes()
_RCON = [1,2,4,8,16,32,64,128,27,54,108,216,171,77]

def _aes256_decrypt_block(block: bytes, key: bytes) -> bytes:
    # key expansion (Nk=8, Nr=14)
    w = [list(key[i:i+4]) for i in range(0, 32, 4)]
    for i in range(8, 60):
        t = w[i-1][:]
        if i % 8 == 0:
            t = [_SBOX[t[1]] ^ _RCON[i//8 - 1], _SBOX[t[2]], _SBOX[t[3]], _SBOX[t[0]]]
        elif i % 8 == 4:
            t = [_SBOX[b] for b in t]
        w.append([a ^ b for a, b in zip(w[i-8], t)])
    s = [[block[c*4 + r] for c in range(4)] for r in range(4)]
    def add_rk(rnd):
        for c in range(4):
            for r in range(4): s[r][c] ^= w[rnd*4 + c][r]
    def inv_shift_sub():
        for r in range(4):
            s[r] = [_INV_SBOX[s[r][(c - r) % 4]] for c in range(4)]
    def inv_mix():
        for c in range(4):
            a = [s[r][c] for r in range(4)]
            s[0][c] = _gf_mul(a[0],14) ^ _gf_mul(a[1],11) ^ _gf_mul(a[2],13) ^ _gf_mul(a[3],9)
            s[1][c] = _gf_mul(a[0],9) ^ _gf_mul(a[1],14) ^ _gf_mul(a[2],11) ^ _gf_mul(a[3],13)
            s[2][c] = _gf_mul(a[0],13) ^ _gf_mul(a[1],9) ^ _gf_mul(a[2],14) ^ _gf_mul(a[3],11)
            s[3][c] = _gf_mul(a[0],11) ^ _gf_mul(a[1],13) ^ _gf_mul(a[2],9) ^ _gf_mul(a[3],14)
    add_rk(14)
    for rnd in range(13, 0, -1):
        inv_shift_sub(); add_rk(rnd); inv_mix()
    inv_shift_sub(); add_rk(0)
    return bytes(s[r][c] for c in range(4) for r in range(4))

def legacy_open(name: str) -> bytes:
    """舊格式唯讀：~/.upnote-vault/<name>.enc + 同目錄 key（舊佈局）。"""
    ld = legacy_dir(); p = ld / f"{name}.enc"; kf = ld / "key"
    if not p.exists() or not kf.exists(): die("not found")
    key = kf.read_bytes()
    try: iv, mac, ct = (base64.b64decode(x) for x in p.read_bytes().split(b"."))
    except Exception:
        audit("corrupt", name); die("corrupt legacy entry")
    expect = hmac.new(hashlib.sha256(key + b"|mac").digest(), iv + ct, hashlib.sha256).digest()
    if not hmac.compare_digest(mac, expect):
        audit("hmac-fail", name); die("HMAC mismatch: tampered or wrong key")
    out, prev = b"", iv
    for i in range(0, len(ct), 16):
        blk = ct[i:i+16]
        out += bytes(a ^ b for a, b in zip(_aes256_decrypt_block(blk, key), prev))
        prev = blk
    pad = out[-1]
    if pad < 1 or pad > 16 or out[-pad:] != bytes([pad]) * pad: die("legacy padding corrupt")
    return out[:-pad]

# ---------- commands ----------
def touch(name, service=""):
    idx = load_index(); e = idx.get(name, {})
    days = max(1, int(os.environ.get("VAULT_ROTATE_DAYS", "90")))
    used_by = [s.strip() for s in os.environ.get("VAULT_USED_BY", "").split(",") if s.strip()]
    e.update({"name": name, "service": service or e.get("service", ""),
              "version": int(e.get("version", 0)) + 1,
              "updated_at": now().isoformat(timespec="seconds"),
              "rotate_after": (now() + timedelta(days=days)).date().isoformat(),
              "used_by": used_by or e.get("used_by", []), "format": "v2"})
    idx[name] = e; save_index(idx); return e

def gate_check(name, eff_service, prev):
    if not eff_service:
        audit("seal-blocked", name, "service undeclared")
        die("VAULT_SERVICE required for new entry (fail-closed)")
    if eff_service in HIGH_RISK:
        approvers = {s.strip().lower() for s in os.environ.get("VAULT_APPROVALS", "").split(",") if s.strip()}
        if len(approvers) < 2:
            audit("seal-blocked", name, "dual-approval missing")
            die("high-risk service: dual approval required (VAULT_APPROVALS=a,b)")
    cooldown = max(COOLDOWN_FLOOR_MIN, int(os.environ.get("VAULT_COOLDOWN_MIN", "60")))
    if prev.get("updated_at"):
        try:
            last = datetime.fromisoformat(prev["updated_at"])
            if now() - last < timedelta(minutes=cooldown):
                audit("seal-blocked", name, "cooldown")
                die(f"cooldown: re-seal within {cooldown}min refused (no force override)")
        except ValueError:
            audit("seal-blocked", name, "bad updated_at"); die("index updated_at corrupt (fail-closed)")

def seal(name, plain=None):
    service = os.environ.get("VAULT_SERVICE", "").strip().lower()
    prev = load_index().get(name, {})
    gate_check(name, service or prev.get("service", "").lower(), prev)
    master = ensure_key()
    if plain is None: plain = sys.stdin.buffer.read()
    if not plain: die("empty input")
    _write600(path_for(name), seal_blob(name, plain, master))
    e = touch(name, service)
    audit("seal", name, f"v{e['version']} service={e.get('service','')}")
    print(f"sealed {name} v{e['version']} updated_at={e['updated_at']} rotate_after={e['rotate_after']} ({len(plain)} bytes)")

def read_plain(name) -> bytes:
    p = path_for(name)
    if p.exists():
        return open_blob(name, p.read_bytes(), ensure_key())
    if (legacy_dir() / f"{name}.enc").exists():
        audit("open-legacy", name)
        return legacy_open(name)
    die("not found")

def cmd_migrate(name):
    if path_for(name).exists(): die("already v2")
    plain = legacy_open(name)  # 明文僅程序記憶體
    prev = load_index().get(name, {})
    if not os.environ.get("VAULT_SERVICE") and not prev.get("service"):
        os.environ["VAULT_SERVICE"] = "legacy-migrated"
    seal(name, plain=plain)
    audit("migrate", name, "legacy->v2; legacy file kept for manual disposal")
    print(f"migrated {name} to v2 (legacy file kept; shred manually after verify)")

def cmd_impact(name):
    ensure_key(); e = load_index().get(name)
    if not e: die("not in index (run list first)")
    print(f"impact {name}\tservice={e.get('service','')}\tv{e.get('version','?')}"
          f"\tupdated_at={e.get('updated_at','unknown')}\trotate_after={e.get('rotate_after','unknown')}")
    used = e.get("used_by") or []
    for u in used: print(f"  used_by\t{u}")
    if not used: print("  used_by\t(未記錄——輪替前先盤點使用端並以 VAULT_USED_BY 補記)")
    print("  checklist\t建新→逐一更新使用端→驗證→撤舊→seal→audit 核對")

def cmd_anomaly():
    ensure_key()
    if not audit_path().exists(): print("anomaly none (no audit log)"); return
    lines = [l.rstrip("\n").split("\t") for l in audit_path().read_text().splitlines() if l.strip()]
    alerts, hours = [], Counter()
    for parts in lines:
        if len(parts) < 3: continue
        ts, action, name = parts[0], parts[1], parts[2]
        if action in ("hmac-fail", "corrupt", "seal-blocked"):
            alerts.append(f"ALERT\t{action}\t{name}\t{ts}")
        if action == "open": hours[(name, ts[:13])] += 1
        if action == "shred": alerts.append(f"NOTICE\tshred\t{name}\t{ts}")
    for (name, hour), c in sorted(hours.items()):
        if c >= 5: alerts.append(f"ALERT\topen-burst\t{name}\t{hour} x{c}")
    for a in alerts: print(a)
    print(f"anomaly scan done: {len(lines)} events, {len(alerts)} alerts")

def cmd_check():
    ensure_key(); problems = []
    vd = vault_dir()
    if oct(vd.stat().st_mode)[-3:] != "700": problems.append("vault dir not 700")
    if oct(key_file().parent.stat().st_mode)[-3:] != "700": problems.append("key dir not 700")
    for f in [key_file(), index_path(), audit_path()] + list(vd.glob("*.enc")):
        if f.exists() and f.stat().st_mode & 0o077: problems.append(f"{f.name} not 600")
    idx = load_index(); encs = {p.stem for p in vd.glob("*.enc")}
    for n in sorted(encs - set(idx)): problems.append(f"{n}: enc without index")
    for n in sorted(set(idx) - encs): problems.append(f"{n}: index without enc")
    today = now().date().isoformat()
    due = [n for n, e in idx.items() if e.get("rotate_after", "9999") <= today]
    for p in problems: print(f"PROBLEM\t{p}")
    print(f"check done: {len(encs)} entries, {len(due)} due, {len(problems)} problems")
    if problems: sys.exit(1)

def selftest():
    import tempfile
    # ChaCha20 RFC 8439 block vector (keystream first 16 bytes)
    assert _chacha20(bytes(32), bytes(12), bytes(64))[:16].hex() == "76b8e0ada0f13d90405d6ae55386bd28"  # RFC8439 A.1
    assert _chacha20(bytes(range(32)), bytes(12), _chacha20(bytes(range(32)), bytes(12), b"abc123")) == b"abc123"
    with tempfile.TemporaryDirectory() as td:
        env = dict(os.environ, HOME=td,
                   OMNI_VAULT_DIR=td + "/vault", OMNI_VAULT_KEY_FILE=td + "/keydir/key",
                   OMNI_VAULT_LEGACY_DIR=td + "/legacy")
        def run(*a, inp=b"", extra=None):
            e = dict(env); e.update(extra or {})
            return subprocess.run([sys.executable, __file__, *a], input=inp, capture_output=True, env=e)
        # 新條目未宣告 service → fail-closed
        assert run("seal", "t1", inp=b"dummy-secret").returncode != 0
        assert run("seal", "t1", inp=b"dummy-secret",
                   extra={"VAULT_SERVICE": "demo", "VAULT_USED_BY": "repo-a,env-prod"}).returncode == 0
        assert run("open", "t1").stdout == b"dummy-secret"
        assert run("verify", "t1").returncode == 0
        assert b"t1" in run("list").stdout and b"repo-a" in run("impact", "t1").stdout
        # 冷卻期不可降級：VAULT_COOLDOWN_MIN=0 與 VAULT_FORCE=1 皆無效
        assert run("seal", "t1", inp=b"x", extra={"VAULT_COOLDOWN_MIN": "0"}).returncode != 0
        assert run("seal", "t1", inp=b"x", extra={"VAULT_FORCE": "1"}).returncode != 0
        # 高風險雙人核准不可繞
        assert run("seal", "hr", inp=b"x", extra={"VAULT_SERVICE": "supabase"}).returncode != 0
        assert run("seal", "hr", inp=b"x",
                   extra={"VAULT_SERVICE": "supabase", "VAULT_APPROVALS": "a,a"}).returncode != 0
        assert run("seal", "hr", inp=b"x",
                   extra={"VAULT_SERVICE": "supabase", "VAULT_APPROVALS": "a,b"}).returncode == 0
        # 竄改偵測
        enc = Path(td + "/vault/t1.enc"); blob = bytearray(enc.read_bytes()); blob[-4] ^= 1
        enc.write_bytes(bytes(blob))
        assert run("open", "t1").returncode != 0
        # 錯誤金鑰拒絕（換 key 檔）
        Path(td + "/keydir/key").write_bytes(os.urandom(32)); os.chmod(td + "/keydir/key", 0o600)
        assert run("verify", "hr").returncode != 0
        # 金鑰放進密文目錄拒絕
        assert run("list", extra={"OMNI_VAULT_KEY_FILE": td + "/vault/key"}).returncode != 0
        # 舊格式唯讀相容 + migrate（夾具 dummy key）
        legacy = Path(td + "/legacy"); legacy.mkdir(mode=0o700)
        (legacy / "key").write_bytes(bytes(range(32))); os.chmod(legacy / "key", 0o600)
        (legacy / "old1.enc").write_bytes(
            b"AAECAwQFBgcICQoLDA0ODw==.5rGM0Kpupb83QZUhWWIcJQJlDqgNJ/HbBlg+t9OD+6Q=."
            b"ogjKlPiii2LmNI3Z28/twNEHOsVs0BpOv71WSXUnz+M=")
        os.chmod(legacy / "old1.enc", 0o600)
        assert run("open", "old1").stdout == b"legacy-fixture-plaintext"
        assert run("migrate", "old1").returncode == 0
        assert run("open", "old1").stdout == b"legacy-fixture-plaintext"
        assert run("check").returncode == 0
        assert b"alerts" in run("anomaly").stdout
        assert run("backup", td + "/bk").returncode == 0
        assert not (Path(td + "/bk") / "key").exists()
        assert run("shred", "old1").returncode == 0
        assert run("restore", td + "/bk").returncode == 0
        assert run("open", "old1").stdout == b"legacy-fixture-plaintext"
        assert run("open", "../evil").returncode != 0
        # argv 無金鑰：原始碼不得出現 openssl -K 傳遞
        src = Path(__file__).read_text()
        body = src.split("def selftest")[0]
        assert '"-K"' not in body and "openssl" not in body.split(chr(10)*2,1)[1]
    print("selftest ok")

def main():
    if len(sys.argv) < 2: die(__doc__)
    cmd = sys.argv[1]
    if cmd == "list":
        ensure_key(); idx = load_index()
        for p in sorted(vault_dir().glob("*.enc")):
            e = idx.get(p.stem, {})
            print(f"{p.stem}\tservice={e.get('service','')}\tv{e.get('version','?')}"
                  f"\tupdated_at={e.get('updated_at','unknown')}\trotate_after={e.get('rotate_after','unknown')}"
                  f"\tused_by={','.join(e.get('used_by') or [])}")
    elif cmd == "due":
        ensure_key(); today = now().date().isoformat()
        for n, e in sorted(load_index().items()):
            if e.get("rotate_after", "9999") <= today:
                print(f"DUE\t{n}\tservice={e.get('service','')}\trotate_after={e['rotate_after']}")
    elif cmd == "due-within" and len(sys.argv) == 3:
        ensure_key(); limit = (now().date() + timedelta(days=int(sys.argv[2]))).isoformat()
        for n, e in sorted(load_index().items()):
            if e.get("rotate_after", "9999") <= limit:
                print(f"DUE-WITHIN\t{n}\tservice={e.get('service','')}\trotate_after={e['rotate_after']}")
    elif cmd == "audit":
        ensure_key(); print(audit_path().read_text() if audit_path().exists() else "(empty)", end="")
    elif cmd == "verify" and len(sys.argv) == 3:
        read_plain(sys.argv[2]); audit("verify", sys.argv[2], "ok"); print(f"verify ok {sys.argv[2]}")
    elif cmd == "impact" and len(sys.argv) == 3: cmd_impact(sys.argv[2])
    elif cmd == "anomaly": cmd_anomaly()
    elif cmd == "check": cmd_check()
    elif cmd == "migrate" and len(sys.argv) == 3: cmd_migrate(sys.argv[2])
    elif cmd == "backup" and len(sys.argv) == 3:
        ensure_key(); dest = Path(sys.argv[2])
        _ensure_dir(dest)
        import shutil
        for f in list(vault_dir().glob("*.enc")) + [index_path(), audit_path()]:
            if f.exists(): shutil.copyfile(f, dest / f.name); os.chmod(dest / f.name, 0o600)
        audit("backup", "", str(dest))
        print(f"backup ok -> {dest} (key NOT included; store key separately)")
    elif cmd == "restore" and len(sys.argv) == 3:
        ensure_key(); src = Path(sys.argv[2])
        if not src.is_dir(): die("backup dir not found")
        import shutil
        for f in list(src.glob("*.enc")) + [src / "index.json", src / "audit.log"]:
            if f.exists(): shutil.copyfile(f, vault_dir() / f.name); os.chmod(vault_dir() / f.name, 0o600)
        audit("restore", "", str(src)); print("restore ok (verify each entry next)")
    elif cmd == "selftest": selftest()
    elif cmd in ("seal", "open", "shred") and len(sys.argv) == 3:
        if cmd == "seal": seal(sys.argv[2])
        elif cmd == "open":
            plain = read_plain(sys.argv[2]); audit("open", sys.argv[2])
            sys.stdout.buffer.write(plain)
        else:
            p = path_for(sys.argv[2])
            if p.exists(): p.write_bytes(os.urandom(p.stat().st_size)); p.unlink()
            idx = load_index(); idx.pop(sys.argv[2], None); save_index(idx)
            audit("shred", sys.argv[2]); print(f"shredded {sys.argv[2]}")
    else: die(__doc__)

if __name__ == "__main__":
    main()
