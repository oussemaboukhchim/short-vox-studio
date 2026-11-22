"""Upload a finished Short MP4 to YouTube via YouTube Data API v3 (OAuth 2.0).

Safe defaults:
  - Uploads as `private` unless `--privacy public|unlisted` or `--publish-at <ISO8601>` is given.
  - Supports `--made-for-kids true|false` (defaults to env YOUTUBE_MADE_FOR_KIDS or true).
  - Never commits credentials: reads OAuth client secrets & token from untracked paths or env vars.

Install optional upload dependencies when enabling YouTube publishing:
  pip install google-api-python-client google-auth-oauthlib

Usage:
  python scripts/upload_youtube.py --video out/01-short-01-final.mp4 --meta factory/stories/01/short-01-meta.json
  python scripts/upload_youtube.py --video out/01-short-01-final.mp4 --title "..." --description "..." --privacy private
"""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import sys

SCOPES = ["https://www.googleapis.com/auth/youtube.upload"]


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
    ap.add_argument("--made-for-kids", default=os.environ.get("YOUTUBE_MADE_FOR_KIDS", "true"))
    ap.add_argument("--client-secrets", type=Path, default=Path(os.environ.get("YOUTUBE_CLIENT_SECRETS", "client_secret.json")))
    ap.add_argument("--token", type=Path, default=Path(os.environ.get("YOUTUBE_TOKEN_PATH", "youtube_token.json")))
    args = ap.parse_args()

    if not args.video.exists():
        raise SystemExit(f"ERROR: Video file not found: {args.video}")

    meta = json.loads(args.meta.read_text(encoding="utf-8")) if args.meta else {}
    title = (args.title or meta.get("title") or args.video.stem)[:100]
    description = args.description or meta.get("description", "")
    tags = [t.strip() for t in args.tags.split(",") if t.strip()] if args.tags else meta.get("tags", [])
    category_id = str(meta.get("categoryId", args.category_id))
    made_for_kids = str(args.made_for_kids).lower() in ("1", "true", "yes")

    creds = get_credentials(args.client_secrets, args.token)

    from googleapiclient.discovery import build
    from googleapiclient.http import MediaFileUpload

    youtube = build("youtube", "v3", credentials=creds)
    status_body: dict = {
        "privacyStatus": "private" if args.publish_at else args.privacy,
        "selfDeclaredMadeForKids": made_for_kids,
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
    print(json.dumps({
        "video_id": video_id,
        "url": f"https://youtube.com/shorts/{video_id}",
        "privacy": status_body["privacyStatus"],
        "publish_at": args.publish_at,
        "made_for_kids": made_for_kids,
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
