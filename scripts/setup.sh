#!/usr/bin/env bash
set -euo pipefail

echo "=== Short VOX Studio — Linux / Cloud Setup ==="

command -v node >/dev/null || { echo "ERROR: Node.js (>=20) required"; exit 1; }
command -v ffmpeg >/dev/null || { echo "ERROR: ffmpeg required (apt-get install -y ffmpeg)"; exit 1; }
command -v ffprobe >/dev/null || { echo "ERROR: ffprobe required (bundled with ffmpeg)"; exit 1; }
command -v python3 >/dev/null || { echo "ERROR: python3 required"; exit 1; }

if [ -f package-lock.json ]; then
  npm ci
else
  npm install
fi

if [ ! -d .venv ]; then
  python3 -m venv .venv
fi
.venv/bin/pip install --upgrade pip >/dev/null
.venv/bin/pip install -r requirements.txt

if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from .env.example — set GEMINI_API_KEY before running tts_gemini.py."
fi

if [ -f factory/cta/cta-sources.zip ] && [ ! -f public/generated/short-cta/source-video.mp4 ]; then
  if command -v unzip >/dev/null; then
    mkdir -p public/generated/short-cta
    unzip -o factory/cta/cta-sources.zip -d public/generated/short-cta >/dev/null
    echo "Extracted reusable Short CTA sources -> public/generated/short-cta"
  else
    .venv/bin/python -m zipfile -e factory/cta/cta-sources.zip public/generated/short-cta
    echo "Extracted reusable Short CTA sources -> public/generated/short-cta"
  fi
fi

npm run typecheck
.venv/bin/python scripts/preflight.py
echo "Setup complete! Test render with: npm run smoke"
