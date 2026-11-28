"""Persist resumable YouTube transfers and validate server-confirmed delivery."""
from __future__ import annotations

from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import tempfile
from urllib.parse import urlsplit

API = "https://www.googleapis.com/youtube/v3"
UPLOAD = "https://www.googleapis.com/upload/youtube/v3/videos"
CHUNK_SIZE = 8 * 1024 * 1024


def read_timestamp(value: str) -> datetime:
    if not isinstance(value, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})", value):
        raise ValueError("Expected a timezone-aware RFC 3339 timestamp.")
    return datetime.fromisoformat(value.replace("Z", "+00:00")).astimezone(timezone.utc)


def utc_timestamp(value: datetime) -> str:
    return value.isoformat(timespec="seconds").replace("+00:00", "Z")


def save_receipt(path: Path, data: dict) -> None:
    # NamedTemporaryFile is private even when the output directory is shared.
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False) as stream:
        temporary = Path(stream.name)
        try:
            json.dump(data, stream, ensure_ascii=False, indent=2)
            stream.write("\n")
            stream.flush()
            os.fsync(stream.fileno())
        except BaseException:
            stream.close()
            temporary.unlink(missing_ok=True)
            raise
    try:
        temporary.replace(path)
    finally:
        temporary.unlink(missing_ok=True)


def response_status(response, operation: str, allowed: tuple[int, ...]) -> None:
    if response.status_code not in allowed:
        raise ValueError(f"YouTube {operation} returned HTTP {response.status_code}. The receipt was retained for recovery.")


def accepted_bytes(response, size: int) -> int:
    value = response.headers.get("Range")
    if not value:
        return 0
    match = re.fullmatch(r"bytes=0-(\d+)", value)
    if not match or int(match[1]) + 1 >= size:
        raise ValueError("YouTube reported an invalid upload offset.")
    return int(match[1]) + 1


def validate_session_uri(uri: str) -> str:
    url = urlsplit(uri)
    if url.scheme != "https" or url.netloc not in ("www.googleapis.com", "youtube.googleapis.com", "upload.youtube.com"):
        raise ValueError("Unexpected host in the YouTube resumable session URI.")
    return uri


def resumable_upload(http, video: Path, body: dict, path: Path, receipt: dict) -> dict:
    size = video.stat().st_size
    if "session_uri" in receipt:
        uri = validate_session_uri(receipt["session_uri"])
        response = http.put(uri, headers={"Content-Range": f"bytes */{size}"}, data=b"", timeout=120, allow_redirects=False)
        if response.status_code in (404, 410):
            raise ValueError("The upload session expired. Recover the original video ID before starting a replacement upload.")
        response_status(response, "resume", (200, 201, 308))
        if response.status_code in (200, 201):
            return response.json()
        offset = accepted_bytes(response, size)
    else:
        response = http.post(
            UPLOAD, params={"uploadType": "resumable", "part": "snippet,status"}, json=body,
            headers={"X-Upload-Content-Length": str(size), "X-Upload-Content-Type": "video/mp4"},
            timeout=60, allow_redirects=False,
        )
        response_status(response, "session creation", (200, 201))
        uri = response.headers.get("Location")
        if not uri:
            raise ValueError("YouTube did not return a resumable session URI.")
        receipt["session_uri"] = validate_session_uri(uri)
        save_receipt(path, receipt)
        offset = 0

    with video.open("rb") as source:
        while offset < size:
            source.seek(offset)
            chunk = source.read(min(CHUNK_SIZE, size - offset))
            if not chunk:
                break
            final_byte = offset + len(chunk) - 1
            response = http.put(
                uri, data=chunk, timeout=120, allow_redirects=False,
                headers={"Content-Type": "video/mp4", "Content-Range": f"bytes {offset}-{final_byte}/{size}"},
            )
            response_status(response, "transfer", (200, 201, 308))
            if response.status_code in (200, 201):
                return response.json()
            next_offset = accepted_bytes(response, size)
            if not offset < next_offset <= final_byte + 1:
                raise ValueError("YouTube reported an invalid or stalled upload offset. Retry with the same receipt.")
            offset = next_offset
    raise ValueError("The transfer ended without receiving a video ID. Retry with the same receipt.")


def confirm_status(status: dict, expected: dict) -> None:
    if status.get("privacyStatus") != expected["privacyStatus"]:
        raise ValueError("YouTube did not confirm the requested privacy. Delivery remains pending.")
    requested = expected.get("publishAt")
    reported = status.get("publishAt")
    if requested and (not reported or read_timestamp(reported) != read_timestamp(requested)):
        raise ValueError("YouTube did not confirm the requested publishAt. Delivery remains pending.")
    if not requested and reported:
        raise ValueError("YouTube reports an unexpected publishAt. Delivery remains pending.")


def confirmed_delivery(receipt: dict) -> dict:
    if receipt.get("schema") != 1 or not receipt.get("confirmed_at"):
        raise ValueError("A confirmed YouTube receipt is required.")
    video_id = receipt.get("video_id")
    if not isinstance(video_id, str) or not re.fullmatch(r"[A-Za-z0-9_-]{11}", video_id):
        raise ValueError("Invalid YouTube video ID in receipt.")
    confirm_status(receipt["status"], receipt["expected"])
    if not re.fullmatch(r"[0-9a-f]{64}", receipt.get("video_sha256", "")):
        raise ValueError("Missing or invalid video fingerprint in receipt.")
    read_timestamp(receipt["confirmed_at"])
    url = f"https://youtube.com/shorts/{video_id}" if receipt.get("profile") == "short" else f"https://youtu.be/{video_id}"
    return {"video_id": video_id, "url": url, "privacy": receipt["status"]["privacyStatus"],
            "publish_at": receipt["status"].get("publishAt"), "confirmed_at": receipt["confirmed_at"],
            "video_sha256": receipt["video_sha256"]}
