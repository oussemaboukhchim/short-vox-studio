"""Verify a rendered video's resolution, fps, duration, audio/video sync, and loudness.

Usage:
  python scripts/verify_video.py out/final.mp4 --out out/verification.json
"""
from __future__ import annotations

import argparse
from datetime import datetime, timezone
from fractions import Fraction
import hashlib
import json
import re
import subprocess
from pathlib import Path


PROFILES = {
    "short": ((1080, 1920), {30}),
    "long": ((1920, 1080), {24, 25, 30}),
    "cta": ((540, 960), {30}),
}


def file_sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def verify_video(path: Path, profile: str | None = None) -> dict:

    probe = json.loads(
        subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", str(path)],
            text=True,
        )
    )

    v = next((s for s in probe["streams"] if s["codec_type"] == "video" and not s.get("disposition", {}).get("attached_pic")), None)
    a = next((s for s in probe["streams"] if s["codec_type"] == "audio"), None)
    if not v:
        raise SystemExit("ERROR: No video stream found")

    dimensions = (int(v["width"]), int(v["height"]))
    profile = profile or next((name for name, (size, _) in PROFILES.items() if size == dimensions), None)
    errors = []
    warnings = []
    if profile is None or dimensions != PROFILES[profile][0]:
        errors.append(f"Unexpected dimensions {dimensions}; expected {PROFILES[profile][0] if profile else 'a supported profile'}.")
    if profile and v["r_frame_rate"] not in ("0/0", "N/A"):
        if Fraction(v["r_frame_rate"]) not in PROFILES[profile][1]:
            errors.append(f"Unexpected frame rate {v['r_frame_rate']} for {profile}.")
    elif profile:
        errors.append("Missing video frame rate.")
    if path.suffix.lower() != ".mp4" or "mp4" not in probe["format"]["format_name"].split(",") or v["codec_name"] != "h264":
        errors.append("Expected MP4 with H.264 video.")

    v_dur = float(v.get("duration") or probe["format"].get("duration") or 0)
    a_dur = float(a.get("duration") or 0.0) if a else 0.0
    sync_delta = None
    if not a or a_dur <= 0:
        errors.append("Missing or empty audio track.")
    else:
        start_v = float(v.get("start_time") or 0)
        start_a = float(a.get("start_time") or 0)
        delta = max(abs(start_v - start_a), abs((start_v + v_dur) - (start_a + a_dur)))
        sync_delta = round(delta, 3)
        if delta > 0.25:
            errors.append(f"A/V start or end delta exceeds 0.25 seconds ({sync_delta}s).")
        if a["codec_name"] != "aac" or int(a["sample_rate"]) != 48000:
            errors.append("Expected AAC audio at 48 kHz.")
    if v_dur <= 0:
        errors.append("Empty video track.")

    lufs = None
    peak = None
    if a:
        err = subprocess.run(
            ["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-map", f"0:{a['index']}", "-af", "ebur128=peak=true", "-f", "null", "-"],
            capture_output=True,
            text=True,
            check=True,
        ).stderr
        i = re.findall(r"I:\s+(-?[\d.]+) LUFS", err)
        p = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", err)
        lufs = float(i[-1]) if i else None
        peak = float(p[-1]) if p else None
        if lufs is None or lufs <= -70:
            errors.append("No audible audio detected.")
        elif profile in ("short", "long") and not -15 <= lufs <= -13:
            errors.append(f"Expected integrated loudness of -14 ± 1 LUFS (got {lufs}).")
        if peak is not None and peak > -1.0:
            warnings.append(f"Audio true peak ({peak} dBFS) exceeds -1.0 dBFS YouTube ceiling; consider re-mastering with --tp -2.0.")

    report = {
        "file": str(path),
        "bytes": path.stat().st_size,
        "sha256": file_sha256(path),
        "profile": profile,
        "video": {
            "width": int(v["width"]),
            "height": int(v["height"]),
            "fps": v["r_frame_rate"],
            "codec": v["codec_name"],
            "duration_s": round(v_dur, 3),
        },
        "audio": (
            {
                "codec": a["codec_name"],
                "sample_rate": int(a["sample_rate"]),
                "channels": int(a["channels"]),
                "duration_s": round(a_dur, 3),
                "lufs": lufs,
                "true_peak_dbfs": peak,
            }
            if a
            else None
        ),
        "av_sync_delta_s": sync_delta,
        "ok": not errors,
        "errors": errors,
        "warnings": warnings,
    }
    if report["ok"]:
        report["verified_at"] = datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")
    return report


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("video", type=Path)
    ap.add_argument("--out", type=Path, default=None)
    ap.add_argument("--profile", choices=PROFILES)
    args = ap.parse_args()
    report = verify_video(args.video, args.profile)
    payload = json.dumps(report, indent=2) + "\n"
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(payload, encoding="utf-8")
    print(payload)
    if not report["ok"]:
        raise SystemExit("ERROR: " + " ".join(report["errors"]))


if __name__ == "__main__":
    main()
