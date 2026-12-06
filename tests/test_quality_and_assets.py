"""Regression tests for cut_assets, ypp_audit, sync_captions_text, tts_gemini, generate_bgm, preflight, preview_stills, and upload receipt guards."""
from __future__ import annotations

import io
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import Mock, patch
import urllib.error

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import cut_assets
import generate_bgm
import preflight
import preview_stills
import sync_captions_text
import tts_gemini
import upload_youtube
import ypp_audit


class CutAssetsRegressionTests(unittest.TestCase):
    def test_white_bg_removal_preserves_interior_white_highlights(self):
        """Regression for Hydrogen's gift-tray.png bug: soft_zone must NEVER punch holes in interior white."""
        img = Image.new("RGBA", (120, 120), (255, 255, 255, 255))
        arr = np.array(img)
        # Draw a solid dark brown tray ring from (20..100, 20..100)
        arr[20:100, 20:100] = [110, 70, 40, 255]
        # Draw a pure white linen cloth INSIDE the brown border (35..85, 35..85)
        arr[35:85, 35:85] = [252, 252, 250, 255]
        sheet = Image.fromarray(arr)

        out = cut_assets.remove_solid_background(sheet, "white", tolerance=38.0)
        out_arr = np.array(out)
        # Exterior corner must be fully transparent
        self.assertEqual(int(out_arr[2, 2, 3]), 0)
        # Interior white cloth center MUST remain 100% opaque (alpha == 255)
        self.assertEqual(int(out_arr[60, 60, 3]), 255)
        self.assertEqual(int(out_arr[45, 45, 3]), 255)


class YppAuditRegressionTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.dir = Path(tmp.name)

    def _base_valid_tsx(self, extra: str = "") -> Path:
        p = self.dir / "Episode.tsx"
        p.write_text(
            """
import {VoxProStage, CinemaStage, VoxCaptions, VoxStickerProp, VoxHandDrawnCircle, InkBlackout, SlantedSheet, Bgm, SfxTrack} from '../../engine';
import {ShortCta} from '../../cta/ShortCta';
export const Ep = () => {
  const cuts = [
    {from: 0, to: 4, src: 'ep/shots/shot-01.jpg', s0: 1, s1: 1.05},
    {from: 4, to: 8, src: 'ep/shots/shot-02.jpg', s0: 1, s1: 1.05},
    {from: 8, to: 12, src: 'ep/shots/shot-03.jpg', s0: 1, s1: 1.05},
    {from: 12, to: 16, src: 'ep/shots/shot-04.jpg', s0: 1, s1: 1.05},
    {from: 16, to: 20, src: 'ep/shots/shot-05.jpg', s0: 1, s1: 1.05},
  ];
  const sfx = [
    {at: 0, event: 'titleHit'}, {at: 10, event: 'popIn'}, {at: 20, event: 'slide'},
    {at: 30, event: 'scribble'}, {at: 40, event: 'stamp'}, {at: 50, event: 'whip'},
    {at: 60, event: 'pageTurn'}, {at: 70, event: 'highlight'}, {at: 80, event: 'slam'},
    {at: 90, event: 'payoff'},
  ];
  return (
    <VoxProStage>
      <CinemaStage cuts={cuts} />
      <VoxStickerProp src="ep/props/a.png" />
      <VoxHandDrawnCircle cx={500} cy={500} rx={100} ry={100} progress={1} />
      <SlantedSheet frame={frame} start={120} autoUnmount />
      <InkBlackout frame={frame} start={240} dur={12} autoUnmount />
      """
            + extra
            + """
      <VoxCaptions cues={[]} tactile top={1460} hideRanges={[{from: 20, to: 30}]} />
      <ShortCta ending />
      <Bgm src="audio/bgm/desert_history_calm.mp3" />
      <SfxTrack cues={sfx} />
    </VoxProStage>
  );
};
""",
            encoding="utf-8",
        )
        return p

    def test_unused_imports_and_comments_do_not_satisfy_transition_checks(self):
        p = self.dir / "Fake.tsx"
        p.write_text(
            """
import {SlantedSheet, InkBlackout, VoxStickerProp, VoxHandDrawnCircle} from '../../engine';
// SlantedSheet InkBlackout VoxStickerProp VoxHandDrawnCircle
export const Fake = () => (
  <VoxProStage>
    <Bgm src="a" />
  </VoxProStage>
);
""",
            encoding="utf-8",
        )
        errors, warnings, metrics = [], [], {}
        ypp_audit.audit_tsx(p, "short", errors, warnings, metrics)
        self.assertEqual(metrics["physical_transitions"], [])
        self.assertEqual(metrics["capability_pillars"], [])
        self.assertTrue(errors)

    def test_catches_hydrogen_unguarded_transition_bug(self):
        p = self._base_valid_tsx(extra='\n      <InkBlackout frame={frame} start={400} dur={14} color="#000" />\n')
        errors, warnings, metrics = [], [], {}
        ypp_audit.audit_tsx(p, "short", errors, warnings, metrics)
        self.assertTrue(metrics["unguarded_transitions"])
        self.assertTrue(any("autoUnmount" in e for e in errors))

    def test_catches_sol_manuscript_absolute_in_relative_timing_bug(self):
        bad_quote = """
      <VoxManuscriptOverlay
        from={43.56}
        to={52.66}
        env={1}
        speaker="النبي"
        lines={[{text: 'نص', wipeFrom: 44.1, wipeTo: 48.0}]}
      />
"""
        p_bad = self._base_valid_tsx(extra=bad_quote)
        errors, warnings, metrics = [], [], {}
        ypp_audit.audit_tsx(p_bad, "short", errors, warnings, metrics)
        self.assertTrue(any("wipeTiming" in e for e in errors))

        good_quote = bad_quote.replace("env={1}", 'env={1} wipeTiming="absolute"')
        p_good = self._base_valid_tsx(extra=good_quote)
        errors2, warnings2, metrics2 = [], [], {}
        ypp_audit.audit_tsx(p_good, "short", errors2, warnings2, metrics2)
        self.assertEqual(errors2, [])

    def test_script_duration_estimator(self):
        script = self.dir / "s.txt"
        script.write_text(" ".join(["كلمة"] * 190) + " رضي الله عنه", encoding="utf-8")
        errors, warnings, metrics = [], [], {}
        ypp_audit.audit_script(script, None, 8, "short", errors, warnings, metrics)
        self.assertAlmostEqual(metrics["estimated_duration_s"], 101.6, delta=1.5)
        self.assertTrue(any("Estimated narration duration" in w for w in warnings))


class SyncTtsBgmPreflightStillsTests(unittest.TestCase):
    def test_sync_captions_reports_alignment_stats(self):
        script_words = ["السَّلَامُ", "عَلَيْكُمْ", "يَا", "أَخِي"]
        asr_words = [
            {"text": "السلام", "start": 0.0, "end": 0.4},
            {"text": "عليكم", "start": 0.4, "end": 0.8},
        ]
        mapped, stats = sync_captions_text.map_words_with_stats(script_words, asr_words)
        self.assertEqual(len(mapped), 4)
        self.assertEqual(stats["equal"], 2)
        self.assertEqual(stats["interpolated"], 2)
        self.assertAlmostEqual(stats["match_ratio"], 0.5)

    def test_tts_gemini_retries_429_then_succeeds(self):
        err_429 = urllib.error.HTTPError("https://api", 429, "Too Many Requests", {}, io.BytesIO(b'{"error":"quota"}'))
        ok_resp = Mock()
        ok_resp.read.return_value = b'{"candidates": []}'
        ok_resp.__enter__ = Mock(return_value=ok_resp)
        ok_resp.__exit__ = Mock(return_value=False)

        with patch("urllib.request.urlopen", side_effect=[err_429, ok_resp]), patch("time.sleep"):
            body = tts_gemini.call_gemini_tts(Mock(), retries=2, backoff_base=0.01)
            self.assertEqual(body, {"candidates": []})

        self.assertEqual(tts_gemini.classify_http_error(429, "RESOURCE_EXHAUSTED"), "quota_or_rate_limit")
        self.assertEqual(tts_gemini.classify_http_error(403, "invalid key"), "auth_or_permission_error")

    def test_generate_bgm_refuses_corrupt_mp3_without_ffmpeg(self):
        with TemporaryDirectory() as tmp:
            stereo = np.zeros((4410, 2), dtype=np.float64)
            with patch("shutil.which", return_value=None):
                with self.assertRaisesRegex(RuntimeError, "FFmpeg is required"):
                    generate_bgm.save_normalized(stereo, Path(tmp) / "track.mp3")
                # .wav fallback still works cleanly
                wav_out = Path(tmp) / "track.wav"
                generate_bgm.save_normalized(stereo, wav_out)
                self.assertTrue(wav_out.exists())

    def test_upload_receipt_path_guard(self):
        with self.assertRaisesRegex(ValueError, "tracked folder"):
            upload_youtube.ensure_private_receipt_path(upload_youtube.REPO_ROOT / "factory" / "bad-receipt.json")
        upload_youtube.ensure_private_receipt_path(upload_youtube.REPO_ROOT / "out" / "safe-receipt.json")

    def test_preflight_never_leaks_dotenv_secrets(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            secret = "SUPER_SECRET_DO_NOT_LEAK_12345"
            (root / ".env").write_text(f"GEMINI_API_KEY={secret}\n", encoding="utf-8")
            report = preflight.run_preflight(root=root)
            rendered = json.dumps(report)
            self.assertNotIn(secret, rendered)
            self.assertTrue(report["credentials_present"]["gemini_api_key"])

    def test_preview_stills_sampling_and_stitching(self):
        frames = preview_stills.compute_sample_frames(None, "0, 1.5, 3.0", None, 4, fps=30.0)
        self.assertEqual(frames, [0, 45, 90])
        auto_frames = preview_stills.compute_sample_frames(None, None, duration_frames=180, count=4, fps=30.0)
        self.assertEqual(auto_frames[0], 0)
        self.assertEqual(auto_frames[-1], 179)

        with TemporaryDirectory() as tmp:
            d = Path(tmp)
            tiles = []
            for f, color in ((0, (180, 90, 60)), (45, (60, 120, 180)), (90, (90, 160, 90))):
                p = d / f"f{f}.png"
                Image.new("RGB", (270, 480), color).save(p)
                tiles.append((f, p))
            out = d / "sheet.jpg"
            preview_stills.stitch_contact_sheet(tiles, out, fps=30.0, cols=3, tile_width=200)
            self.assertTrue(out.exists())
            with Image.open(out) as sheet:
                self.assertGreater(sheet.width, 600)
                self.assertGreater(sheet.height, 350)


if __name__ == "__main__":
    unittest.main()
