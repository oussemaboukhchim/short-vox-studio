"""Regression tests for upload recovery and factory delivery gates, without network calls."""
import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import factory_cli
from upload_youtube import deliver
from verify_video import file_sha256
from youtube_transfer import confirm_status, utc_timestamp


class Response:
    def __init__(self, code, body=None, headers=None):
        self.status_code = code
        self.body = body or {}
        self.headers = headers or {}

    def json(self):
        return self.body


class DeliveryTests(unittest.TestCase):
    def setUp(self):
        temporary = TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.directory = Path(temporary.name)
        self.video = self.directory / "final.mp4"
        self.video.write_bytes(b"test media")
        self.receipt = self.directory / "receipt.json"
        self.verification = self.directory / "verification.json"
        self.when = utc_timestamp(datetime.now(timezone.utc))
        self.digest = file_sha256(self.video)
        self.verification.write_text(json.dumps({"ok": True, "profile": "short", "sha256": self.digest, "verified_at": self.when}))

    def test_retries_same_transfer_and_confirms_only_server_status(self):
        uri = "https://www.googleapis.com/upload/youtube/v3/videos?upload_id=fake"
        requested = "2099-01-01T12:00:00Z"
        options = argparse.Namespace(video=self.video, publish_at=requested, verification=self.verification,
            existing_video_id=None, schedule_after_verification=False, privacy="public", thumbnail=None, client_secrets=None, token=None)
        http = Mock()
        http.post.return_value = Response(200, headers={"Location": uri})
        http.put.side_effect = [OSError("interrupted"), Response(308, headers={"Range": "bytes=0-3"}),
                                Response(200, {"id": "abcdefghijk", "status": {"privacyStatus": "private"}})]
        http.get.side_effect = [Response(200, {"items": [{"id": "abcdefghijk", "status": {"privacyStatus": "private"}}]}),
                                Response(200, {"items": [{"id": "abcdefghijk", "status": {"privacyStatus": "private", "publishAt": requested}}]})]
        session = Mock()
        session.return_value.__enter__ = Mock(return_value=http)
        session.return_value.__exit__ = Mock(return_value=False)

        def run():
            return deliver(options, self.receipt, "Title", "", [], "27", False, True, session)

        with patch("upload_youtube.get_credentials"):
            with self.assertRaises(OSError):
                run()
            self.assertEqual(json.loads(self.receipt.read_text())["session_uri"], uri)
            with self.assertRaisesRegex(ValueError, "did not confirm.*publishAt"):
                run()
            pending = json.loads(self.receipt.read_text())
            self.assertEqual(pending["video_id"], "abcdefghijk")
            self.assertNotIn("confirmed_at", pending)
            self.assertEqual(run()["publish_at"], requested)
            self.assertEqual(run()["privacy"], "private")
        self.assertEqual(http.post.call_count, 1)
        self.assertEqual(http.put.call_args_list[-1].kwargs["headers"]["Content-Range"], "bytes 4-9/10")
        self.assertEqual(http.get.call_count, 2)

    def test_factory_requires_matching_evidence_and_all_checkpoints(self):
        state_path = self.directory / "state.json"
        short = {"id": "01-short-02", "status": "IN_PROGRESS", "completed_steps": factory_cli.STEPS[:-2]}
        state_path.write_text(json.dumps({"stories": [{"id": "01", "title": "Title", "source_file": "source", "shorts": [short]}]}))
        checkpoint = argparse.Namespace(short_id=short["id"], step="VERIFIED", verification=self.verification,
            receipt=None, local_delivery=None, agent=None, note="")
        end = argparse.Namespace(short_id=short["id"], status="DONE", delivery=None, agent=None, note="")
        with patch.multiple(factory_cli, FACTORY_DIR=self.directory, STATE_PATH=state_path,
                            REPORTS_DIR=self.directory / "reports", LEDGER_PATH=self.directory / "LEDGER.md"):
            with self.assertRaisesRegex(SystemExit, "DONE requires"):
                factory_cli.cmd_exit(end)
            factory_cli.cmd_checkpoint(checkpoint)
            checkpoint.step = "DELIVERED"
            with self.assertRaisesRegex(SystemExit, "DELIVERED requires"):
                factory_cli.cmd_checkpoint(checkpoint)
            checkpoint.receipt = self.receipt
            status = {"privacyStatus": "private", "publishAt": "2099-01-01T12:00:00Z"}
            receipt = {"schema": 1, "video_id": "abcdefghijk", "confirmed_at": self.when, "verified_at": self.when,
                       "video_sha256": "0" * 64, "profile": "short", "expected": status, "status": status}
            self.receipt.write_text(json.dumps(receipt))
            with self.assertRaisesRegex(SystemExit, "does not match"):
                factory_cli.cmd_checkpoint(checkpoint)
            self.receipt.write_text(json.dumps({**receipt, "video_sha256": self.digest, "session_uri": "private"}))
            factory_cli.cmd_checkpoint(checkpoint)
            factory_cli.cmd_exit(end)
        state = state_path.read_text()
        self.assertNotIn("session_uri", state)
        self.assertIn('"status": "DONE"', state)

    def test_server_status_accepts_equivalent_timezone(self):
        confirm_status({"privacyStatus": "private", "publishAt": "2099-01-01T13:00:00+01:00"},
                       {"privacyStatus": "private", "publishAt": "2099-01-01T12:00:00Z"})


if __name__ == "__main__":
    unittest.main()
