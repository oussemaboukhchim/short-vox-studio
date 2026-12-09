"""Unit tests for Quran API integration, Islamic Adab validation, TTS splitting, caption tagging, and YPP audit."""
from __future__ import annotations

import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
import wave

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import quran_api
import sync_captions_text
import tts_gemini
import ypp_audit


def _write_silence_wav(path: Path, duration_s: float, sample_rate: int = 24000) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    n_frames = int(round(duration_s * sample_rate))
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(b"\x00\x00" * n_frames)


class QuranApiParsingAndAdabTests(unittest.TestCase):
    def test_parse_script_segments_handles_single_range_modifiers_and_paired_text(self):
        script = (
            "[Reverent] قَالَ اللَّهُ تَعَالَى: [QURAN:31:15|qari=husary|istiadha] "
            "﴿وَإِنْ جَاهَدَاكَ﴾ ثُمَّ ثَبَتَ سَعْدٌ."
        )
        segs = quran_api.parse_script_segments(script)
        self.assertEqual([s.kind for s in segs], ["narration", "quran", "narration"])
        tag = segs[1].tag
        assert tag is not None
        self.assertEqual(tag.surah, 31)
        self.assertEqual(tag.ayah_start, 15)
        self.assertEqual(tag.ayah_end, 15)
        self.assertEqual(tag.qari, "husary")
        self.assertTrue(tag.istiadha)
        self.assertEqual(tag.paired_text, "وَإِنْ جَاهَدَاكَ")

    def test_adab_rejects_untagged_and_paired_ai_written_quran_brackets(self):
        untagged = "وَجَاءَ الْجَوَابُ فِي الْقُرْآنِ: ﴿وَإِنْ جَاهَدَاكَ عَلَى أَنْ تُشْرِكَ بِي﴾."
        report = quran_api.validate_quran_adab(untagged)
        self.assertFalse(report.ok)
        self.assertTrue(any("Untagged Quranic verse" in e for e in report.errors))

        paired = "قَالَ اللَّهُ تَعَالَى: [QURAN:31:15] ﴿وَإِنْ جَاهَدَاكَ﴾"
        paired_report = quran_api.validate_quran_adab(paired)
        self.assertFalse(paired_report.ok)
        self.assertTrue(any("Hardcoded/AI-written Quranic text" in e for e in paired_report.errors))

    def test_adab_requires_reverent_intro_before_ayah(self):
        bad_script = "ثَبَتَ سَعْدٌ رَضِيَ اللَّهُ عَنْهُ. [QURAN:31:15]"
        report = quran_api.validate_quran_adab(bad_script)
        self.assertFalse(report.ok)
        self.assertTrue(any("missing reverent introduction" in e for e in report.errors))

        good_script = "فَأَنْزَلَ اللَّهُ تَعَالَى: [QURAN:31:15]"
        ok_report = quran_api.validate_quran_adab(good_script)
        self.assertTrue(ok_report.ok)
        self.assertEqual(ok_report.errors, [])

    def test_adab_forbids_basmala_on_surah_9(self):
        script = "قَالَ اللَّهُ تَعَالَى: [QURAN:9:1|basmala]"
        report = quran_api.validate_quran_adab(script)
        self.assertFalse(report.ok)
        self.assertTrue(any("At-Tawbah" in e for e in report.errors))

    def test_adab_warns_on_sadaqallah_after_ayah(self):
        script = "قَالَ اللَّهُ تَعَالَى: [QURAN:31:15] صَدَقَ اللَّهُ الْعَظِيمُ، وَهَكَذَا ثَبَتَ."
        report = quran_api.validate_quran_adab(script)
        self.assertTrue(report.ok)
        self.assertTrue(any("صَدَقَ اللَّهُ الْعَظِيمُ" in w for w in report.warnings))


class QuranAudioSpliceAndSyncTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.dir = Path(tmp.name)

    def test_splice_narration_and_quran_inserts_pauses_and_returns_exact_ranges(self):
        narr1 = self.dir / "n1.wav"
        narr2 = self.dir / "n2.wav"
        ayah_wav = self.dir / "ayah.wav"
        out_wav = self.dir / "master.wav"
        _write_silence_wav(narr1, 1.0)
        _write_silence_wav(ayah_wav, 2.0)
        _write_silence_wav(narr2, 1.0)

        tag = quran_api.QuranTag(surah=31, ayah_start=15, ayah_end=15)
        asset = quran_api.AyahAsset(
            surah=31,
            ayah=15,
            qari="alafasy",
            audio_path=ayah_wav,
            text_uthmani="وَإِن جَاهَدَاكَ",
            surah_name_ar="سُورَةُ لُقْمَانَ",
            surah_name_en="Luqman",
            global_number=3484,
        )

        # Mock decode_to_pcm_wav so test does not depend on external ffmpeg binary
        def _fake_decode(src: Path, dst: Path, *, sample_rate: int = 24000, target_lufs: float | None = -16.0) -> Path:
            dst.write_bytes(src.read_bytes())
            return dst

        with patch.object(quran_api, "decode_to_pcm_wav", side_effect=_fake_decode):
            ranges = quran_api.splice_narration_and_quran(
                [
                    {"kind": "narration", "wav": narr1},
                    {"kind": "quran", "tag": tag, "assets": [asset], "istiadha_path": None, "basmala_asset": None},
                    {"kind": "narration", "wav": narr2},
                ],
                out_wav,
                pause_before_s=0.45,
                pause_after_s=0.60,
            )

        self.assertEqual(len(ranges), 1)
        r = ranges[0]
        self.assertEqual(r["ref"], "31:15")
        self.assertEqual(r["muteFrom"], 1.0)
        self.assertEqual(r["start"], 1.45)
        self.assertEqual(r["end"], 3.45)
        self.assertEqual(r["muteTo"], 4.05)
        self.assertAlmostEqual(tts_gemini.wav_duration(out_wav), 5.05, places=2)

    def test_tts_never_sends_quran_ayah_to_gemini(self):
        script_path = self.dir / "script.txt"
        script_path.write_text(
            "[Warm] قَالَ اللَّهُ تَعَالَى: [QURAN:31:15] [Quiet] وَثَبَتَ سَعْدٌ رَضِيَ اللَّهُ عَنْهُ.",
            encoding="utf-8",
        )
        out_wav = self.dir / "narration.wav"
        ayah_wav = self.dir / "031015.wav"
        _write_silence_wav(ayah_wav, 1.5)

        sent_texts: list[str] = []

        def _fake_synth(text: str, out_path: Path, **_kwargs) -> str:
            sent_texts.append(text)
            _write_silence_wav(out_path, 0.8)
            return "audio/wav"

        def _fake_fetch(surah: int, ayah: int, qari: str = "alafasy", cache_dir: Path = quran_api.DEFAULT_CACHE_DIR):
            return quran_api.AyahAsset(
                surah=surah,
                ayah=ayah,
                qari=qari,
                audio_path=ayah_wav,
                text_uthmani="وَإِن جَاهَدَاكَ",
                surah_name_ar="سُورَةُ لُقْمَانَ",
                surah_name_en="Luqman",
                global_number=3484,
            )

        def _fake_decode(src: Path, dst: Path, *, sample_rate: int = 24000, target_lufs: float | None = -16.0) -> Path:
            dst.write_bytes(src.read_bytes())
            return dst

        fake_mushaf = {
            "ref": "31:15",
            "pageNumber": 412,
            "fontFamily": "QCF_P412",
            "fontFile": "fonts/qcf-v2/p412.woff2",
            "lines": [{"lineNumber": 6, "words": [{"position": 1, "codeV2": "ﱸ", "start": 0.03, "end": 1.33}]}],
        }

        with (
            patch.object(tts_gemini, "load_api_key", return_value="fake-key"),
            patch.object(tts_gemini, "synthesize_gemini_segment", side_effect=_fake_synth),
            patch.object(quran_api, "fetch_ayah_asset", side_effect=_fake_fetch),
            patch.object(quran_api, "fetch_mushaf_for_tag", return_value=fake_mushaf),
            patch.object(quran_api, "decode_to_pcm_wav", side_effect=_fake_decode),
            patch.object(sys, "argv", ["tts_gemini.py", "--script", str(script_path), "--out", str(out_wav)]),
        ):
            tts_gemini.main()

        # Gemini TTS must ONLY receive narration parts — NEVER the Ayah text or [QURAN:...] tag!
        self.assertEqual(len(sent_texts), 2)
        for t in sent_texts:
            self.assertNotIn("QURAN:", t)
            self.assertNotIn("جَاهَدَاكَ", t)
            self.assertNotIn("﴿", t)

        manifest_path = out_wav.with_suffix(".quran.json")
        self.assertTrue(manifest_path.exists())
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        self.assertEqual(manifest["defaultQari"], "alafasy")
        self.assertEqual(len(manifest["quranRanges"]), 1)
        self.assertEqual(manifest["quranRanges"][0]["ref"], "31:15")
        self.assertEqual(manifest["quranRanges"][0]["mushaf"]["pageNumber"], 412)

    def test_sync_captions_expands_quran_tag_and_marks_is_quran_cues(self):
        script_path = self.dir / "s.txt"
        script_path.write_text("قَالَ اللَّهُ تَعَالَى: [QURAN:31:15]", encoding="utf-8")
        manifest = {
            "quranRanges": [
                {
                    "ref": "31:15",
                    "surah": 31,
                    "ayahStart": 15,
                    "ayahEnd": 15,
                    "surahNameAr": "سُورَةُ لُقْمَانَ",
                    "textUthmani": "وَإِن جَاهَدَاكَ",
                    "start": 2.0,
                    "end": 4.0,
                }
            ]
        }
        words = sync_captions_text.extract_script_words(script_path, quran_manifest=manifest)
        self.assertIn("﴿وَإِن", words)
        self.assertIn("جَاهَدَاكَ﴾", words)

        cues = [
            {"start": 0.2, "end": 1.2, "words": [{"text": "قَالَ", "start": 0.2, "end": 1.2}]},
            {"start": 2.1, "end": 3.8, "words": [{"text": "﴿وَإِن", "start": 2.1, "end": 3.8}]},
        ]
        tagged = sync_captions_text.tag_quran_cues(cues, manifest["quranRanges"])
        self.assertNotIn("isQuran", tagged[0])
        self.assertTrue(tagged[1]["isQuran"])
        self.assertEqual(tagged[1]["quranRef"], "31:15")

    def test_ypp_audit_checks_quran_adab_and_bgm_mute(self):
        script_path = self.dir / "q.txt"
        script_path.write_text(
            "[Warm] سَعْدٌ رَضِيَ اللَّهُ عَنْهُ. قَالَ اللَّهُ تَعَالَى: [QURAN:31:15]",
            encoding="utf-8",
        )
        errors: list[str] = []
        warnings: list[str] = []
        metrics: dict = {}
        ypp_audit.audit_script(script_path, None, 8, "short", errors, warnings, metrics)
        self.assertEqual(errors, [])
        self.assertEqual(metrics["quran_tag_count"], 1)
        self.assertEqual(metrics["quran_refs"], ["31:15"])


if __name__ == "__main__":
    unittest.main()
