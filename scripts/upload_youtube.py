"""Upload a finished MP4 (Short or Long 16:9) to YouTube via YouTube Data API v3 (OAuth 2.0).

YPP-safe defaults:
  - Uploads as `private` unless `--privacy public|unlisted` or `--publish-at <ISO8601>` is given.
  - `--made-for-kids` defaults to `false` (general audience — preserves comments, notifications, end screens & full RPM).
  - `--synthetic-media` defaults to `true` (`status.containsSyntheticMedia = true` for realistic AI visuals / AI narration).
  - Blocks modern-book copyright attribution phrases in title/description unless `--allow-modern-book-credit` is passed.
  - Never commits credentials: reads OAuth client secrets & token from untracked paths or env vars.

Install optional upload dependencies when enabling YouTube publishing:
  pip install google-api-python-client google-auth-oauthlib

Usage:
  python scripts/upload_youtube.py --video out/01-short-01-final.mp4 --meta factory/stories/01/short-01-meta.json
  python scripts/upload_youtube.py --video out/salman-microdoc/salman-microdoc-1080p.mp4 --meta out/salman-microdoc/salman-meta.json --thumbnail out/salman-microdoc/miniature-salman-1.jpg
"""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import re
import sys

SCOPES = ["https://www.googleapis.com/auth/youtube.upload"]

ARABIC_DIACRITICS_RE = re.compile(r"[\u064B-\u065F\u0670\u0640]")
MODERN_BOOK_PATTERNS = (
    r"خالد\s+محمد\s+خالد",
    r"من\s+كتاب\s+رجال\s+حول\s+الرسول",
    r"في\s+كتاب\s+رجال\s+حول\s+الرسول",
    r"عن\s+كتاب\s+رجال\s+حول\s+الرسول",
)


def parse_bool(val: object) -> bool:
    if isinstance(val, bool):
        return val
    return str(val).strip().lower() in ("1", "true", "yes", "on")


def normalize_arabic_light(text: str) -> str:
    text = ARABIC_DIACRITICS_RE.sub("", text)
    text = re.sub(r"[أإآٱ]", "ا", text)
    text = text.replace("ى", "ي")
    return re.sub(r"\s+", " ", text)


def check_metadata_ypp(title: str, description: str) -> list[str]:
    issues: list[str] = []
    combined = normalize_arabic_light(f"{title}\n{description}")
    for pat in MODERN_BOOK_PATTERNS:
        if re.search(pat, combined):
            issues.append(
                f"Metadata credits modern copyrighted book ({pat}). "
                "Replace with classical public-domain historical sources (Ibn Sa'd, Ibn Hisham, Ahmad, Al-Dhahabi)."
            )
    return issues


def get_credentials(client_secrets: Path, token_path: Path):
    try:
        from google.auth.transport.requests import Request
        from google.oauth2.credentials import Credentials
        from google_auth_oauthlib.flow import InstalledAppFlow
    except ImportError as e:
        raise SystemExit(
            "ERROR: YouTube upload dependencies not installed.\n"
            "Run: pip install google-api-python-client google-auth-oauthlib"
        ) from e

    creds = None
    if token_path.exists():
        creds = Credentials.from_authorized_user_file(str(token_path), SCOPES)

    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
        else:
            if not client_secrets.exists():
                raise SystemExit(
                    f"ERROR: OAuth client secrets file not found: {client_secrets}\n"
                    "Set YOUTUBE_CLIENT_SECRETS and YOUTUBE_TOKEN_PATH in .env (never commit them to Git)."
                )
            flow = InstalledAppFlow.from_client_secrets_file(str(client_secrets), SCOPES)
            creds = flow.run_local_server(port=0)
        token_path.parent.mkdir(parents=True, exist_ok=True)
        token_path.write_text(creds.to_json(), encoding="utf-8")

    return creds


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--video", type=Path, required=True)
    ap.add_argument("--meta", type=Path, default=None, help="JSON file with {title, description, tags, categoryId}")
    ap.add_argument("--title", default=None)
    ap.add_argument("--description", default="")
    ap.add_argument("--tags", default="", help="Comma-separated tags")
    ap.add_argument("--category-id", default="27", help="YouTube category ID (27 = Education)")
    ap.add_argument("--privacy", choices=["private", "unlisted", "public"], default=os.environ.get("YOUTUBE_DEFAULT_PRIVACY", "private"))
    ap.add_argument("--publish-at", default=None, help="Optional RFC3339 schedule time (forces privacy=private until published)")
    ap.add_argument("--made-for-kids", default=os.environ.get("YOUTUBE_MADE_FOR_KIDS", "false"), help="COPPA flag (default: false for general audience)")
    ap.add_argument(
        "--synthetic-media",
        default=os.environ.get("YOUTUBE_CONTAINS_SYNTHETIC_MEDIA", "true"),
        help="YouTube Altered/Synthetic content disclosure (default: true for AI cinema visuals/narration)",
    )
    ap.add_argument("--thumbnail", type=Path, default=None, help="Optional custom thumbnail JPEG/PNG (for 16:9 long videos)")
    ap.add_argument("--allow-modern-book-credit", action="store_true", help="Bypass modern copyrighted book attribution check")
    ap.add_argument("--client-secrets", type=Path, default=Path(os.environ.get("YOUTUBE_CLIENT_SECRETS", "client_secret.json")))
    ap.add_argument("--token", type=Path, default=Path(os.environ.get("YOUTUBE_TOKEN_PATH", "youtube_token.json")))
    args = ap.parse_args()

    if not args.video.exists():
        raise SystemExit(f"ERROR: Video file not found: {args.video}")
    if args.thumbnail and not args.thumbnail.exists():
        raise SystemExit(f"ERROR: Thumbnail file not found: {args.thumbnail}")

    meta = json.loads(args.meta.read_text(encoding="utf-8")) if args.meta else {}
    title = (args.title or meta.get("title") or args.video.stem)[:100]
    description = args.description or meta.get("description", "")
    tags = [t.strip() for t in args.tags.split(",") if t.strip()] if args.tags else meta.get("tags", [])
    category_id = str(meta.get("categoryId", args.category_id))
    made_for_kids = parse_bool(meta.get("madeForKids", args.made_for_kids))
    contains_synthetic_media = parse_bool(meta.get("containsSyntheticMedia", args.synthetic_media))

    if not args.allow_modern_book_credit:
        ypp_issues = check_metadata_ypp(title, description)
        if ypp_issues:
            raise SystemExit("ERROR (YPP Metadata Gate):\n- " + "\n- ".join(ypp_issues))

    creds = get_credentials(args.client_secrets, args.token)

    from googleapiclient.discovery import build
    from googleapiclient.http import MediaFileUpload

    youtube = build("youtube", "v3", credentials=creds)
    status_body: dict = {
        "privacyStatus": "private" if args.publish_at else args.privacy,
        "selfDeclaredMadeForKids": made_for_kids,
        "containsSyntheticMedia": contains_synthetic_media,
    }
    if args.publish_at:
        status_body["publishAt"] = args.publish_at

    body = {
        "snippet": {
            "title": title,
            "description": description,
            "tags": tags,
            "categoryId": category_id,
            "defaultLanguage": "ar",
            "defaultAudioLanguage": "ar",
        },
        "status": status_body,
    }

    media = MediaFileUpload(str(args.video), mimetype="video/mp4", resumable=True)
    request = youtube.videos().insert(part="snippet,status", body=body, media_body=media)

    response = None
    while response is None:
        status, response = request.next_chunk()
        if status:
            print(f"Uploading... {int(status.progress() * 100)}%", file=sys.stderr)

    video_id = response["id"]
    thumbnail_uploaded = False
    if args.thumbnail:
        thumb_mime = "image/png" if args.thumbnail.suffix.lower() == ".png" else "image/jpeg"
        thumb_media = MediaFileUpload(str(args.thumbnail), mimetype=thumb_mime)
        youtube.thumbnails().set(videoId=video_id, media_body=thumb_media).execute()
        thumbnail_uploaded = True

    is_short = "#shorts" in f"{title} {description}".lower() or "1080x1920" in args.video.name.lower()
    url = f"https://youtube.com/shorts/{video_id}" if is_short else f"https://youtu.be/{video_id}"
    print(json.dumps({
        "video_id": video_id,
        "url": url,
        "privacy": status_body["privacyStatus"],
        "publish_at": args.publish_at,
        "made_for_kids": made_for_kids,
        "contains_synthetic_media": contains_synthetic_media,
        "thumbnail_uploaded": thumbnail_uploaded,
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
