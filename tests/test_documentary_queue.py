"""No media calls; verify format isolation and documentary evidence gates."""
import argparse
import contextlib
import io
import json
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import factory_cli as cli

def item(id, fmt, status="TODO", documentary=False):
    obj = {"id": id, "format": fmt, "status": status, "completed_steps": ["SCRIPT_READY"], "title": id}
    if documentary:
        obj.update(documentary_target_minutes=22, documentary_plan_file="plan.json", script_file="script.txt")
    return obj

def state(*items):
    return {"stories": [{"id": "01", "title": "First", "source_file": "chapter1.txt", "scripts_status": "READY", "shorts": list(items)}, {"id": "02", "title": "Second", "source_file": "chapter2.txt", "scripts_status": "PENDING", "shorts": []}]}

class DocumentaryQueueTests(unittest.TestCase):
    def next(self, fmt, data):
        out = io.StringIO()
        with patch.object(cli, "load_state", return_value=data), patch.object(cli, "collect_studio_inventory", return_value={}), patch.object(cli, "detect_unregistered_scripts", return_value=None), patch.object(cli, "check_physical_artifacts", return_value={} ), contextlib.redirect_stdout(out):
            cli.cmd_next(argparse.Namespace(format=fmt, full_inventory=False))
        return json.loads(out.getvalue())

    def test_short_skips_long_in_progress(self):
        data = state(item("01-long-01", "long", "IN_PROGRESS", True), item("01-short-01", "short"))
        result = self.next("short", data)
        self.assertEqual((result["action"], result["short_id"]), ("START_SHORT", "01-short-01"))

    def test_long_skips_short_and_resumes(self):
        data = state(item("01-short-01", "short", "IN_PROGRESS"), item("01-long-01", "long", "IN_PROGRESS", True))
        result = self.next("long", data)
        self.assertEqual((result["action"], result["short_id"]), ("RESUME_LONG", "01-long-01"))
        self.assertNotIn(cli.SHORT_WRITING_SKILL, result["stage_context"]["docs"])

    def test_long_skips_legacy_and_finds_chapter(self):
        data = state(item("07-long-01", "long"))
        result = self.next("long", data)
        self.assertEqual((result["action"], result["story_id"]), ("GENERATE_LONG", "02"))
        self.assertEqual(result["deferred_legacy"][0]["id"], "07-long-01")
        self.assertEqual(self.next("short", data)["action"], "GENERATE_SCRIPTS")

    def test_new_documentary_is_selected(self):
        result = self.next("long", state(item("01-long-01", "long", documentary=True)))
        self.assertEqual((result["action"], result["short_id"]), ("START_LONG", "01-long-01"))
        self.assertEqual(result["documentary_target_minutes"], 22)

    def test_blocked_documentary_is_selected_to_resume(self):
        result = self.next("long", state(item("01-long-01", "long", "BLOCKED", True)))
        self.assertEqual(result["action"], "RESUME_LONG")

    def test_enter_rejects_wrong_format(self):
        data = state(item("01-short-01", "short"))
        with patch.object(cli, "load_state", return_value=data), patch.object(cli, "advisory_file_lock", return_value=contextlib.nullcontext()):
            with self.assertRaisesRegex(ValueError, "not format"):
                cli.cmd_enter(argparse.Namespace(short_id="01-short-01", format="long", agent="tester", mode="local", force=False))

    def test_enter_guard_is_per_format_and_does_not_reclaim_other_format(self):
        data = state(item("01-short-01", "short", "IN_PROGRESS"), item("01-long-01", "long", documentary=True))
        with patch.object(cli, "load_state", return_value=data), patch.object(cli, "advisory_file_lock", return_value=contextlib.nullcontext()), patch.object(cli, "save_state"), patch.object(cli, "write_report", return_value="report"), patch.object(cli, "append_ledger"), contextlib.redirect_stdout(io.StringIO()):
            cli.cmd_enter(argparse.Namespace(short_id="01-long-01", format="long", agent="tester", mode="local", force=False, note=""))
        self.assertEqual(data["stories"][0]["shorts"][0]["status"], "IN_PROGRESS")
        self.assertEqual(data["stories"][0]["shorts"][1]["status"], "IN_PROGRESS")

    def test_verification_rejects_micro_film(self):
        sh = item("01-long-01", "long", documentary=True)
        sh["completed_steps"] = cli.STEPS[:cli.STEPS.index("VERIFIED")]
        data = state(sh)
        payload = {"ok": True, "profile": "long", "sha256": "0" * 64, "video":{"duration_s": 180}}
        with patch.object(cli, "load_state", return_value=data), patch.object(cli, "advisory_file_lock", return_value=contextlib.nullcontext()), patch.object(Path, "read_text", return_value=json.dumps(payload)):
            with self.assertRaisesRegex(SystemExit, "15–45 minutes"):
                cli.cmd_checkpoint(argparse.Namespace(short_id=sh["id"], step="VERIFIED", verification=Path("proof.json"), skip_prereq_check=False))
        self.assertNotIn("verification", sh)

if __name__ == "__main__":
    unittest.main()
