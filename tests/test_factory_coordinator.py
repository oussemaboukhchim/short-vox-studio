"""Comprehensive regression tests for factory_cli: manifests, locks, checkpoints, invalidation, progressive context, long-form, and scoped git."""
from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor
from contextlib import redirect_stdout
from datetime import datetime, timezone
import io
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import factory_cli
from verify_video import file_sha256
from youtube_transfer import utc_timestamp


def capture_json(fn, args) -> dict:
    buf = io.StringIO()
    with redirect_stdout(buf):
        fn(args)
    return json.loads(buf.getvalue())


class FactoryCoordinatorTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.factory_dir = self.root / "factory"
        self.state_path = self.factory_dir / "state.json"
        self.ledger_path = self.factory_dir / "LEDGER.md"
        self.reports_dir = self.factory_dir / "reports"
        self.stories_dir = self.factory_dir / "stories"
        self.refs_dir = self.root / "references"
        self.public_dir = self.root / "public"
        self.factory_dir.mkdir(parents=True, exist_ok=True)
        self.stories_dir.mkdir(parents=True, exist_ok=True)
        self.refs_dir.mkdir(parents=True, exist_ok=True)
        (self.public_dir / "audio").mkdir(parents=True, exist_ok=True)

        # Seed two stories
        self.state_path.write_text(
            json.dumps({
                "version": 1,
                "min_score": 8.0,
                "updated_at": factory_cli.utc_now(),
                "stories": [
                    {
                        "id": "01",
                        "title": "خالد بن الوليد",
                        "source_file": "Rijel hawla al rassoul/01 - خالد بن الوليد.txt",
                        "scripts_status": "PENDING",
                        "scripts_source": None,
                        "scripts_file": "factory/stories/01/scripts.json",
                        "shorts": [],
                    },
                    {
                        "id": "15",
                        "title": "جعفر بن أبي طالب",
                        "source_file": "Rijel hawla al rassoul/15 - جعفر بن أبي طالب.txt",
                        "scripts_status": "PENDING",
                        "scripts_source": None,
                        "scripts_file": "factory/stories/15/scripts.json",
                        "shorts": [],
                    },
                ],
            }),
            encoding="utf-8",
        )

    def _patch_factory(self):
        return patch.multiple(
            factory_cli,
            ROOT=self.root,
            FACTORY_DIR=self.factory_dir,
            STATE_PATH=self.state_path,
            LEDGER_PATH=self.ledger_path,
            REPORTS_DIR=self.reports_dir,
            STORY_SCRIPTS_DIR=self.stories_dir,
            REFERENCES_DIR=self.refs_dir,
            AUDIO_CATALOG_PATH=self.public_dir / "audio" / "catalog.json",
        )

    def _reviewed_item(self, short_id, title="Test", score=9.0):
        # Synthetic evidence only; not a historical or editorial approval.
        rel = f"factory/stories/01/{short_id}.txt"
        path = self.root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text("[warm] سؤال أول.\nحدث جديد.\nنتيجة واضحة.", encoding="utf-8")
        return {
            "id": short_id, "title": title, "score": score, "editorial_pass": True,
            "script_file": rel,
            "sources": [{"book": "Synthetic fixture", "reference": "fixture:1", "corroborates": "synthetic event"}],
            "editorial_review": {
                "review_mode": "separate_self_review", "script_sha256": file_sha256(path), "reviewed_title": title,
                "cold_read_summary": "Synthetic story", "promise": "Test introduction",
                "opening_excerpt": "سؤال أول.", "progression": [{"excerpt": "حدث جديد.", "audience_effect": "New info"}],
                "closing_excerpt": "نتيجة واضحة.", "payoff": "Synthetic result",
                "main_objection": "Synthetic objection", "objection_resolution": "Synthetic revision",
                "source_checks": [{"excerpt": "حدث جديد.", "reference": "fixture:1", "finding": "Synthetic finding"}],
            },
        }

    def test_register_scripts_list_json_strict_editorial_pass_and_preservation(self):
        script_txt = self.stories_dir / "01" / "01-short-01.txt"
        script_txt.parent.mkdir(parents=True, exist_ok=True)
        script_txt.write_text("نص تجريبي", encoding="utf-8")

        # 1. Missing editorial_pass must FAIL on new AI manifest
        bad_manifest = self.stories_dir / "01" / "bad.json"
        bad_manifest.write_text(json.dumps([
            {"id": "01-short-01", "title": "Test", "score": 9.0, "script_file": "factory/stories/01/01-short-01.txt"}
        ]), encoding="utf-8")

        with self._patch_factory():
            with self.assertRaisesRegex(ValueError, "missing explicit boolean 'editorial_pass'"):
                factory_cli.cmd_register_scripts(argparse.Namespace(story="01", file=str(bad_manifest)))

            # 2. List JSON with explicit editorial_pass succeeds (fixes AttributeError bug!)
            good_list = self.stories_dir / "01" / "scripts.json"
            good_list.write_text(json.dumps([
                self._reviewed_item("01-short-01", "Short 1"),
                {"id": "01-short-02", "title": "Short 2", "score": 9.5, "editorial_pass": False},
            ]), encoding="utf-8")
            res = capture_json(factory_cli.cmd_register_scripts, argparse.Namespace(story="01", file=str(good_list)))
            self.assertEqual(res["selected_todo"], 1)
            self.assertEqual(res["skipped_below_threshold"], 1)

            # Claim 01-short-01 so it becomes IN_PROGRESS
            factory_cli.cmd_enter(argparse.Namespace(short_id="01-short-01", agent="agent-a", mode="local", note="", force=False))

            # 3. Re-register a manifest that omits 01-short-01 -> MUST preserve IN_PROGRESS short!
            updated = self.stories_dir / "01" / "scripts-v2.json"
            updated.write_text(json.dumps({
                "manual": False,
                "shorts": [self._reviewed_item("01-short-03", "Short 3", 8.5)],
            }), encoding="utf-8")
            res2 = capture_json(factory_cli.cmd_register_scripts, argparse.Namespace(story="01", file=str(updated)))
            self.assertEqual(res2["preserved_unlisted"], 2)
            state = factory_cli.load_state()
            ids = {s["id"] for s in state["stories"][0]["shorts"]}
            self.assertEqual(ids, {"01-short-01", "01-short-02", "01-short-03"})

    def test_short_review_gate_requires_evidence_and_rejects_changed_text(self):
        item = self._reviewed_item("01-short-01")
        manifest = self.stories_dir / "01" / "scripts.json"
        args = argparse.Namespace(story="01", file=str(manifest))
        with self._patch_factory():
            old = dict(item)
            old["editorial_review"] = {"cold_read_summary": "Self-assigned 9/10"}
            manifest.write_text(json.dumps({"shorts": [old]}), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "editorial_review.promise"):
                factory_cli.cmd_register_scripts(args)
            self.assertEqual(factory_cli.load_state()["stories"][0]["shorts"], [])
            bad = json.loads(json.dumps(item))
            bad["editorial_review"]["source_checks"][0]["excerpt"] = "Unsupported invented phrase"
            manifest.write_text(json.dumps({"shorts": [bad]}), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "source_checks"):
                factory_cli.cmd_register_scripts(args)
            manifest.write_text(json.dumps({"shorts": [item]}), encoding="utf-8")
            factory_cli.cmd_register_scripts(args)
            result = capture_json(factory_cli.cmd_review_short, argparse.Namespace(short_id="01-short-01"))
            self.assertEqual(result["review_evidence"], "STRUCTURAL_PASS")
            (self.root / item["script_file"]).write_text("Rewritten without further review", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "stale"):
                factory_cli.cmd_review_short(argparse.Namespace(short_id="01-short-01"))
            with self.assertRaisesRegex(ValueError, "stale"):
                factory_cli.cmd_checkpoint(argparse.Namespace(short_id="01-short-01", step="TTS_DONE"))

    def test_abu_musa_draft_rejects_old_self_score_revised_example_has_structural_evidence(self):
        repo = Path(__file__).resolve().parents[1]
        raw = json.loads((repo / "tests/fixtures/abu-musa-original-review.json").read_text(encoding="utf-8"))
        original = repo / "tests/fixtures/abu-musa-original.txt"
        candidate = self.root / raw["script_file"]
        candidate.parent.mkdir(parents=True, exist_ok=True)
        candidate.write_bytes(original.read_bytes())
        with self._patch_factory():
            with self.assertRaisesRegex(ValueError, "editorial_review.promise"):
                factory_cli.validate_short_review(raw, raw["id"], candidate.parent)
            # Isolated fixture, never mutate the live episode. This tests the evidence
            # contract, not the actual source truth or quality of an independent review.
            candidate.write_bytes((repo / "tests/fixtures/abu-musa-revision.txt").read_bytes())
            raw["sources"].append({"book": "صحيح مسلم", "reference": "1816", "corroborates": "Attribution to Abu Burda"})
            bk = raw["sources"][0]["reference"]
            narration = [line for line in candidate.read_text(encoding="utf-8").splitlines() if not line.startswith("[")]
            raw["editorial_review"] = {
                "review_mode": "separate_self_review", "reviewed_title": raw["title"],
                "script_sha256": file_sha256(candidate), "cold_read_summary": "From hardship to reluctance to tell.",
                "promise": "Why dislike telling the experience?",
                "opening_excerpt": narration[0],
                "progression": [
                    {"excerpt": narration[1], "audience_effect": "Identity and context of shared journey."},
                    {"excerpt": narration[3], "audience_effect": "The cause of the name becomes clear."},
                    {"excerpt": narration[4], "audience_effect": "The recorded statement brings the question back."},
                ],
                "closing_excerpt": narration[-1], "payoff": "The narrator's attributed interpretation, not an invented motive.",
                "main_objection": "Unattested inner thought and repeated hardship.",
                "objection_resolution": "Use the attested utterance; keep the transmitter's interpretation.",
                "source_checks": [
                    {"excerpt": narration[1], "reference": bk, "finding": "Six, camel, expedition."},
                    {"excerpt": narration[2], "reference": bk, "finding": "Injured feet, nails, cloth."},
                    {"excerpt": narration[3], "reference": bk, "finding": "Name of expedition."},
                    {"excerpt": narration[4], "reference": bk, "finding": "Statement after recounting."},
                    {"excerpt": narration[-1], "reference": "1816", "finding": "Attribution and qualified interpretation."},
                ],
            }
            self.assertEqual(factory_cli.validate_short_review(raw, raw["id"], candidate.parent), file_sha256(candidate))

    def test_manual_short_still_needs_no_evidence(self):
        manifest = self.stories_dir / "01" / "scripts.json"
        manifest.parent.mkdir(parents=True, exist_ok=True)
        manifest.write_text(json.dumps({"manual": True, "shorts": [{"id": "01-short-01", "title": "Manual"}]}), encoding="utf-8")
        with self._patch_factory():
            factory_cli.cmd_register_scripts(argparse.Namespace(story="01", file=str(manifest)))
            result = capture_json(factory_cli.cmd_review_short, argparse.Namespace(short_id="01-short-01"))
            self.assertEqual(result["review_evidence"], "MANUAL_OR_LONG_NOT_APPLICABLE")

    def test_progressive_disclosure_and_manual_vs_ai_unregistered_detection(self):
        with self._patch_factory():
            # Pending story with no files -> GENERATE_SCRIPTS with small editorial-only payload
            out = capture_json(factory_cli.cmd_next, argparse.Namespace(full_inventory=False))
            self.assertEqual(out["action"], "GENERATE_SCRIPTS")
            self.assertIn("editorial_context", out)
            self.assertNotIn("studio_inventory", out)
            self.assertLess(len(json.dumps(out)), 3000)

            # Drop scripts.json with manual: false -> REGISTER_SCRIPTS (NOT REGISTER_MANUAL_SCRIPTS)
            sf = self.stories_dir / "01" / "scripts.json"
            sf.parent.mkdir(parents=True, exist_ok=True)
            sf.write_text(json.dumps({"manual": False, "shorts": []}), encoding="utf-8")
            out2 = capture_json(factory_cli.cmd_next, argparse.Namespace(full_inventory=False))
            self.assertEqual(out2["action"], "REGISTER_SCRIPTS")
            self.assertFalse(out2["manual"])

            # Change to manual: true -> REGISTER_MANUAL_SCRIPTS
            sf.write_text(json.dumps({"manual": True, "shorts": []}), encoding="utf-8")
            out3 = capture_json(factory_cli.cmd_next, argparse.Namespace(full_inventory=False))
            self.assertEqual(out3["action"], "REGISTER_MANUAL_SCRIPTS")
            self.assertTrue(out3["manual"])

    def test_concurrency_claim_guard_prerequisites_artifact_invalidation_and_notes(self):
        with self._patch_factory():
            manifest = self.stories_dir / "01" / "scripts.json"
            manifest.parent.mkdir(parents=True, exist_ok=True)
            manifest.write_text(json.dumps({
                "manual": False,
                "shorts": [
                    self._reviewed_item("01-short-01", "S1"),
                    self._reviewed_item("01-short-02", "S2"),
                ],
            }), encoding="utf-8")
            factory_cli.cmd_register_scripts(argparse.Namespace(story="01", file=str(manifest)))

            # Agent A claims 01-short-01
            factory_cli.cmd_enter(argparse.Namespace(short_id="01-short-01", agent="agent-a", mode="local", note="claim", force=False))

            # Agent B cannot double-claim the SAME IN_PROGRESS short without --force
            with self.assertRaisesRegex(SystemExit, "already claimed IN_PROGRESS by 'agent-a'"):
                factory_cli.cmd_enter(argparse.Namespace(short_id="01-short-01", agent="agent-b", mode="local", note="", force=False))

            # Cannot claim 01-short-02 while 01-short-01 is IN_PROGRESS
            with self.assertRaisesRegex(SystemExit, "already IN_PROGRESS"):
                factory_cli.cmd_enter(argparse.Namespace(short_id="01-short-02", agent="agent-a", mode="local", note="", force=False))

            # Add manual Producer Notes to report and confirm regeneration preserves them
            report_path = self.reports_dir / "01-short-01.md"
            report_path.write_text(
                report_path.read_text(encoding="utf-8")
                + f"\n## Producer Notes\n{factory_cli.PRODUCER_NOTES_START}\nImportant manual QA note.\n{factory_cli.PRODUCER_NOTES_END}\n",
                encoding="utf-8",
            )

            # Out-of-order checkpoint must fail prerequisite check
            with self.assertRaisesRegex(SystemExit, "prerequisite"):
                factory_cli.cmd_checkpoint(argparse.Namespace(
                    short_id="01-short-01", step="COMPOSED", agent=None, note="", artifact=[],
                    verification=None, receipt=None, local_delivery=None,
                ))

            # Create TTS & captions & shot artifacts
            wav = self.root / "public" / "generated" / "01-short-01" / "narration.wav"
            wav.parent.mkdir(parents=True, exist_ok=True)
            wav.write_bytes(b"wav-v1")
            caps = self.root / "src" / "episodes" / "01-short-01" / "captions.json"
            caps.parent.mkdir(parents=True, exist_ok=True)
            caps.write_text("{}", encoding="utf-8")
            shot = self.root / "public" / "01-short-01" / "shots" / "shot-01.jpg"
            shot.parent.mkdir(parents=True, exist_ok=True)
            shot.write_bytes(b"jpg-v1")

            factory_cli.cmd_checkpoint(argparse.Namespace(
                short_id="01-short-01", step="TTS_DONE", agent=None, note="v1", artifact=[wav],
                verification=None, receipt=None, local_delivery=None,
            ))
            factory_cli.cmd_checkpoint(argparse.Namespace(
                short_id="01-short-01", step="ALIGNED", agent=None, note="aligned", artifact=[caps],
                verification=None, receipt=None, local_delivery=None,
            ))
            factory_cli.cmd_checkpoint(argparse.Namespace(
                short_id="01-short-01", step="ASSETS_READY", agent=None, note="shots", artifact=[shot],
                verification=None, receipt=None, local_delivery=None,
            ))

            # Manual Producer Notes survived checkpoint regenerations!
            self.assertIn("Important manual QA note.", report_path.read_text(encoding="utf-8"))

            # Simulate missing physical audio on resume -> next() detects missing artifact
            wav.unlink()
            resume = capture_json(factory_cli.cmd_next, argparse.Namespace(full_inventory=False))
            self.assertEqual(resume["action"], "RESUME_SHORT")
            self.assertEqual(resume["next_step"], "COMPOSED")
            self.assertEqual(len(resume["artifact_status"]["missing"]), 1)
            self.assertEqual(resume["artifact_status"]["missing"][0]["step"], "TTS_DONE")

            # Re-record TTS_DONE with new audio bytes -> MUST auto-invalidate ALIGNED while keeping ASSETS_READY!
            wav.write_bytes(b"wav-v2-revised")
            factory_cli.cmd_checkpoint(argparse.Namespace(
                short_id="01-short-01", step="TTS_DONE", agent=None, note="v2", artifact=[wav],
                verification=None, receipt=None, local_delivery=None,
            ))
            _, sh = factory_cli.find_short(factory_cli.load_state(), "01-short-01")
            self.assertIn("TTS_DONE", sh["completed_steps"])
            self.assertIn("ASSETS_READY", sh["completed_steps"])
            self.assertNotIn("ALIGNED", sh["completed_steps"])

            # Explicit invalidate & CANCELLED exit
            factory_cli.cmd_invalidate(argparse.Namespace(
                short_id="01-short-01", from_step="ASSETS_READY", downstream_only=False, reopen=False, reason="reshoot",
            ))
            _, sh2 = factory_cli.find_short(factory_cli.load_state(), "01-short-01")
            self.assertNotIn("ASSETS_READY", sh2["completed_steps"])

            factory_cli.cmd_exit(argparse.Namespace(
                short_id="01-short-01", status="CANCELLED", agent="agent-a", delivery=None, note="User cancelled",
            ))
            status = capture_json(factory_cli.cmd_status, argparse.Namespace())
            self.assertEqual(status["shorts"]["CANCELLED"], 1)

    def test_long_form_registration_and_verification_delivery_states(self):
        video = self.root / "out" / "15-long-01-final.mp4"
        video.parent.mkdir(parents=True, exist_ok=True)
        video.write_bytes(b"long video bytes")
        digest = file_sha256(video)
        when = utc_timestamp(datetime.now(timezone.utc))
        ver = self.root / "out" / "15-long-01-verification.json"
        ver.write_text(json.dumps({"ok": True, "profile": "long", "sha256": digest, "verified_at": when}), encoding="utf-8")

        with self._patch_factory():
            factory_cli.cmd_register_long(argparse.Namespace(
                story="15", id="15-long-01", title="جعفر والنجاشي", script_file=None, score=9.5, manual=False,
            ))
            factory_cli.cmd_enter(argparse.Namespace(short_id="15-long-01", agent="agent-long", mode="local", note="", force=False))
            for step in ("TTS_DONE", "ALIGNED", "ASSETS_READY", "COMPOSED", "RENDERED", "MASTERED"):
                factory_cli.cmd_checkpoint(argparse.Namespace(
                    short_id="15-long-01", step=step, agent=None, note="", artifact=[],
                    verification=None, receipt=None, local_delivery=None,
                ))
            factory_cli.cmd_checkpoint(argparse.Namespace(
                short_id="15-long-01", step="VERIFIED", agent=None, note="", artifact=[],
                verification=ver, receipt=None, local_delivery=None,
            ))
            factory_cli.cmd_checkpoint(argparse.Namespace(
                short_id="15-long-01", step="DELIVERED", agent=None, note="", artifact=[],
                verification=None, receipt=None, local_delivery=video,
            ))
            factory_cli.cmd_exit(argparse.Namespace(short_id="15-long-01", status="DONE", agent=None, delivery=None, note=""))

            _, sh = factory_cli.find_short(factory_cli.load_state(), "15-long-01")
            self.assertEqual(sh["status"], "DONE")
            self.assertEqual(sh["format"], "long")
            self.assertEqual(sh["delivery_proof"]["delivery_state"], "local_verified")

    def test_parallel_checkpoint_locking_preserves_all_updates(self):
        with self._patch_factory():
            manifest = self.stories_dir / "01" / "scripts.json"
            manifest.parent.mkdir(parents=True, exist_ok=True)
            manifest.write_text(json.dumps({
                "manual": False,
                "shorts": [self._reviewed_item("01-short-01", "S1")],
            }), encoding="utf-8")
            factory_cli.cmd_register_scripts(argparse.Namespace(story="01", file=str(manifest)))
            factory_cli.cmd_enter(argparse.Namespace(short_id="01-short-01", agent="a", mode="local", note="", force=False))

            # TTS_DONE and ASSETS_READY can run concurrently after SCRIPT_READY without losing either write
            def record(step):
                factory_cli.cmd_checkpoint(argparse.Namespace(
                    short_id="01-short-01", step=step, agent=None, note=step, artifact=[],
                    verification=None, receipt=None, local_delivery=None,
                ))

            with ThreadPoolExecutor(max_workers=2) as pool:
                futs = [pool.submit(record, "TTS_DONE"), pool.submit(record, "ASSETS_READY")]
                for f in futs:
                    f.result()

            _, sh = factory_cli.find_short(factory_cli.load_state(), "01-short-01")
            self.assertIn("TTS_DONE", sh["completed_steps"])
            self.assertIn("ASSETS_READY", sh["completed_steps"])

    def test_doctor_detects_ledger_state_mismatch(self):
        with self._patch_factory():
            factory_cli.append_ledger("ENTRY", "99-short-01", "ghost", "IN_PROGRESS (TTS_DONE)", "reports/99-short-01.md", "orphan")
            doc = capture_json(factory_cli.cmd_doctor, argparse.Namespace())
            self.assertFalse(doc["healthy"])
            codes = [i["code"] for i in doc["issues"]]
            self.assertIn("unclosed_ledger_entry_mismatch", codes)

    def test_scoped_push_checkpoint_preserves_unrelated_staged_file_and_blocks_local_push(self):
        subprocess.run(["git", "init"], cwd=self.root, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        subprocess.run(["git", "config", "user.email", "test@example.com"], cwd=self.root, check=True)
        subprocess.run(["git", "config", "user.name", "Test"], cwd=self.root, check=True)
        (self.root / "unrelated.txt").write_text("base\n", encoding="utf-8")
        subprocess.run(["git", "add", "."], cwd=self.root, check=True)
        subprocess.run(["git", "commit", "-m", "init"], cwd=self.root, check=True, stdout=subprocess.DEVNULL)

        # Stage an unrelated file in index
        (self.root / "unrelated.txt").write_text("user staged work\n", encoding="utf-8")
        subprocess.run(["git", "add", "unrelated.txt"], cwd=self.root, check=True)

        with self._patch_factory():
            manifest = self.stories_dir / "01" / "scripts.json"
            manifest.parent.mkdir(parents=True, exist_ok=True)
            manifest.write_text(json.dumps({
                "manual": False,
                "shorts": [self._reviewed_item("01-short-01", "S1")],
            }), encoding="utf-8")
            factory_cli.cmd_register_scripts(argparse.Namespace(story="01", file=str(manifest)))
            factory_cli.cmd_enter(argparse.Namespace(short_id="01-short-01", agent="a", mode="local", note="", force=False))

            # Refuses --push when short is mode="local"
            with self.assertRaisesRegex(SystemExit, "mode='local'"):
                factory_cli.cmd_push_checkpoint(argparse.Namespace(
                    message="enter", short="01-short-01", paths=None, all=False, push=True, force_push=False,
                ))

            # Local scoped commit succeeds AND leaves unrelated.txt still staged (NOT committed!)
            factory_cli.cmd_push_checkpoint(argparse.Namespace(
                message="enter(01-short-01)", short="01-short-01", paths=None, all=False, push=False, force_push=False,
            ))
            last_files = subprocess.check_output(
                ["git", "show", "--name-only", "--pretty=format:", "HEAD"], cwd=self.root, text=True
            ).splitlines()
            self.assertIn("factory/state.json", last_files)
            self.assertNotIn("unrelated.txt", last_files)
            still_staged = subprocess.check_output(["git", "diff", "--cached", "--name-only"], cwd=self.root, text=True)
            self.assertIn("unrelated.txt", still_staged)


if __name__ == "__main__":
    unittest.main()
