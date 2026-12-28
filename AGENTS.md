# AGENTS.md — Short VOX Studio (Context Router & Invariants)

`short-vox-studio` is a cross-platform (Linux cloud / Windows) Remotion + Python creative studio for producing **Arabic VOX-style historical Shorts (`9:16`) and Long Videos (`16:9`)** from the 60 Companion biographies in `Rijel hawla al rassoul/`.

> **Core Philosophy**: Introduce ordinary people to the lives and character of the Companions through verified, simple, moving narration. The modern biography is the internal reference for the author's actual narrative and sequence; the Quran and authenticated classical sources establish facts/ethics, and [evidence-based YouTube practices](factory/YOUTUBE_PRACTICES.md) help the audience discover and understand them. See [Charter §0](factory/CHARTER.md). Never use retention formulas or copy-pasted episode templates as a substitute for editorial judgment.

---

## 1. Non-Negotiable Invariants (Always Apply)

1. **Islamic & Historical Charter**: Every story, script, visual, and metadata file MUST obey **[`factory/CHARTER.md`](factory/CHARTER.md)** (chapter perimeter, verified Sunni primary sources, full *adab*, zero depiction of the Prophet ﷺ, independent original narration and accurate historical citations).
2. **Authorization & Delivery Mode**: Determine explicit mode before mutating Git remotes, publishing, or spending paid APIs:
   - `local` *(safe default)* — local work & verification only; **no** `git push`, **no** YouTube upload.
   - `shared-git` — scoped checkpoint commits + authorized remote push (`factory_cli.py push-checkpoint --short <id> --push`).
   - `youtube` — authorized upload with private resumable receipt stored outside Git (`out/`).
3. **Preserve Historical Work**: Never delete existing productions or overwrite `manual: true` scripts. Never commit `.env`, API keys, OAuth files, or private receipts.
4. **Separate Editorial Exploration from Production**: If the user asks for ideas, angles, or scripts only, deliver editorial work directly using the writing skill — do **not** run rendering or factory production pipelines unless requested.
5. **Dedicated Short editorial owner (27 December 2026)**: Dot prepares and validates the script catalog in [editorial progress](factory/EDITORIAL_PROGRESS.md). A dedicated video-production task consumes the registered `TODO` or eligible `IN_PROGRESS` Short only; never invents/revises or registers unreviewed scripts. If the queue has no eligible reviewed Short, report it and stop. Before new AI narration, require `factory_cli.py review-short <id>`. Manual scripts are preserved, and the Long documentary workflow remains separate.

---

## 2. Progressive Context Router (Load ONLY What Your Current Phase Needs)

| Current Task / Role | Read These Sources of Truth | Do NOT Load Yet |
| :--- | :--- | :--- |
| **Environment Check** | Run `python scripts/preflight.py` (read-only) | — |
| **Editorial Ideas, Sourcing & Scripting** | [Goal-Driven Writing Skill](.agents/skills/goal-driven-historical-shorts/SKILL.md) (+ its references, including detailed Hudhayfa narrative analysis), [`factory/CHARTER.md`](factory/CHARTER.md), [`factory/YOUTUBE_PRACTICES.md`](factory/YOUTUBE_PRACTICES.md), [`factory/SCRIPT_EXTRACTION_METHOD.md`](factory/SCRIPT_EXTRACTION_METHOD.md), full chapter `Rijel hawla al rassoul/NN - *.txt` | Remotion APIs, SFX/BGM catalog, FFmpeg/upload commands |
| **Artistic Direction & Assets** | Locked script + `captions.json`, [`factory/YOUTUBE_PRACTICES.md`](factory/YOUTUBE_PRACTICES.md), [`factory/VISUAL_HOOK_METHOD.md`](factory/VISUAL_HOOK_METHOD.md), [`src/engine/docs/ENGINE_CAPABILITIES.md`](src/engine/docs/ENGINE_CAPABILITIES.md), [`references/INDEX.md`](references/INDEX.md) *(finish bar only — never template)* | Script rubric, upload CLI details |
| **Remotion Composition & Audio** | [`src/engine/docs/API_CHEATSHEET.md`](src/engine/docs/API_CHEATSHEET.md), [`src/engine/docs/TOOLS_CATALOG.md`](src/engine/docs/TOOLS_CATALOG.md), [`factory/cta/README.md`](factory/cta/README.md) *(Shorts)* or [`factory/LONG_VIDEO_METHOD.md`](factory/LONG_VIDEO_METHOD.md) *(Long)*, `public/audio/catalog.json` | Biography chapter, research notes |
| **End-to-End Video Production** | [Produce VOX Video Skill](.agents/skills/produce-vox-video/SKILL.md) | — |
| **Autonomous Factory Queue / Handoff** | [Autonomous Factory Skill](.agents/skills/autonomous-shorts-factory/SKILL.md), `python scripts/factory_cli.py next --format short` *(progressive stage context)*, `factory_cli.py doctor` | Full inventory dump (use `factory_cli.py inventory --section ...` on demand) |
| **Multi-Role / Subagent Collaboration** | [`factory/AGENT_ARCHITECTURE.md`](factory/AGENT_ARCHITECTURE.md) *(dynamic solo or delegated roles + Visual Continuity Sheet)* | — |
| **Quality Review & Institutional Memory** | [`factory/QUALITY_FRAMEWORK.md`](factory/QUALITY_FRAMEWORK.md) *(4 distinct dimensions)*, [`factory/LEARNING_LOG.md`](factory/LEARNING_LOG.md) | — |

---

## 2b. Long documentary profile (15–45 minutes)

Read [`factory/DOCUMENTARY_METHOD.md`](factory/DOCUMENTARY_METHOD.md) for long-form editorial, chapter segmentation, audio/visual QA, recovery and report. `LONG_VIDEO_METHOD.md` remains the legacy 2–5 minute micro-film guide; never use the Short or micro-film runtime formula for a documentary. Native VOX visual identity is mandatory for documentaries: use the actual Remotion VoxProStage + CinemaStage scene engine, not a slideshow or alternative renderer wrapped in OffthreadVideo; COMPOSED requires the evidence gate in DOCUMENTARY_METHOD.md. Long and Short queues are separate; automate `next --format long` / `next --format short`, assert the same format in `enter`, and preserve the shared register and existing deliveries. Do not use `--format all` in scheduled tasks.

---

## 3. Fast Operational Entry Points

```bash
# 1. Check host tools, CTA sources, Whisper cache & credentials (read-only, never prints secrets)
python scripts/preflight.py

# 2. In factory mode: inspect state consistency & get stage-scoped next action
python scripts/factory_cli.py doctor
python scripts/factory_cli.py next --format short
# Documentaries (15–45 min) have separate queue and context:
python scripts/factory_cli.py next --format long

# 3. Discover engine/CLI inventory on demand by focused section
python scripts/factory_cli.py inventory --section <editorial|capabilities|components|audio|cli|references>

# 4. Fast pre-render visual check (~20 s) BEFORE committing to a full multi-minute render
python scripts/preview_stills.py <CompositionId> out/<slug>-stills.jpg --times 0,3,15,35,55 --fps 30
```

---

## 4. Repository Map

- `Rijel hawla al rassoul/` — 60 Arabic biography source chapters (`01` → `60`).
- `factory/` — Charter, methods, agent architecture, quality framework, learning log, `state.json`, `LEDGER.md`, `reports/`, `stories/`, `references/`, and `cta/`.
- `.agents/skills/` — Goal-Driven historical writing (`goal-driven-historical-shorts`), video production (`produce-vox-video`), and factory loop (`autonomous-shorts-factory`).
- `src/engine/` — Remotion creative engine (`vox/`, `collage/`, `docs/ENGINE_CAPABILITIES.md`, `docs/API_CHEATSHEET.md`, `docs/TOOLS_CATALOG.md`, `docs/MOTION_RECIPES.md`).
- `src/episodes/` & `src/Root.tsx` — Individual compositions & Remotion registry; `src/cta/` — Reusable layered `<ShortCta />`.
- `public/` — Shared offline fonts, paper textures, Hijaz GeoJSON, 60 SFX WAVs (22 events / 20 prefixes × 3), 4 BGM beds, and episode assets (`public/generated/` is local/gitignored).
- `scripts/` & `tests/` — Cross-platform Python CLI pipeline & automated regression suite (`python -m unittest discover -s tests`).
