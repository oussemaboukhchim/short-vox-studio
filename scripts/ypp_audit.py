"""Internal static pre-check gate (heuristic only — NOT YouTube YPP certification or artistic QA).

Checks:
  1. Historical/attribution hygiene & modern-book prose overlap (copyright safety).
  2. Pre-TTS Arabic script pacing estimate (~1.9 vocalized words/s for Gemini Mako).
  3. Static TSX safety traps (stuck transitions, relative/absolute manuscript wipes, caption safe-zones, missing static assets).
  4. VOX PRO v2 identity baseline heuristics & metadata hygiene.

Usage:
  python scripts/ypp_audit.py --script factory/stories/05/05-short-01.txt --source "Rijel hawla al rassoul/05 - سلمان الفارسي.txt" --tsx src/episodes/05-short-01/SalmanThreeSigns.tsx --meta factory/stories/05/05-short-01-meta.json --format short
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import re
import sys

import quran_api

ARABIC_DIACRITICS_RE = re.compile(r"[\u064B-\u065F\u0670\u0640]")
BRACKET_CUE_RE = re.compile(r"\[[^\]]*\]")
QUOTED_SPAN_RE = re.compile(r'(?:"[^"]{1,500}"|«[^»]{1,500}»|\([^)\n]*\)|\[[^\]\n]*\])')

MODERN_BOOK_PATTERNS = [
    (r"خالد\s+محمد\s+خالد", "Credits modern author Khaled Mohammed Khaled (died 1996, not public domain)"),
    (r"(?:من|في|عن)\s+كتاب\s+رجال\s+حول\s+الرسول", "Explicitly attributes script to the modern book 'Rijal hawla al-Rasul'"),
    (r"فصل\s+.{0,40}\s+في\s+كتاب\s+رجال\s+حول\s+الرسول", "Explicitly cites a chapter of the modern copyrighted book"),
]

FORBIDDEN_STOCK_PATTERNS = [
    (r"Vox Style Editing Assets", "References uncleared external folder 'Vox Style Editing Assets'"),
    (r"vecteezy", "References potentially unlicensed Vecteezy asset"),
    (r"istockphoto", "References watermarked/unlicensed iStockPhoto asset"),
]

CLASSICAL_SOURCE_KEYWORDS = [
    "ابن سعد",
    "الطبقات الكبري",
    "ابن هشام",
    "السيره النبويه",
    "الذهبي",
    "سير اعلام النبلاء",
    "مسند الامام احمد",
    "مسند احمد",
    "البخاري",
    "صحيح مسلم",
    "الطبري",
    "ابن الاثير",
    "ابن حجر",
    "الاصابه",
    "اسد الغابه",
]

VOX_EDITORIAL_MECHANICS = [
    "VoxThreeStage",
    "ThreeCanvas",
    "VoxProStrip",
    "#markerEdge",
    "#tornFibre",
    "VoxTornSplitScreen",
    "VoxAccordionTimeline",
    "VoxWaxSealDossier",
    "VoxBalanceScale",
    "VoxManuscriptOverlay",
    "VoxMushafExcerpt",
    "VoxBarChartOverlay",
    "BezierTraveler",
    "CauseRibbon",
    "SplitMergeGroup",
    "PathReveal",
    "VoxHandDrawnCircle",
    "VoxHandDrawnArrow",
    "VoxStickerProp",
    "VoxCamera",
    "geoConicEqualArea",
    "hijaz-map.json",
]

PHYSICAL_TRANSITIONS = [
    "SlantedSheet",
    "InkBlackout",
    "TileMosaic",
    "WhipBoard",
    "CutCamera",
    "DiscIris",
]

# Empirically calibrated on vocalized Arabic Gemini Mako narrations (~1.89-1.95 words/s)
ESTIMATED_WORDS_PER_SEC = 1.9
SHORT_CTA_ENDING_SEC = 9.1


def strip_tsx_comments_and_imports(tsx: str) -> str:
    """Remove JS/TS comments and import declarations so unused imports/comments never fool static checks."""
    no_block = re.sub(r"/\*.*?\*/", "", tsx, flags=re.DOTALL)
    lines = []
    in_import = False
    for line in no_block.splitlines():
        stripped = line.strip()
        if not in_import and re.match(r"^import\b", stripped):
            in_import = not stripped.endswith(";") and "from " not in stripped
            if "from " in stripped and (stripped.endswith(";") or stripped.endswith("'") or stripped.endswith('"')):
                in_import = False
            continue
        if in_import:
            if "from " in stripped or stripped.endswith(";"):
                in_import = False
            continue
        # Strip inline // comments while preserving URLs like https://
        cleaned = re.sub(r"(?<!:)//.*$", "", line)
        lines.append(cleaned)
    return "\n".join(lines)


def normalize_arabic(text: str) -> str:
    """Normalize Arabic text for robust comparison (removes cues, diacritics, punctuation)."""
    text = BRACKET_CUE_RE.sub(" ", text)
    text = ARABIC_DIACRITICS_RE.sub("", text)
    text = re.sub(r"[أإآٱ]", "ا", text)
    text = text.replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    text = re.sub(r"[^\u0621-\u064A0-9\s]", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def normalize_light(text: str) -> str:
    text = ARABIC_DIACRITICS_RE.sub("", text)
    text = re.sub(r"[أإآٱ]", "ا", text)
    text = text.replace("ى", "ي").replace("ة", "ه")
    return re.sub(r"\s+", " ", text).strip()


def tokenize_arabic(text: str) -> list[str]:
    norm = normalize_arabic(text)
    return [w for w in norm.split() if len(w) > 0]


def strip_quoted_spans(text: str) -> str:
    """Remove direct quotes/hadiths/verses inside quotation marks or brackets so only modern author prose remains."""
    return QUOTED_SPAN_RE.sub(" ", text)


def extract_ngrams(words: list[str], n: int) -> set[tuple[str, ...]]:
    if len(words) < n:
        return set()
    return {tuple(words[i : i + n]) for i in range(len(words) - n + 1)}


def find_longest_overlaps(script_words: list[str], source_prose_words: list[str], min_len: int) -> list[dict]:
    """Find contiguous verbatim word spans of length >= min_len in source modern prose."""
    if len(script_words) < min_len or len(source_prose_words) < min_len:
        return []
    index: dict[tuple[str, ...], list[int]] = {}
    for j in range(len(source_prose_words) - min_len + 1):
        key = tuple(source_prose_words[j : j + min_len])
        index.setdefault(key, []).append(j)

    matches: list[dict] = []
    i = 0
    while i <= len(script_words) - min_len:
        key = tuple(script_words[i : i + min_len])
        positions = index.get(key)
        if not positions:
            i += 1
            continue
        best_len = min_len
        for j in positions:
            k = min_len
            while (
                i + k < len(script_words)
                and j + k < len(source_prose_words)
                and script_words[i + k] == source_prose_words[j + k]
            ):
                k += 1
            if k > best_len:
                best_len = k
        matches.append({
            "length_words": best_len,
            "script_word_index": i,
            "excerpt": " ".join(script_words[i : i + best_len]),
        })
        i += best_len
    return matches


def audit_script(
    script_path: Path,
    source_path: Path | None,
    max_ngram: int,
    fmt: str,
    errors: list[str],
    warnings: list[str],
    metrics: dict,
) -> None:
    raw_script = script_path.read_text(encoding="utf-8")
    script_words = tokenize_arabic(raw_script)
    wc = len(script_words)
    est_s = round(wc / ESTIMATED_WORDS_PER_SEC, 1)
    metrics["script_word_count"] = wc
    metrics["estimated_duration_s"] = est_s
    if fmt == "short":
        metrics["estimated_duration_with_cta_s"] = round(est_s + SHORT_CTA_ENDING_SEC, 1)
        if est_s > 95.0:
            warnings.append(
                f"Estimated narration duration is ~{est_s}s (~{est_s + SHORT_CTA_ENDING_SEC:.1f}s with ending CTA) "
                f"for {wc} vocalized words (~1.9 w/s). Verify pacing is tight before calling Gemini TTS."
            )
        elif wc > 0 and est_s < 25.0:
            warnings.append(f"Estimated narration duration is short (~{est_s}s for {wc} words); verify story completeness.")

    # 1. Gemini TTS bracket cue safety (ignore [QURAN:...] API tags)
    for m in re.findall(r"\[([^\]]+)\]", raw_script):
        if m.upper().startswith("QURAN:"):
            continue
        if re.search(r"[\u0600-\u06FF]", m):
            errors.append(f"Arabic text inside TTS cue [{m}] — Gemini TTS may speak it aloud.")

    # 1b. Quran API & Islamic Adab standards (never synthesize Quran via AI TTS)
    adab = quran_api.validate_quran_adab(raw_script, strict_intro=True)
    metrics["quran_tag_count"] = len(adab.tags)
    if adab.tags:
        metrics["quran_refs"] = [t.ref for t in adab.tags]
    errors.extend(adab.errors)
    warnings.extend(adab.warnings)

    if "ﷺ" in raw_script and "tts" in script_path.name.lower():
        warnings.append("Ligature 'ﷺ' found in TTS script; spell out 'صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ' for clean pronunciation.")

    # 2. Islamic Adab & Sahabi identity checks
    light = normalize_light(raw_script)
    if not re.search(r"رضي\s+الله\s+عنه", light):
        warnings.append("Script does not include the Sahabi honorific 'رَضِيَ اللَّهُ عَنْهُ' (required by studio charter).")
    if re.search(r"(?:رسول\s+الله|النبي)", light) and not re.search(r"صلي\s+الله\s+عليه\s+وسلم|ﷺ", light):
        warnings.append("Script mentions the Prophet without the full blessing 'صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ'.")

    # 3. Modern book attribution inside narration
    for pat, reason in MODERN_BOOK_PATTERNS:
        if re.search(pat, light):
            errors.append(f"Narration script issue: {reason}.")

    # 3b. Academic/Wikipedia meta-prose warning (breaks cinematic oral storytelling)
    academic_hits = [
        pat for pat in (
            r"تروي\s+السيره",
            r"تنقل\s+كتب\s+التراجم",
            r"تذكر\s+السيره",
            r"ذكرت\s+الروايه",
            r"تختلف\s+الاخبار",
        )
        if re.search(pat, light)
    ]
    if academic_hits:
        warnings.append(
            "Script uses distant encyclopedia/report framing (e.g. 'تروي السيرة / تنقل كتب التراجم / تختلف الأخبار'). "
            "Rewrite as vivid, immersive storytelling matching factory/references/khalid-muta-banner.txt & hudhayfa-ibn-mihsan-v2.txt."
        )

    # 4. Copyright / verbatim modern prose overlap against source biography
    if source_path:
        raw_source = source_path.read_text(encoding="utf-8")
        # Separate modern author prose from direct historical quotes/verses/hadiths
        prose_only_words = tokenize_arabic(strip_quoted_spans(raw_source))
        overlaps = find_longest_overlaps(script_words, prose_only_words, min_len=max_ngram)

        script_6 = extract_ngrams(script_words, 6)
        prose_6 = extract_ngrams(prose_only_words, 6)
        overlap_ratio = round((len(script_6 & prose_6) / len(script_6)) * 100.0, 2) if script_6 else 0.0

        metrics["modern_prose_overlap_pct_6gram"] = overlap_ratio
        metrics["modern_prose_verbatim_spans"] = overlaps

        if overlaps:
            sample = "; ".join(f"'{o['excerpt']}' ({o['length_words']}w)" for o in overlaps[:3])
            errors.append(
                f"Found {len(overlaps)} verbatim span(s) >= {max_ngram} words copied from modern book prose "
                f"(non-quoted text in {source_path.name}): {sample}. Rewrite in original documentary prose."
            )
        if overlap_ratio > 10.0:
            errors.append(
                f"High 6-gram overlap ({overlap_ratio}%) with modern book prose in {source_path.name} (limit: 10%)."
            )
        elif overlap_ratio > 5.0:
            warnings.append(
                f"Moderate 6-gram overlap ({overlap_ratio}%) with modern book prose in {source_path.name}; consider paraphrasing further."
            )


def detect_format(tsx_text: str, explicit_format: str | None) -> str:
    if explicit_format:
        return explicit_format
    if re.search(r"width\s*:\s*1920|\[1920,\s*1080\]|1920\s*×\s*1080", tsx_text):
        return "long"
    return "short"


def detect_tsx_runtime_pitfalls(tsx_active: str, tsx_path: Path, errors: list[str], warnings: list[str], metrics: dict) -> None:
    """Catch concrete Remotion composition bugs seen in real productions before full render."""
    lines = tsx_active.splitlines()
    has_sequence_acts = "<Sequence" in tsx_active
    unguarded_transitions: list[str] = []

    for idx, line in enumerate(lines):
        for comp in ("InkBlackout", "SlantedSheet", "DiscIris"):
            m = re.search(rf"<{comp}\b([^>]*)/>", line)
            if not m:
                continue
            attrs = m.group(1)
            if re.search(r"\b(?:autoUnmount|until)\b", attrs):
                continue
            # Check same line before the tag, OR previous line ending with an open guard (`&& (` or `? (` or `&&`)
            prefix_same_line = line[: m.start()]
            prev_line = lines[idx - 1].rstrip() if idx > 0 else ""
            guarded_same = bool(re.search(r"(?:frame|time|seconds|t)\s*(?:<|<=)\s*[^&?]+&&|\?\s*$", prefix_same_line))
            guarded_prev = bool(
                re.search(r"(?:frame|time|seconds|t)\s*(?:<|<=)\s*.*(?:&&|\?)\s*\(?$", prev_line)
            )
            if guarded_same or guarded_prev:
                continue
            unguarded_transitions.append(f"{comp}@L{idx + 1}")

    metrics["unguarded_transitions"] = unguarded_transitions
    if unguarded_transitions:
        msg = (
            f"{tsx_path.name}: Self-closing transition(s) {', '.join(unguarded_transitions)} have no `autoUnmount`, "
            "`until={...}`, or `frame < ...` unmount guard — they will stay covering 100% of the screen after finishing."
        )
        if has_sequence_acts:
            warnings.append(msg + " (Only safe if bounded tightly by an enclosing <Sequence> end.)")
        else:
            errors.append(msg)

    # Detect VoxManuscriptOverlay absolute-in-relative wipeFrom mismatch (Sol's 05-short-01 incident)
    for m in re.finditer(r"<VoxManuscriptOverlay\b(.*?)\/>", tsx_active, flags=re.DOTALL):
        block = m.group(1)
        if re.search(r"wipeTiming\s*=\s*(?:['\"]absolute['\"]|\{\s*['\"]absolute['\"]\s*\})", block):
            continue
        from_m = re.search(r"\bfrom\s*=\s*\{\s*([\d.]+)\s*\}", block)
        to_m = re.search(r"\bto\s*=\s*\{\s*([\d.]+)\s*\}", block)
        wipes = [float(w) for w in re.findall(r"\bwipeFrom\s*:\s*([\d.]+)", block)]
        if from_m and to_m and wipes:
            f_val, t_val = float(from_m.group(1)), float(to_m.group(1))
            dur = max(0.5, t_val - f_val)
            bad = [w for w in wipes if f_val > 5.0 and w >= dur and w >= f_val]
            if bad:
                errors.append(
                    f"{tsx_path.name}: <VoxManuscriptOverlay from={{{f_val}}} to={{{t_val}}} /> uses relative wipeTiming "
                    f"(default) but wipeFrom={bad} looks like global seconds (>= {f_val}s). Pass wipeTiming=\"absolute\" or relative offsets."
                )
        elif wipes and any(w > 25.0 for w in wipes):
            warnings.append(
                f"{tsx_path.name}: <VoxManuscriptOverlay> has large wipeFrom={wipes} without wipeTiming=\"absolute\". "
                "Verify whether offsets are relative to `from` (default) or global seconds."
            )

    # Static check of literal staticFile('...') paths against repository public/
    repo_root = Path(__file__).resolve().parent.parent
    public_dir = repo_root / "public"
    if public_dir.exists():
        missing_static: list[str] = []
        missing_generated: list[str] = []
        for rel in sorted(set(re.findall(r"staticFile\(\s*['\"]([^'\"]+)['\"]\s*\)", tsx_active))):
            if not (public_dir / rel).exists():
                if rel.startswith("generated/"):
                    missing_generated.append(f"public/{rel}")
                else:
                    missing_static.append(f"public/{rel}")
        metrics["missing_static_assets"] = missing_static
        metrics["missing_generated_assets"] = missing_generated
        if missing_static:
            errors.append(f"{tsx_path.name}: Missing staticFile asset(s) on disk: {', '.join(missing_static)}")
        if missing_generated:
            warnings.append(
                f"{tsx_path.name}: Ephemeral generated asset(s) not present locally: {', '.join(missing_generated)} "
                "(restore or regenerate before rendering)."
            )


def audit_tsx(
    tsx_path: Path,
    fmt: str,
    errors: list[str],
    warnings: list[str],
    metrics: dict,
) -> None:
    tsx_raw = tsx_path.read_text(encoding="utf-8")
    tsx = strip_tsx_comments_and_imports(tsx_raw)
    light = normalize_light(tsx)

    # 1. Forbidden stock assets & modern book credits in visual cards
    for pat, reason in FORBIDDEN_STOCK_PATTERNS:
        if re.search(pat, tsx, flags=re.IGNORECASE):
            errors.append(f"TSX asset risk ({tsx_path.name}): {reason}.")
    for pat, reason in MODERN_BOOK_PATTERNS:
        if re.search(pat, light):
            errors.append(f"TSX on-screen text ({tsx_path.name}): {reason}. Show classical primary sources instead.")

    # 2. VOX PRO v2 stage check
    has_vox_pro_stage = "<VoxProStage" in tsx
    metrics["has_vox_pro_stage"] = has_vox_pro_stage
    if not has_vox_pro_stage:
        errors.append(
            f"{tsx_path.name} does not wrap the composition in <VoxProStage /> "
            "(VOX PRO v2 tactile boil + film look is mandatory to avoid generic AI slideshow appearance)."
        )
    if re.search(r"<VoxProStage\b[^>]*showFilmLook\s*=\s*\{\s*false\s*\}", tsx):
        errors.append(
            f"{tsx_path.name} disables analog film grain via showFilmLook={{false}} on <VoxProStage />. "
            "Keep VOX PRO v2 FilmLook enabled to preserve the unified channel visual identity."
        )

    # 3. Editorial & tactile mechanics + capability pillar diversity (evaluated ONLY on active code, excluding imports/comments)
    found_mechanics = [m for m in VOX_EDITORIAL_MECHANICS if m in tsx]
    found_transitions = [t for t in PHYSICAL_TRANSITIONS if re.search(rf"<{t}\b", tsx)]

    pillars: list[str] = []
    if any(tok in tsx for tok in ("props/", "<VoxStickerProp", "#stickerTorn", "<BezierTraveler", "<CauseRibbon", "<SplitMergeGroup")):
        pillars.append("cutout_props")
    if any(tok in tsx for tok in ("<VoxHandDrawnCircle", "<VoxHandDrawnArrow", "#markerEdge")):
        pillars.append("hand_drawn_annotations")
    if any(tok in tsx for tok in ("<VoxThreeStage", "<ThreeCanvas", "hijaz-map.json", "geoConicEqualArea", "regionProjection", "<LandMap", "<PathReveal", "<VoxCamera")):
        pillars.append("spatial_3d_or_map")
    has_full_bleed_paper = bool(
        "textures/paper-vintage.jpg" in tsx
        and re.search(r"inset\s*:\s*0|width\s*:\s*['\"]100%['\"]", tsx)
    )
    if has_full_bleed_paper or any(
        tok in tsx
        for tok in (
            "<VoxManuscriptOverlay",
            "<VoxTornSplitScreen",
            "<VoxAccordionTimeline",
            "<VoxWaxSealDossier",
            "<VoxBalanceScale",
            "<VoxBarChartOverlay",
        )
    ):
        pillars.append("archival_mode_b")

    metrics["vox_mechanics"] = found_mechanics
    metrics["capability_pillars"] = pillars
    metrics["physical_transitions"] = found_transitions

    if fmt == "long":
        if len(found_mechanics) < 3 or len(pillars) < 2:
            errors.append(
                f"Long video {tsx_path.name} lacks VOX PRO v2 visual richness "
                f"(mechanics={found_mechanics}, pillars={pillars}); need >= 3 mechanics and >= 2 capability pillars."
            )
        if len(found_transitions) < 2:
            errors.append(
                f"Long video {tsx_path.name} uses only {len(found_transitions)} physical VOX transitions ({found_transitions}); "
                "minimum 2 required (SlantedSheet, InkBlackout, TileMosaic, WhipBoard, CutCamera)."
            )
    else:
        if len(pillars) < 2:
            errors.append(
                f"Short {tsx_path.name} only activates {len(pillars)} visual capability pillar(s) ({pillars}) beyond bare cinema + strips. "
                "To match the VOX PRO v2 benchmark (references/12-vox-pro-benchmark-muta.jpg) without copy-pasting any template, "
                "freely combine at least 2 distinct pillars from src/engine/docs/ENGINE_CAPABILITIES.md: "
                "cutout_props (props/*.png + VoxStickerProp), hand_drawn_annotations (VoxHandDrawnCircle/Arrow/#markerEdge), "
                "spatial_3d_or_map (VoxThreeStage / D3 map / PathReveal / VoxCamera), or archival_mode_b (full-bleed parchment/Polaroid/overlay)."
            )
        if len(found_transitions) < 2:
            errors.append(
                f"Short {tsx_path.name} uses only {len(found_transitions)} physical VOX transitions ({found_transitions}); "
                "minimum 2 required (SlantedSheet, InkBlackout, TileMosaic, WhipBoard, CutCamera) — avoid bare hard-cut/fade slideshows."
            )

    # 4. Distinct cinema shot diversity (prevents 4-image loop regressions like 09-short-06)
    shot_ids = set(re.findall(r"shot\(\s*(\d+)\s*\)", tsx))
    shot_ids.update(re.findall(r"shot-(\d+)\.(?:jpg|jpeg|png|webp)", tsx))
    shot_ids.update(re.findall(r"scene-(\d+)", tsx))
    metrics["unique_cinema_shots"] = len(shot_ids)

    min_shots = 8 if fmt == "long" else 5
    rec_shots = 10 if fmt == "long" else 6
    if len(shot_ids) < min_shots:
        errors.append(
            f"{tsx_path.name} only references {len(shot_ids)} distinct cinema shots "
            f"(minimum {min_shots} for {fmt} format to prevent repetitive slideshow loops)."
        )
    elif len(shot_ids) < rec_shots:
        warnings.append(
            f"{tsx_path.name} references {len(shot_ids)} distinct cinema shots (recommended >= {rec_shots})."
        )

    # 5. Captions tactile + mobile lower-third safe zone + hideRanges hygiene (check ALL VoxCaptions tags)
    cap_matches = list(re.finditer(r"<VoxCaptions\b([^>]*)>", tsx, flags=re.DOTALL))
    if cap_matches:
        for cap_match in cap_matches:
            cap_attrs = cap_match.group(1)
            has_tactile = bool(re.search(r"\btactile\b", cap_attrs))
            if not has_tactile:
                errors.append(f"{tsx_path.name}: <VoxCaptions /> is missing the `tactile` prop (VOX PRO v2 standard).")
            top_match = re.search(r"\btop\s*=\s*\{\s*(\d+)\s*\}", cap_attrs)
            if fmt == "short" and top_match:
                cap_top = int(top_match.group(1))
                metrics["captions_top"] = cap_top
                if cap_top < 1380:
                    errors.append(
                        f"{tsx_path.name}: <VoxCaptions top={{{cap_top}}} /> sits too high (cuts across hero/subject center). "
                        "Place Shorts captions cleanly in the lower-third safe band (top={1420..1480})."
                    )
        if ("<ShortCta" in tsx or "<VoxCtaCard" in tsx or "<VoxManuscriptOverlay" in tsx) and "hideRanges" not in tsx:
            errors.append(f"{tsx_path.name}: Pass `hideRanges` to <VoxCaptions /> during ShortCta or full-page overlays so subtitles never double.")

    # 5b. Concrete runtime pitfall detectors (stuck transitions, manuscript timing, missing assets)
    detect_tsx_runtime_pitfalls(tsx, tsx_path, errors, warnings, metrics)

    if fmt == "short" and "<ShortCta" not in tsx and "<VoxCtaCard" not in tsx:
        warnings.append(
            f"{tsx_path.name}: No <ShortCta /> detected. Include the layered <ShortCta /> at a natural mid-roll pause or after the conclusion (factory/cta/README.md)."
        )

    # 6. Sound design & long static overlay check
    has_bgm = "<Bgm" in tsx
    sfx_events = len(re.findall(r"event\s*:\s*['\"]", tsx))
    metrics["has_bgm"] = has_bgm
    metrics["sfx_cue_count"] = sfx_events
    if not has_bgm:
        errors.append(f"{tsx_path.name}: No <Bgm /> track detected.")
    hard_min_sfx = 15 if fmt == "long" else 10
    rec_sfx = 22 if fmt == "long" else 14
    if sfx_events < hard_min_sfx:
        errors.append(
            f"{tsx_path.name}: Only {sfx_events} SFX cues detected (minimum {hard_min_sfx} required for {fmt} VOX PRO v2 pacing)."
        )
    elif sfx_events < rec_sfx:
        warnings.append(f"{tsx_path.name}: {sfx_events} SFX cues detected (recommended >= {rec_sfx} for {fmt}).")

    # Detect overly long continuous windowEnvelope overlays (> 35s)
    for m in re.finditer(r"from\s*:\s*([\d.]+)\s*,\s*to\s*:\s*([\d.]+)", tsx):
        dur = float(m.group(2)) - float(m.group(1))
        if dur > 35.0:
            warnings.append(
                f"{tsx_path.name}: A single overlay window lasts {dur:.1f}s ({m.group(1)}s -> {m.group(2)}s). "
                "Consider intercutting 35mm shots or camera zooms every 15-25s to avoid a static-slide feel."
            )


def audit_meta(
    meta_path: Path,
    fmt: str,
    errors: list[str],
    warnings: list[str],
    metrics: dict,
) -> None:
    raw = meta_path.read_text(encoding="utf-8")
    if meta_path.suffix.lower() == ".json":
        data = json.loads(raw)
        title = str(data.get("title", ""))
        desc = str(data.get("description", ""))
        tags = data.get("tags", [])
        combined = f"{title}\n{desc}\n{' '.join(str(t) for t in tags)}"
        metrics["meta_title_len"] = len(title)
        if len(title) > 85:
            warnings.append(f"Title is {len(title)} chars; aim for 45-65 chars for mobile CTR.")
    else:
        combined = raw

    light = normalize_light(combined)
    for pat, reason in MODERN_BOOK_PATTERNS:
        if re.search(pat, light):
            errors.append(f"Metadata ({meta_path.name}): {reason}. Cite classical primary sources instead.")

    has_classical_source = any(kw in light for kw in CLASSICAL_SOURCE_KEYWORDS)
    metrics["meta_has_classical_sources"] = has_classical_source
    if fmt == "long" and not has_classical_source:
        warnings.append(
            f"Long video metadata ({meta_path.name}) does not cite classical historical sources "
            "(e.g. ابن سعد، ابن هشام، مسند أحمد، الذهبي)."
        )


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--script", type=Path, default=None, help="Narration script (.txt)")
    ap.add_argument("--source", type=Path, default=None, help="Source chapter in 'Rijel hawla al rassoul/' (.txt)")
    ap.add_argument("--tsx", type=Path, default=None, help="Remotion composition (.tsx)")
    ap.add_argument("--meta", type=Path, default=None, help="YouTube metadata (.json or .md)")
    ap.add_argument("--format", choices=["short", "long"], default=None, help="Video format (auto-detected from TSX if omitted)")
    ap.add_argument("--max-ngram", type=int, default=8, help="Flag contiguous verbatim matches >= N words in modern prose (default: 8)")
    ap.add_argument("--out", type=Path, default=None, help="Optional JSON report output path")
    ap.add_argument("--warn-only", action="store_true", help="Always exit 0 even when YPP errors are found")
    args = ap.parse_args()

    if not any([args.script, args.tsx, args.meta]):
        raise SystemExit("ERROR: Provide at least one of --script, --tsx, or --meta.")

    fmt = args.format
    if not fmt and args.tsx and args.tsx.exists():
        fmt = detect_format(args.tsx.read_text(encoding="utf-8"), None)
    fmt = fmt or "short"

    errors: list[str] = []
    warnings: list[str] = []
    metrics: dict = {"format": fmt}

    if args.script:
        if not args.script.exists():
            raise SystemExit(f"ERROR: Script not found: {args.script}")
        if args.source and not args.source.exists():
            raise SystemExit(f"ERROR: Source not found: {args.source}")
        audit_script(args.script, args.source, args.max_ngram, fmt, errors, warnings, metrics)

    if args.tsx:
        if not args.tsx.exists():
            raise SystemExit(f"ERROR: TSX not found: {args.tsx}")
        audit_tsx(args.tsx, fmt, errors, warnings, metrics)
        if metrics.get("quran_tag_count", 0) > 0:
            clean_tsx = strip_tsx_comments_and_imports(args.tsx.read_text(encoding="utf-8"))
            if "<Bgm" in clean_tsx and not re.search(r"<Bgm\b[^>]*\bmute\s*=", clean_tsx, flags=re.DOTALL):
                errors.append(
                    "Script contains Quran API recitation ([QURAN:...]) but <Bgm /> does not pass "
                    "mute={quranMuteFrames(...)} to silence background music during recitation."
                )
            if re.search(r"﴿[^﴾]+﴾", clean_tsx):
                errors.append(
                    "Hardcoded/AI-written Quranic verse literal ﴿...﴾ found in TSX. "
                    "NEVER type Quranic text in TSX: render exclusively from API-verified "
                    "`getQuranVerseLines(captions.cues, quranRange)` / `captions.quranRanges`."
                )
            if not re.search(r"\b(VoxMushafExcerpt|getQuranVerseLines|quranRanges|textUthmani)\b", clean_tsx):
                errors.append(
                    "TSX for a Quran episode does not render verse text via official API-driven "
                    "`<VoxMushafExcerpt />` (Option 1 QCF V2 standard) or `captions.quranRanges`."
                )
            elif "VoxMushafExcerpt" not in clean_tsx:
                warnings.append(
                    "Quran episode does not use `<VoxMushafExcerpt />` (official QCF V2 Madani Mushaf standard)."
                )

    if args.meta:
        if not args.meta.exists():
            raise SystemExit(f"ERROR: Metadata file not found: {args.meta}")
        audit_meta(args.meta, fmt, errors, warnings, metrics)

    verdict = "PASS" if not errors else "FAIL"
    report = {
        "scope": "internal_static_heuristic_only_not_youtube_approval_or_artistic_qa",
        "ypp_ok": len(errors) == 0,
        "verdict": verdict,
        "errors": errors,
        "warnings": warnings,
        "metrics": metrics,
    }

    payload = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(payload, encoding="utf-8")

    # Ensure UTF-8 output on Windows consoles
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    print(payload)

    if errors and not args.warn_only:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
