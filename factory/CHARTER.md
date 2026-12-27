# Short VOX Studio — Non-Negotiable Charter & Studio Standards

> **Single Source of Truth** for Islamic ethics (*adab*), historical sourcing, copyright/attribution hygiene, authorization boundaries, and unified channel defaults.
> Other guides link here instead of repeating these rules.

---

## 1. Historical Sourcing & Islamic *Adab* (Mandatory on All 60 Biographies)

1. **Chapter Scope (`Rijel hawla al rassoul/NN - <Nom>.txt`)**:
   - Read the complete supplied chapter before choosing angles. The chapter defines the editorial perimeter (events, virtues, traits, lessons).
   - Use reliable Sunni classical sources (*Sahih al-Bukhari*, *Sahih Muslim*, *Musnad Ahmad*, *Tabaqat Ibn Sa'd*, *Sirat Ibn Hisham*, *Siyar A'lam al-Nubala'* via Al-Maktaba al-Shamela or reliable primary editions) to **verify, clarify, or correct** details of the selected episode — never to import unrelated stories outside the chapter.
   - Distinguish **verified**, **pending/disputed**, and **excluded** angles. Never publish unverified or disputed claims, fabricated dialogue, invented motives/emotions, or unattested figures. Preserve verified quotations accurately.
2. **Sahabi Identity & Honorifics**:
   - Always honor Companions with **`رَضِيَ اللَّهُ عَنْهُ`** (or `رَضِيَ اللَّهُ عَنْهَا` / `رَضِيَ اللَّهُ عَنْهُمَا` as appropriate) and maintain full respect for every Companion.
   - **Timing of identity**: Default guidance is to make clear early (within the opening movement, typically `0–15 s`) that the protagonist is a Companion. When a brief delayed reveal genuinely strengthens the opening hook (per `.agents/skills/goal-driven-historical-shorts/SKILL.md`), introduce the Companion identity promptly once the opening tension is set — never leave the viewer guessing into the middle of the Short.
3. **Explicit Naming & *Adab* for the Prophet ﷺ**:
   - Whenever attributing ANY statement, action, or scene to the Prophet ﷺ, **name him explicitly** (`رَسُولُ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ` or `النَّبِيُّ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ`) — never rely on an ambiguous pronoun.
   - Spell out `صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ` in TTS narration scripts (avoid ligature `ﷺ` inside TTS text so speech synthesis pronounces the blessing cleanly).
4. **Zero Visual Depiction of the Prophet ﷺ**:
   - **NEVER** visually depict the Prophet ﷺ — no face, no silhouette, no symbolic shadow, and no ambiguous human hand/body shot during lines describing his actions. Use historical architecture, natural light, landscapes, calligraphy, or archival parchment/manuscript graphics.
   - Dignified, sober 35 mm cinema portrayals of Companions are permitted (zero gore, zero sensationalism).
5. **Authentic Islamic Vision (*الرؤية الإسلامية*)**:
   - Present Companions as inspiring examples for Muslim viewers through their verified words, choices, and consequences (*التوحيد، الإيمان، اتّباع السنة، الزهد لله*). Keep this purpose implicit in the storytelling — never turn it into a flat lecture or secular self-help slogan.
6. **Quranic Recitation & API Standard (*آداب تلاوة القرآن الكريم*)**:
   - **ZERO AI-Generated Quran (Neither Audio NOR Text)**:
     - **Audio**: **NEVER** send any Quranic verse (*Ayah*) to Gemini TTS.
     - **Text**: **NEVER** write, transcribe, or type Quranic Arabic text by hand or by AI inside `.txt` scripts, `.tsx` compositions, or overlays (zero hardcoded `﴿...﴾` literals anywhere).
     - **Single Verified Source (API-Only + Official QCF V2 Mushaf)**: In `.txt` scripts, write **ONLY** the reference tag `[QURAN:surah:ayah]` (or `[QURAN:surah:start-end]`). `scripts/tts_gemini.py` automatically fetches authentic human Qari recitation via `scripts/quran_api.py` (default reciter: Mishary Rashid Alafasy `alafasy`; configurable via `--qari` or `QURAN_QARI`), verified Uthmani text from AlQuran.cloud, AND official King Fahd Complex **QCF V2 Madani Mushaf** page fonts (`public/fonts/qcf-v2/p{page}.woff2`) + millisecond word-by-word segments from Quran.com API v4 into `narration.quran.json` → `captions.json` (`quranRanges[].mushaf`). In `.tsx` compositions, render Quranic verses **using `<VoxMushafExcerpt data={quranRange.mushaf} audioStartSec={quranRange.start} />`** (enforced statically by `scripts/ypp_audit.py`).
   - **Before the Ayah (*قبل التلاوة*)**: Always introduce Allah's speech with a reverent Sunni formula in the narration (e.g. `قَالَ اللَّهُ تَعَالَى`, `يَقُولُ اللَّهُ تَعَالَى`, `فَأَنْزَلَ اللَّهُ تَعَالَى`, `فِي الْقُرْآنِ`), followed by a clean silent pause (`0.45 s` default) and **complete BGM silence** (`<Bgm mute={quranMuteFrames(captions.quranRanges, fps)} />`) with zero overlapping SFX. Isti'adha (`أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ`) is available via `--istiadha` or `|istiadha`; Basmala is strictly forbidden on Surah At-Tawbah (9).
   - **After the Ayah (*بعد التلاوة*)**: Leave a respectful silent pause (`0.60 s` default) before resuming narration or fading BGM back in. Follow the strict Sunnah standard: **do not** habitually append « صَدَقَ اللَّهُ الْعَظِيمُ » after reciting a verse.

---

## 2. Copyright & Attribution Hygiene (YPP-Safe Practices)

- **Modern Book Prose Is NOT Public Domain**: Khaled Mohammed Khaled (d. 1996) is protected by copyright. Use `Rijel hawla al rassoul/` strictly as a factual editorial perimeter — **rewrite all narrative prose originally** (zero verbatim spans `>= 8` words copied from his modern non-quoted prose).
- **Primary Source Citations Only**: Direct classical hadiths, Quranic verses, and verified historical quotations are preserved faithfully. Cite only classical public-domain primary sources (*صحيح البخاري، صحيح مسلم، مسند الإمام أحمد، الطبقات الكبرى لابن سعد، سيرة ابن هشام، سير أعلام النبلاء للذهبي*) in descriptions, end cards, and production notes — **never** credit *"من كتاب رجال حول الرسول لخالد محمد خالد"* on-screen or in metadata.
- **No Uncleared External Stock**: Only use verified original studio assets, public-domain data (`world-atlas`, `hijaz-map.json`), bundled fonts (`public/fonts/`), and bundled royalty-free audio (`public/audio/`).
- **Important Disclaimer**: `scripts/ypp_audit.py` is an **internal static heuristic pre-check**. Passing it is necessary hygiene, **NOT** a guarantee of YouTube Partner Program approval or a substitute for editorial/visual QA.

---

## 3. Unified Channel Identity vs Creative Freedom

| Fixed Channel Identity (*Recognizable Studio DNA*) | Creative Freedom (*Story-Driven Choices*) |
| :--- | :--- |
| `<VoxProStage />` with `<FilmLook />` enabled (tactile SVG boil + analog 35 mm grain/vignette). | Visual narrative structure, shot rhythm, and scene design — **zero mandatory templates**. |
| Warm archival palette (`#f5e9cc` parchment, `#efd34b` highlight, `#9e2f21` crimson, `#17110d` ink) + offline `Amiri` / `IBM Plex Sans Arabic`. | Instrument mix from `src/engine/docs/ENGINE_CAPABILITIES.md` (35 mm cinema, cutouts, annotations, 3D, D3 maps, archival boards, custom TSX). |
| Unified `<VoxCaptions tactile />` in the lower-third safe band on Shorts (`top={1420..1480}`, default `1460`, hard floor `>= 1380`; `hideRanges` during full-page overlays/CTA). | Optional use of 3D, maps, or bespoke components ONLY when they serve comprehension or emotion. |
| Broadcast mix: `-14 ± 1 LUFS`, AAC 48 kHz, H.264 MP4, A/V boundary delta `<= 0.25 s`. | Pacing, silences, and SFX density (default heuristic floor `10` Short / `15` Long; target `12–16` Short / `22+` Long; never pad meaningless sounds). |

---

## 4. Short CTA Policy (Resolved Single Rule)

- **Preferred Hudhayfa format (Shorts)**: Aim first for a natural narrative loop **and** the official layered **`<ShortCta />`** (`src/cta/ShortCta.tsx`, documented in `factory/cta/README.md`) in the middle. The user considers both features contributors to the reference's success; preserve them as the preferred replication condition, not an inflexible template or proven causal law. Every Short includes the CTA unless explicitly waived:
  - **Preferred mid-roll variant (`<ShortCta />`, 10 s / 300 f @ 30 fps)** at a natural narrative pause (keeping dialogue questions and answers together; targeting the ~43–53 s Hudhayfa window when the story naturally permits). Plan this pause and a genuine loop at script-writing time.
  - **Fallback ending variant (`<ShortCta ending />`, 9.1 s / 273 f @ 30 fps)** immediately after the conclusion when no suitable mid-story pause exists. A complete non-looping ending is allowed if no natural loop fits; do not force one (especially when using the ending CTA). A Short without a loop may still use mid-roll when appropriate. Briefly explain meaningful departures during editorial review; never reject a good story solely for these departures.
- **Omission Rule**: Only omit `<ShortCta />` when explicitly requested by the user. Do **not** drop `<ShortCta />` solely on the basis of local retention drop during the CTA window (the subscriber/distribution causality remains untested).
- **Long Videos (`16:9`)**: Use `<VoxCtaCard />` per `factory/LONG_VIDEO_METHOD.md` (never inline spoken mentions of specific other video titles).
- **No Inline Spoken CTAs in `.txt`**: Never write a makeshift spoken subscription line inside the Arabic narration `.txt`; leave the pause/ending clean for `<ShortCta />`.

---

## 5. Authorization, Secrets & Delivery Boundaries

- **Explicit Execution Mode**: Every production starts with an explicit mode:
  - `local` *(default safe mode)*: local commits/renders only; no remote `git push`, no YouTube upload.
  - `shared-git`: scoped checkpoint commits and authorized remote `git push` (`factory_cli.py push-checkpoint --short <id> --push`).
  - `youtube`: authorized YouTube Data API upload with private resumable receipt stored outside Git (`out/`).
- **Never Without Explicit Authorization**: Never `git push`, never upload/publish a video, and never invoke paid external APIs when the user's request does not authorize them.
- **Secrets Hygiene**: Never commit `.env`, API keys, `client_secret*.json`, `youtube_token.json`, or `*-youtube-receipt-v1.json`. Never print secret values in logs or reports.
