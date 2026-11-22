"""Master a rendered MP4 to YouTube delivery loudness via two-pass EBU R128 loudnorm.

Video stream is copied bit-for-bit; audio is mastered to -14 LUFS, -2.0 dBTP (AAC 256k).

Usage:
  python scripts/master_audio.py out/raw.mp4 out/final.mp4 [--lufs -14.0] [--tp -2.0]
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess


def measure(path: str) -> dict:
    err = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True,
        text=True,
        check=True,
    ).stderr
    i = re.findall(r"I:\s+(-?[\d.]+) LUFS", err)
    p = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", err)
    lra = re.findall(r"LRA:\s+([\d.]+) LU", err)
    return {
        "lufs": float(i[-1]) if i else None,
        "true_peak": float(p[-1]) if p else None,
        "lra": float(lra[-1]) if lra else None,
    }


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("inp")
    ap.add_argument("out")
    ap.add_argument("--lufs", type=float, default=-14.0)
    ap.add_argument("--tp", type=float, default=-2.0)
    ap.add_argument("--lra", type=float, default=11.0)
    a = ap.parse_args()

    before = measure(a.inp)
    first = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", a.inp, "-af", f"loudnorm=I={a.lufs}:TP={a.tp}:LRA={a.lra}:print_format=json", "-f", "null", "-"],
        capture_output=True,
        text=True,
        check=True,
    ).stderr
    stats = json.loads(first[first.rindex("{") : first.rindex("}") + 1])
    af = (
        f"loudnorm=I={a.lufs}:TP={a.tp}:LRA={a.lra}"
        f":measured_I={stats['input_i']}:measured_TP={stats['input_tp']}"
        f":measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}"
        f":offset={stats['target_offset']}:linear=true"
    )
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", a.inp, "-c:v", "copy", "-af", af, "-ar", "48000", "-c:a", "aac", "-b:a", "256k", a.out],
        check=True,
    )
    after = measure(a.out)
    print(json.dumps({"before": before, "after": after, "target": {"lufs": a.lufs, "true_peak": a.tp}}, indent=2))


if __name__ == "__main__":
    main()
