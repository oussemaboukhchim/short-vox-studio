"""Read-only environment, dependency, and episode asset preflight diagnostic (never mutates files or prints secrets).

Usage:
  python scripts/preflight.py
  python scripts/preflight.py --episode 05-short-01 --tsx src/episodes/05-short-01/SalmanThreeSigns.tsx
"""
from __future__ import annotations

import argparse
import importlib.util
import json
import os
from pathlib import Path
import platform
import re
import shutil
import subprocess
import sys

from env_utils import load_dotenv_if_present

ROOT = Path(__file__).resolve().parent.parent


def detect_browser() -> str | None:
    env_browser = os.environ.get("FACTORY_BROWSER", "").strip()
    if env_browser and Path(env_browser).exists():
        return env_browser
    sys_name = platform.system().lower()
    if sys_name == "windows":
        candidates = [
            r"C:\Program Files\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        ]
    elif sys_name == "darwin":
        candidates = [
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/Applications/Chromium.app/Contents/MacOS/Chromium",
        ]
    else:
        candidates = [
            "/usr/bin/chromium",
            "/usr/bin/chromium-browser",
            "/usr/bin/google-chrome",
            "/usr/bin/google-chrome-stable",
        ]
    for c in candidates:
        if Path(c).exists():
            return c
    return None


def cmd_version(binary: str, args: list[str] | None = None) -> dict:
    resolved = shutil.which(binary)
    if not resolved:
        return {"available": False, "path": None, "version": None}
    try:
        out = subprocess.check_output(
            [resolved, *(args or ["--version"])],
            stderr=subprocess.STDOUT,
            text=True,
            timeout=10,
        )
        first = next((line.strip() for line in out.splitlines() if line.strip()), "")
        return {"available": True, "path": resolved, "version": first[:120]}
    except Exception as exc:
        return {"available": True, "path": resolved, "version": f"probe_error: {type(exc).__name__}"}


def detect_whisper_cache() -> dict:
    """Check common Hugging Face / faster-whisper cache directories without triggering downloads."""
    roots = [
        Path.home() / ".cache" / "huggingface" / "hub",
        Path(os.environ.get("HF_HOME", "")) / "hub" if os.environ.get("HF_HOME") else None,
        ROOT / ".cache" / "huggingface" / "hub",
    ]
    found: list[str] = []
    for r in roots:
        if r and r.exists():
            for p in sorted(r.glob("models--*whisper*")):
                found.append(p.name)
    return {"cached_models": sorted(set(found)), "has_cache": bool(found)}


def inspect_episode_assets(tsx_path: Path, root: Path = ROOT) -> dict:
    """Statically inspect string-literal staticFile(...) references in a TSX composition."""
    if not tsx_path.exists():
        return {"tsx_exists": False, "present": [], "missing": [], "dynamic_calls": 0}
    text = tsx_path.read_text(encoding="utf-8")
    literals = sorted(set(re.findall(r"staticFile\(\s*['\"]([^'\"]+)['\"]\s*\)", text)))
    all_calls = len(re.findall(r"staticFile\s*\(", text))
    present: list[str] = []
    missing: list[str] = []
    for rel in literals:
        target = root / "public" / rel
        if target.exists():
            present.append(f"public/{rel}")
        else:
            missing.append(f"public/{rel}")
    return {
        "tsx_exists": True,
        "static_literal_refs": len(literals),
        "dynamic_calls": max(0, all_calls - len(literals)),
        "present": present,
        "missing": missing,
    }


def run_preflight(episode: str | None = None, tsx_path: Path | None = None, root: Path = ROOT) -> dict:
    # Check env keys WITHOUT printing values and without mutating existing process env permanently
    env_snapshot = dict(os.environ)
    try:
        load_dotenv_if_present(root)
        env_presence = {
            "GEMINI_API_KEY": bool(os.environ.get("GEMINI_API_KEY", "").strip()),
            "OAUTH_YOUTUBE_CLIENT": bool(os.environ.get("OAUTH_YOUTUBE_CLIENT", "").strip()),
            "YOUTUBE_TOKEN": bool(os.environ.get("YOUTUBE_TOKEN", "").strip()),
            "FACTORY_BROWSER": bool(os.environ.get("FACTORY_BROWSER", "").strip()),
            "WHISPER_MODEL": os.environ.get("WHISPER_MODEL", "small"),
            "RENDER_CONCURRENCY": os.environ.get("RENDER_CONCURRENCY", "2"),
        }
        client_secrets_path = Path(os.environ.get("YOUTUBE_CLIENT_SECRETS", "client_secret.json"))
        token_path = Path(os.environ.get("YOUTUBE_TOKEN_PATH", "youtube_token.json"))
        if not client_secrets_path.is_absolute():
            client_secrets_path = root / client_secrets_path
        if not token_path.is_absolute():
            token_path = root / token_path
        browser_path = detect_browser()
    finally:
        os.environ.clear()
        os.environ.update(env_snapshot)

    python_packages = {
        pkg: importlib.util.find_spec(mod) is not None
        for pkg, mod in (
            ("pillow", "PIL"),
            ("numpy", "numpy"),
            ("faster-whisper", "faster_whisper"),
            ("filelock", "filelock"),
            ("google-auth", "google.auth"),
            ("google-auth-oauthlib", "google_auth_oauthlib"),
        )
    }

    cta_dir = root / "public" / "generated" / "short-cta"
    cta_files = ["source-video.mp4", "source-voice.m4a"]
    cta_missing = [f for f in cta_files if not (cta_dir / f).exists()]

    binaries = {
        "node": cmd_version("node", ["--version"]),
        "npm": cmd_version("npm", ["--version"]),
        "ffmpeg": cmd_version("ffmpeg", ["-version"]),
        "ffprobe": cmd_version("ffprobe", ["-version"]),
        "git": cmd_version("git", ["--version"]),
    }

    recommendations: list[str] = []
    if not binaries["ffmpeg"]["available"] or not binaries["ffprobe"]["available"]:
        recommendations.append("Install FFmpeg + FFprobe in PATH (required for Whisper decoding, mastering, and verify_video.py).")
    if not (root / "node_modules").exists():
        recommendations.append("Run `npm ci` (or setup script) to install Remotion dependencies.")
    if not browser_path:
        recommendations.append("Install Chrome/Chromium/Edge or set FACTORY_BROWSER in .env for Remotion rendering.")
    if cta_missing and (root / "factory" / "cta" / "cta-sources.zip").exists():
        recommendations.append(
            "Extract layered CTA sources before rendering Shorts: unzip -o factory/cta/cta-sources.zip -d public/generated/short-cta"
        )
    if not env_presence["GEMINI_API_KEY"]:
        recommendations.append("GEMINI_API_KEY not configured (needed only when generating new Gemini TTS narration).")

    report: dict = {
        "platform": platform.platform(),
        "python": {
            "version": platform.python_version(),
            "executable": sys.executable,
            "packages": python_packages,
        },
        "binaries": binaries,
        "node_modules_present": (root / "node_modules").exists(),
        "browser": {"detected": bool(browser_path), "path": browser_path},
        "cta_sources": {
            "zip_present": (root / "factory" / "cta" / "cta-sources.zip").exists(),
            "extracted_ready": len(cta_missing) == 0,
            "missing": cta_missing,
        },
        "whisper_cache": detect_whisper_cache(),
        "credentials_present": {
            "gemini_api_key": env_presence["GEMINI_API_KEY"],
            "youtube_cloud_oauth": env_presence["OAUTH_YOUTUBE_CLIENT"] and env_presence["YOUTUBE_TOKEN"],
            "youtube_local_client_secrets": client_secrets_path.exists(),
            "youtube_local_token": token_path.exists(),
        },
        "config": {
            "whisper_model": env_presence["WHISPER_MODEL"],
            "render_concurrency": env_presence["RENDER_CONCURRENCY"],
        },
        "recommendations": recommendations,
    }

    if episode or tsx_path:
        ep_info: dict = {}
        if episode:
            ep_dir = root / "src" / "episodes" / episode
            pub_dir = root / "public" / episode
            gen_dir = root / "public" / "generated" / episode
            ep_info["episode"] = episode
            ep_info["captions_json"] = (ep_dir / "captions.json").exists()
            ep_info["public_dir_files"] = (
                sorted(str(p.relative_to(root)).replace("\\", "/") for p in pub_dir.rglob("*") if p.is_file())
                if pub_dir.exists()
                else []
            )
            ep_info["generated_dir_files"] = (
                sorted(str(p.relative_to(root)).replace("\\", "/") for p in gen_dir.rglob("*") if p.is_file())
                if gen_dir.exists()
                else []
            )
        if tsx_path:
            ep_info["tsx_assets"] = inspect_episode_assets(tsx_path, root=root)
        report["episode_check"] = ep_info

    return report


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--episode", default=None, help="Optional episode ID (e.g. 05-short-01) to check local assets")
    ap.add_argument("--tsx", type=Path, default=None, help="Optional TSX composition path to verify staticFile() paths")
    ap.add_argument("--out", type=Path, default=None, help="Optional JSON output file")
    args = ap.parse_args()

    report = run_preflight(episode=args.episode, tsx_path=args.tsx)
    payload = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(payload, encoding="utf-8")
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    print(payload)


if __name__ == "__main__":
    main()
