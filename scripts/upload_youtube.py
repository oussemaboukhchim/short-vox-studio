"""Upload a finished MP4 (Short or Long 16:9) to YouTube via YouTube Data API v3 (OAuth 2.0).

YPP-safe defaults:
  - Uploads as `private` unless `--privacy public|unlisted` or `--publish-at <ISO8601>` is given.
  - `--made-for-kids` defaults to `false` (general audience — preserves comments, notifications, end screens & full RPM).
  - `--synthetic-media` defaults to `true` (`status.containsSyntheticMedia = true` for realistic AI visuals / AI narration).
  - Blocks modern-book copyright attribution phrases in title/description unless `--allow-modern-book-credit` is passed.
  - Never commits credentials: reads OAuth client secrets & token from untracked paths or env vars.

Install the dependencies in requirements.txt before enabling YouTube publishing.

Usage:
  python scripts/upload_youtube.py --video out/01-short-01-final.mp4 --meta factory/stories/01/short-01-meta.json
  python scripts/upload_youtube.py --video out/salman-microdoc/salman-microdoc-1080p.mp4 --meta out/salman-microdoc/salman-meta.json --thumbnail out/salman-microdoc/miniature-salman-1.jpg
"""
from __future__ import annotations

import argparse
from datetime import datetime, timedelta, timezone
import hashlib
import json
import os
from pathlib import Path
import re

from env_utils import load_dotenv_if_present
from verify_video import file_sha256, verify_video
from youtube_transfer import (
    API, confirm_status, confirmed_delivery, read_timestamp, response_status,
    resumable_upload, save_receipt, utc_timestamp,
)

REPO_ROOT = Path(__file__).resolve().parent.parent
TRACKED_DIRS = ("factory", "src", "scripts", "references", "tests", ".agents")


def ensure_private_receipt_path(path: Path) -> None:
    """Prevent storing private resumable upload receipts inside Git-tracked source folders."""
    try:
        rel = path.resolve().relative_to(REPO_ROOT.resolve())
    except ValueError:
        return
    if rel.parts and rel.parts[0] in TRACKED_DIRS:
        raise ValueError(
            f"Refusing to write private YouTube receipt inside tracked folder '{rel.parts[0]}/': {path}. "
            "Store receipts under out/ or private storage outside Git."
        )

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
            "Run: pip install -r requirements.txt"
        ) from e

    cloud_token = os.environ.get("YOUTUBE_TOKEN")
    cloud_client = os.environ.get("OAUTH_YOUTUBE_CLIENT")
    if cloud_token or cloud_client:
        try:
            token = json.loads(cloud_token or "")
            config = json.loads(cloud_client or "")
            client = config.get("installed") or config["web"]
            creds = Credentials(
                token=token.get("access_token") or token.get("token"),
                refresh_token=token["refresh_token"], token_uri="https://oauth2.googleapis.com/token",
                client_id=client["client_id"], client_secret=client["client_secret"],
                scopes=token.get("scope", "").split() or SCOPES,
            )
        except (AttributeError, KeyError, TypeError, ValueError):
            raise SystemExit("ERROR: Cloud YouTube OAuth configuration is incomplete or invalid.") from None
        creds.refresh(Request())
        return creds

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
        save_receipt(token_path, json.loads(creds.to_json()))

    return creds


def main() -> None:
    load_dotenv_if_present(REPO_ROOT)
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--video", type=Path, required=True)
    ap.add_argument("--meta", type=Path, default=None, help="JSON file with {title, description, tags, categoryId}")
    ap.add_argument("--title", default=None)
    ap.add_argument("--description", default="")
    ap.add_argument("--tags", default="", help="Comma-separated tags")
    ap.add_argument("--category-id", default="27", help="YouTube category ID (27 = Education)")
    ap.add_argument("--privacy", choices=["private", "unlisted", "public"], default=os.environ.get("YOUTUBE_DEFAULT_PRIVACY", "private"))
    scheduling = ap.add_mutually_exclusive_group()
    scheduling.add_argument("--publish-at", help="RFC 3339 schedule time (forces private visibility)")
    scheduling.add_argument("--schedule-after-verification", action="store_true", help="Schedule 13 h 15 after verification; use the upload time if that slot is too close")
    ap.add_argument("--verification", type=Path, help="Successful verify_video.py report for this final MP4")
    ap.add_argument("--receipt", type=Path, help="Private resumable receipt path (defaults to out/<video>-youtube-receipt-v1.json)")
    ap.add_argument("--existing-video-id", help="Recover a known YouTube video ID without initiating a new upload")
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

    try:
        from filelock import FileLock, Timeout
        from google.auth.transport.requests import AuthorizedSession
        from google.auth.exceptions import GoogleAuthError
        from requests import RequestException
    except ImportError:
        raise SystemExit("ERROR: Install the YouTube dependencies in requirements.txt.") from None

    default_receipt = REPO_ROOT / "out" / f"{args.video.stem}-youtube-receipt-v1.json"
    path = args.receipt or default_receipt
    try:
        ensure_private_receipt_path(path)
    except ValueError as error:
        raise SystemExit(f"ERROR: {error}") from None
    path.parent.mkdir(parents=True, exist_ok=True)
    try:
        with FileLock(f"{path}.lock", timeout=0, mode=0o600):
            result = deliver(args, path, title, description, tags, category_id, made_for_kids, contains_synthetic_media, AuthorizedSession)
    except Timeout:
        raise SystemExit("ERROR: Another process is using this upload receipt.") from None
    except (KeyError, OSError, ValueError) as error:
        raise SystemExit(f"ERROR: {error}") from None
    except (GoogleAuthError, RequestException) as error:
        raise SystemExit(f"ERROR: YouTube request failed ({type(error).__name__}). Retry with the same receipt.") from None
    print(json.dumps(result, ensure_ascii=False, indent=2))


def delivery_result(receipt: dict) -> dict:
    result = confirmed_delivery(receipt)
    result.update(made_for_kids=receipt["status"].get("selfDeclaredMadeForKids"),
                  contains_synthetic_media=receipt["status"].get("containsSyntheticMedia"),
                  thumbnail_uploaded=receipt.get("thumbnail_uploaded", False))
    return result


def deliver(args, path: Path, title: str, description: str, tags: list[str], category_id: str,
            made_for_kids: bool, contains_synthetic_media: bool, session_factory) -> dict:
    digest = file_sha256(args.video)
    when = read_timestamp(args.publish_at).isoformat().replace("+00:00", "Z") if args.publish_at else None
    status_body = {
        "privacyStatus": "private" if when or args.schedule_after_verification else args.privacy,
        "selfDeclaredMadeForKids": made_for_kids, "containsSyntheticMedia": contains_synthetic_media,
    }
    snippet = {"title": title, "description": description, "tags": tags, "categoryId": category_id,
               "defaultLanguage": "ar", "defaultAudioLanguage": "ar"}
    intent = {"snippet": snippet, "status": status_body, "publish_at": when,
              "schedule_after_verification": args.schedule_after_verification}
    intent_hash = hashlib.sha256(json.dumps(intent, sort_keys=True).encode()).hexdigest()
    receipt = json.loads(path.read_text(encoding="utf-8")) if path.exists() else None
    if receipt is not None:
        if receipt.get("schema") != 1 or receipt.get("video_sha256") != digest or receipt.get("intent_hash") != intent_hash:
            raise ValueError("This receipt belongs to another video or publication request. Use the original inputs and receipt.")
    else:
        verification = json.loads(args.verification.read_text(encoding="utf-8")) if args.verification else verify_video(args.video)
        if verification.get("ok") is not True or verification.get("sha256") != digest or verification.get("profile") not in ("short", "long"):
            raise ValueError("A successful Short or Long verification for the same MP4 is required.")
        verified = read_timestamp(verification.get("verified_at"))
        now = datetime.now(timezone.utc)
        if verified > now:
            raise ValueError("Verification timestamp is in the future.")
        if args.schedule_after_verification:
            delay = timedelta(hours=13, minutes=15)
            target = verified + delay
            if target <= now + timedelta(minutes=1):
                target = now.replace(microsecond=0) + timedelta(seconds=1) + delay
            when = utc_timestamp(target)
        if when and not args.existing_video_id and read_timestamp(when) <= now:
            raise ValueError("The requested publishAt is in the past.")
        expected = {**status_body, **({"publishAt": when} if when else {})}
        receipt = {"schema": 1, "video_sha256": digest, "intent_hash": intent_hash,
                   "profile": verification["profile"], "verified_at": verification["verified_at"], "expected": expected}

    if args.existing_video_id:
        if not re.fullmatch(r"[A-Za-z0-9_-]{11}", args.existing_video_id):
            raise ValueError("Invalid existing YouTube video ID.")
        if receipt.get("video_id") not in (None, args.existing_video_id):
            raise ValueError("The receipt already belongs to a different YouTube video ID.")
        receipt["video_id"] = args.existing_video_id
        receipt.pop("session_uri", None)
        save_receipt(path, receipt)

    thumbnail_digest = file_sha256(args.thumbnail) if args.thumbnail else None
    upload_thumbnail = thumbnail_digest is not None and receipt.get("thumbnail_sha256") != thumbnail_digest
    if receipt.get("confirmed_at") and not upload_thumbnail:
        return delivery_result(receipt)

    with session_factory(get_credentials(args.client_secrets, args.token)) as http:
        if not receipt.get("video_id"):
            response = resumable_upload(http, args.video, {"snippet": snippet, "status": receipt["expected"]}, path, receipt)
            video_id = response.get("id")
            if not isinstance(video_id, str) or not re.fullmatch(r"[A-Za-z0-9_-]{11}", video_id):
                raise ValueError("YouTube did not return a valid video ID. Keep the existing receipt.")
            receipt.update(video_id=video_id, status=response.get("status") or {})
            receipt.pop("session_uri", None)
            save_receipt(path, receipt)

        video_id = receipt["video_id"]
        if not receipt.get("confirmed_at"):
            try:
                confirm_status(receipt.get("status", {}), receipt["expected"])
            except ValueError:
                status_response = http.get(f"{API}/videos", params={"part": "status", "id": video_id}, timeout=60)
                response_status(status_response, "status verification", (200,))
                items = status_response.json().get("items", [])
                receipt["status"] = next((item.get("status", {}) for item in items if item.get("id") == video_id), {})
                save_receipt(path, receipt)
                confirm_status(receipt["status"], receipt["expected"])
            receipt["url"] = f"https://youtube.com/shorts/{video_id}" if receipt["profile"] == "short" else f"https://youtu.be/{video_id}"
            receipt["confirmed_at"] = utc_timestamp(datetime.now(timezone.utc))
            save_receipt(path, receipt)

        if upload_thumbnail:
            thumb_mime = "image/png" if args.thumbnail.suffix.lower() == ".png" else "image/jpeg"
            with args.thumbnail.open("rb") as thumbnail:
                response = http.post(
                    "https://www.googleapis.com/upload/youtube/v3/thumbnails/set",
                    params={"videoId": video_id, "uploadType": "media"}, data=thumbnail,
                    headers={"Content-Type": thumb_mime}, timeout=120,
                )
            response_status(response, "thumbnail upload", (200, 201))
            receipt["thumbnail_uploaded"] = True
            receipt["thumbnail_sha256"] = thumbnail_digest
            save_receipt(path, receipt)

    return delivery_result(receipt)


if __name__ == "__main__":
    main()
