$ErrorActionPreference = "Stop"
Write-Host "=== Short VOX Studio — Windows Setup ==="

if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw "Node.js (>=20) is required." }
if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) { throw "ffmpeg is required in PATH." }
if (-not (Get-Command ffprobe -ErrorAction SilentlyContinue)) { throw "ffprobe is required in PATH (usually bundled with ffmpeg)." }
if (-not (Get-Command python -ErrorAction SilentlyContinue)) { throw "Python 3.10+ is required." }

if (Test-Path "package-lock.json") {
  npm ci
} else {
  npm install
}

if (-not (Test-Path ".venv")) {
  python -m venv .venv
}
.\.venv\Scripts\pip install --upgrade pip | Out-Null
.\.venv\Scripts\pip install -r requirements.txt

if (-not (Test-Path ".env")) {
  Copy-Item ".env.example" ".env"
  Write-Host "Created .env from .env.example — set GEMINI_API_KEY before running tts_gemini.py."
}

if ((Test-Path "factory/cta/cta-sources.zip") -and (-not (Test-Path "public/generated/short-cta/source-video.mp4"))) {
  Expand-Archive -Path "factory/cta/cta-sources.zip" -DestinationPath "public/generated/short-cta" -Force
  Write-Host "Extracted reusable Short CTA sources -> public/generated/short-cta"
}

npm run typecheck
.\.venv\Scripts\python scripts/preflight.py
Write-Host "Setup complete! Test render with: npm run smoke"
