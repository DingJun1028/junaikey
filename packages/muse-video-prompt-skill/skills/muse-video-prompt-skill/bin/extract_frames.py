#!/usr/bin/env python3
"""抽帧自查：从视频中按时间均匀抽 N 帧，用于验证提示词是否被吃进。

用法: extract_frames.py <video> [n=4] [out_prefix]
輸出: <out_prefix>-f1.png ... <out_prefix>-fN.png（限目前工作目錄）
video 須為既有本機檔案；n 限 1-60；目標已存在時拒絕覆寫。
"""
import os
import subprocess
import sys
from pathlib import Path

USAGE = "usage: extract_frames.py <video> [n=4] [out_prefix]"


def _fail(msg):
    print(f"{USAGE}\nerror: {msg}", file=sys.stderr)
    sys.exit(2)


def main():
    if len(sys.argv) < 2 or len(sys.argv) > 4:
        _fail("參數數量不正確")
    video = sys.argv[1]
    if video.startswith("-") or "://" in video:
        _fail("video 須為本機檔案路徑，不接受 URL 或 - 開頭參數")
    if not Path(video).is_file():
        _fail(f"video 不是既有本機檔案: {video}")
    try:
        n = int(sys.argv[2]) if len(sys.argv) > 2 else 4
    except ValueError:
        _fail("n 須為 1-60 的整數")
    if not 1 <= n <= 60:
        _fail("n 須為 1-60 的整數")
    raw_prefix = (sys.argv[3] if len(sys.argv) > 3
                  else os.path.splitext(os.path.basename(video))[0])
    prefix = os.path.basename(raw_prefix)
    if not prefix or prefix in (".", "..") or prefix.startswith("-"):
        _fail("out_prefix 不合法")
    cwd = Path.cwd().resolve()
    outputs = [cwd / f"{prefix}-f{i + 1}.png" for i in range(n)]
    for out in outputs:
        if out.exists() or out.is_symlink():
            _fail(f"目標已存在，拒絕覆寫: {out.name}")
    try:
        r = subprocess.run(
            ["ffprobe", "-protocol_whitelist", "file", "-v", "error",
             "-show_entries", "format=duration",
             "-of", "default=noprint_wrappers=1:nokey=1", video],
            capture_output=True, text=True, check=True,
        )
        dur = float(r.stdout.strip())
    except (OSError, ValueError, subprocess.CalledProcessError) as e:
        print(f"error: ffprobe 失敗: {e}", file=sys.stderr)
        sys.exit(1)
    for i, out in enumerate(outputs):
        t = dur * (i + 0.5) / n
        try:
            subprocess.run(
                ["ffmpeg", "-protocol_whitelist", "file", "-n",
                 "-loglevel", "error", "-ss", str(t),
                 "-i", video, "-vframes", "1", str(out)],
                check=True,
            )
        except (OSError, subprocess.CalledProcessError) as e:
            print(f"error: ffmpeg 失敗: {e}", file=sys.stderr)
            sys.exit(1)
        print(out.name)


if __name__ == "__main__":
    main()
