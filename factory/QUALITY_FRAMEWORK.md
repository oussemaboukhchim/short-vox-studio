# Short VOX Studio — 4-Dimension Quality Framework

> **Core Principle**: Static TSX compliance is NEVER artistic validation, and a self-assigned `/10` score is NEVER editorial proof. Every production is evaluated across **four distinct dimensions**, each with its own evidence and verdict.

---

## 1. The Four Quality Dimensions

### Dimension 1 — Historical & Religious Quality *(Blocking Gate)*
- **What is checked**:
  - [Charte §0](CHARTER.md): verify honesty, fairness and adab across script, description, thumbnail, captions, CTA, visual/audio, not just the narration. Public historical citations name the original books and reference numbers/pages, not lookup websites; they must match the exact facts verified; realistic generated imagery must be disclosed.
  - Perimeter fidelity to the complete chapter in `Rijel hawla al rassoul/NN - <Nom>.txt`.
  - Independent verification of material events and quotations against reliable Sunni primary sources (*Bukhari, Muslim, Ahmad, Ibn Sa'd, Ibn Hisham, Al-Dhahabi*) with explicit citation and grading where applicable.
  - Zero fabricated dialogue, motives, figures, or causal links; original narrative from verified facts; no protected modern expression or misleading attribution (overlap check is only a heuristic).
  - Full Islamic *adab* (`رَضِيَ اللَّهُ عَنْهُ`, explicit naming & full blessing `صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ` whenever attributing speech/action to the Prophet ﷺ).
  - **ZERO visual depiction of the Prophet ﷺ** (no face, silhouette, shadow, or ambiguous hand/body shot).
- **Evidence**: Research Dossier (`sources` in `scripts.json`), `ypp_audit.py` prose overlap metric, and **human/independent historical review** of script + visuals.
- **What automated tools CANNOT prove**: Chain authenticity/grading, semantic distortion, subtle disrespect, or visual depiction inside generated images.

### Dimension 2 — Editorial Quality *(Pre-TTS Gate)*
- **What is checked**:
  - **First-listen clarity**: A non-specialist Muslim viewer understands who is acting, where/when, and what is at stake from this single video alone.
  - **Honest promise → payoff**: Title, Frame 0, and opening line make the same truthful promise that the ending fulfills.
  - **Natural Arabic oral cadence**: Vivid spoken fusha, zero Wikipedia/report framing, clean rhythm, well-timed context (arriving when it clarifies action, not stalling it).
  - **Narrative progression**: Successive meaningful discoveries (not obligatory twists) keep the audience moving; the verified action makes the quality of the Companion perceptible. Refer to [Hudhayfa narrative analysis](../.agents/skills/goal-driven-historical-shorts/references/hudhayfa-narrative-analysis.md).
  - **Character lens and evidence**: Follow the book's original narrative progression and verified events, letting its actual perspective emerge without imposing a character thesis. Review what the listener can retell, not only whether they watched. Apply [YouTube evidence and packaging/retention review](YOUTUBE_PRACTICES.md), which distinguishes platform guidance, research, and untested channel hypotheses.
  - **Standalone value**: Overlap with other Shorts is fine; the narrative stands completely on its own.
  - **Preferred loop and mid-story CTA**: First look for a natural replay transition and a pause for the official CTA; a complete non-looping conclusion or a CTA after the conclusion are valid fallbacks when the story requires them. Record the reason, not a penalty solely for their absence. Follow the [Short CTA policy](CHARTER.md).
- **Evidence**:
  - Read-aloud test + `estimated_duration_s` (`ypp_audit.py --script ...`).
  - **`editorial_review` (Cold-Read + Objection)**: A reviewer (ideally independent and **blinded from the author's `/10` score**) answers:
    1. *What did you understand is happening, who is the protagonist, and what stays with you?*
    2. *What is the single weakest or most confusing moment?*
    3. *Does the ending fulfill the opening promise without a tacked-on lecture?*
- **Rule**: A self-score like `9.5/10` is only a queue-sorting aid — never standalone proof of quality. For AI Shorts, record the actual promise/opening, progression, payoff/closing, source checks, weakest passage and resolution on the final SHA-256 and title. See [manifest contract](SCRIPT_EXTRACTION_METHOD.md). Run `factory_cli.py review-short <id>` before new TTS; a structural pass never proves independent review, source truth, or oral quality.

### Dimension 3 — Artistic & Audiovisual Quality *(Pre-Render Stills + Final Review Gate)*
- **What is checked**:
  - **Opening hook (Frame 0)**: Passes silent phone-size check first (`factory/VISUAL_HOOK_METHOD.md`), then checked with the opening spoken line and captions.
  - **Visual continuity**: Consistent protagonist face, age, clothing, era, lighting, and palette across shots (checked against the **Visual Continuity Sheet**).
  - **Purposeful visual choices**: Every overlay, cutout, annotation, transition, map, or 3D scene adds comprehension or emotional weight — never decoration to satisfy a heuristic count.
  - **Visual clarity & timing on rendered frames**: No stuck transitions (`InkBlackout`/`SlantedSheet`), no invisible manuscript highlights (`wipeTiming`), no caption overlaps during quotes/CTA, clean alpha cutouts (`*-proof.png`), readable Arabic typography inside mobile safe zones.
- **Evidence**:
  - Review actual title, thumbnail, first frame, opening with voice/captions and metadata for shared promise, mobile readability, respectful representation and accurate source/disclosure.
  - Cutout `*-proof.png` inspection (light + dark background).
  - **Pre-render `scripts/preview_stills.py` sheet** inspected via vision BEFORE full render (Frame 0, each act shift, every transition `+2 frames`, manuscript highlight mid-wipe, CTA join).
  - **Final `scripts/review_sheet.py` contact sheet** (+ targeted frames around complex scenes) inspected via vision.
- **Explicit Limit**: Passing `ypp_audit.py` on TSX source code does **NOT** verify artistic quality or screen visibility.

### Dimension 4 — Technical & Delivery Quality *(Deterministic Gate)*
- **What is checked**:
  - **Build & assets**: `npm run typecheck` (`0` errors) + `scripts/preflight.py --episode <id> --tsx <path>` (`0` missing assets).
  - **Audio alignment & diction**: `sync_captions_text.py` `alignmentStats` (`match_ratio`, `interpolated_ratio`) + comparative listening check on proper names, honorifics, quotes, and transitions.
  - **Rendered file integrity (`scripts/verify_video.py`)**:
    - Short: `1080×1920`, `30 fps`, MP4 H.264, AAC `48 kHz`, `-14 ± 1 LUFS`, A/V boundary delta `<= 0.25 s`, audible track, SHA-256 recorded.
    - Long: `1920×1080`, `24/25/30 fps`, same audio/sync/LUFS contract.
  - **Delivery honesty**: Distinguish exact `delivery_state`:
    - `local_verified` (SHA-256 matched local file only)
    - `youtube_private_confirmed` / `youtube_unlisted_confirmed`
    - `youtube_scheduled_confirmed` (server-confirmed `publishAt` — **not yet publicly live**)
    - `youtube_public_confirmed` (server-confirmed public status)
- **Explicit Disclaimer**: `ypp_audit.py` is an internal heuristic pre-check — **never** present it as a YouTube YPP certification or guarantee of monetization/distribution.

---

## 2. QA Verdict Record Template (Save in `factory/reports/<id>.md` Producer Notes)

```markdown
## Producer Notes
<!-- PRODUCER_NOTES_START -->
### 4-Dimension QA Verdicts
- **Historical & Religious**: PASS | FAIL — [verified sources, zero Prophet ﷺ depiction, adab check]
- **Editorial**: PASS | NEEDS_REVISION — [cold-read summary + main objection & resolution]
- **Artistic**: PASS | NEEDS_REVISION — [Frame 0 silent check, continuity check, preview_stills & review_sheet observations]
- **Technical & Delivery**: PASS | FAIL — [typecheck, alignment match_ratio, verify_video LUFS/sync/SHA, delivery_state]
<!-- PRODUCER_NOTES_END -->
```
