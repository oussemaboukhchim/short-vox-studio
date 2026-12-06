# Short VOX Studio — Institutional Learning Log

> **Purpose**: Accumulate operational, editorial, artistic, and technical knowledge across models and episodes **without** turning isolated anecdotes into rigid rules or accumulating unbounded redundant instructions.

---

## Epistemic Classification Rules

Every entry MUST belong to exactly one of four categories:

1. **Measured Fact (`FACT`)** — Directly verified in code, logs, renders, or reproducible measurements (with source/commit/test evidence).
2. **Hypothesis / Experiment (`HYPOTHESIS`)** — Plausible explanation or unvalidated theory (explicitly tagged with what evidence would confirm or falsify it; NEVER treated as a rule).
3. **Artistic Lesson / Preference (`ARTISTIC_NOTE`)** — Non-mandatory creative observation that may help future directors without binding them.
4. **Mandatory Rule (`RULE`)** — Strictly restricted to `factory/CHARTER.md` (Islamic ethics, historical fidelity, copyright hygiene, authorization/security) and deterministic file integrity. **An isolated video success NEVER auto-promotes to a Mandatory Rule.**

### Promotion & Pruning Protocol
- **Promotion**: A `HYPOTHESIS` moves to `FACT` only after comparable multi-episode evidence (matched observation windows / reproducible runs).
- **Pruning**: Once a technical failure mode is eliminated in engine code + automated regression tests, keep a single concise archival line here and remove repetitive prose warnings from `AGENTS.md` and skills.

---

## 1. Measured Facts (`FACT`)

- **2026-12-06 · Arabic Mako TTS Pacing**: Across two independent Salman productions on `gemini-3.8-flash-tts` (`Mako`), vocalized Arabic pace measured `1.89 words/s` (197 words → 104.11 s) and `1.95 words/s` (122 words → 62.65 s). Encoded in `scripts/ypp_audit.py` as `~1.9 words/s` pre-TTS duration estimator.
- **2026-12-06 · Static TSX Checks Miss Runtime Visibility Bugs**: Both Hydrogen (stuck full-screen `InkBlackout`/`SlantedSheet` covering 8/12 review tiles) and Sol (absolute `wipeFrom` passed to relative `VoxManuscriptOverlay` causing invisible highlight across 273 frames) passed `tsc --noEmit` and legacy `ypp_audit.py`. Mitigated via engine APIs (`autoUnmount`/`until`, `wipeTiming`), static defect detectors in `ypp_audit.py`, and fast pre-render `scripts/preview_stills.py`.
- **2026-12-06 · `cut_assets.py` Interior White Perforation Root Cause**: Although `remove_solid_background` already used BFS flood-fill from borders, its `soft_zone` feather mask applied globally to `(~bg_mask) & (dist <= tolerance * 1.65)`, zeroing out interior white pixels (`gift-tray.png`). Fixed by restricting `soft_zone` strictly to a 2 px exterior fringe adjacent to `bg_mask` + per-tile grid removal.
- **2026-12-06 · Progressive Context Reduces Noise**: Injecting full 12 KB `studio_inventory` during `GENERATE_SCRIPTS` caused tool output truncation and diluted editorial focus. Fixed by stage-scoped `factory_cli.py next` + on-demand `factory_cli.py inventory --section ...`.

---

## 2. Active Hypotheses & Experiments (`HYPOTHESIS`)

- **H1 · Hudhayfa Benchmark Distribution Drivers** *(Status: `UNPROVEN`)*:
  - *Observation*: User-reported 320,770 views vs 190–1,800 on prior 10 Shorts; retention dropped 20.84 pts during mid-roll CTA (43–53 s) while gaining 1,630 subscribers.
  - *Hypothesis*: Unexpected concrete opening refusal + clear progression + emotional pride/dignity + mid-roll subscription signal may contribute to distribution.
  - *Falsification / Test*: Compare multiple published Shorts across matched observation windows with recorded montage timings, retention curves, and subscriber/view ratios before altering CTA defaults or declaring causal rules.
- **H2 · Role Specialization vs Single-Agent Execution** *(Status: `TESTING`)*:
  - *Hypothesis*: Separating independent cold-read editorial/historical review and independent visual QA from the TSX composer reduces blind spots and prevents technical compliance from crowding out artistic ambition.
  - *Falsification / Test*: Run controlled comparisons on the same chapter and model (solo sequential vs delegated review/specialists) and evaluate blind editorial quality, artistic cohesion, defect catch rate, and total runtime.

---

## 3. Artistic Lessons (`ARTISTIC_NOTE`)

- **Cohesive `2×2` Cinema Grids Improve Continuity**: In parallel Salman experiments, generating closely related shots in cohesive `2×2` cinema storyboard boards (`slice_grid.py`) yielded visibly tighter character, costume, and lighting continuity than generating 5 independent single-frame prompts without shared reference constraints. Always pair multi-shot generation with a **Visual Continuity Sheet** (`factory/AGENT_ARCHITECTURE.md` §3).
- **Pre-Render Stills Pay Back Immediately**: Rendering 6–10 targeted stills (~15–30 s) before a 5–8 minute H.264 render catches layout, timing, and transition errors at ~5 % of the iteration cost and unlocks safe artistic experimentation (e.g., comparing 2 opening compositions).
- **Proportional Capitalization Encourages Experimentation**: Keep bespoke episode scenes inside `src/episodes/<slug>/` during prototyping; promote to `src/engine/` only when proven reusable across multiple stories.

---

## 4. Audience Data Intake (When Available)

When comparable YouTube Analytics data is supplied for published episodes, log verified observations here (keeping observation windows, view-counting definitions, and video runtime explicit) before drawing editorial conclusions:

| Short ID | Observation Window | Runtime (s) | Views | Stayed to Watch | Avg View Duration | Subs / 1k Engaged | Key Observation (Fact vs Hypothesis) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `hudhayfa` *(benchmark)* | User-reported (Oct–Nov 2026) | ~82 *(est.)* | 320,770 | 60.07 % | 60 s | 9.60 | Reported metrics; MP4 & exact CTA wording unverified; causal drivers remain `HYPOTHESIS`. |
