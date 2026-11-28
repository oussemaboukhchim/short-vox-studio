# Visual References & Creative Showcase (`references/`)

Lightweight JPEG contact sheets (never commit `.mp4` files here).
Every agent SHOULD inspect relevant contact sheets via `read_file` before designing a new Short — and **MUST add a new capture here whenever it invents a new reusable creative effect or component**.

| Capture | Style / Effect | Key Components | When to Use |
| :--- | :--- | :--- | :--- |
| [01-vox-cinema-usayd.jpg](01-vox-cinema-usayd.jpg) | **Unified VOX × Cinema (35 mm + Blurred Golden Overlays)** | `CinemaStage`, `VoxManuscriptOverlay`, `VoxBarChartOverlay`, `VoxCaptions`, `PathReveal` | Dramatic historical narration: live 35 mm shots that blur & golden-darken behind floating VOX maps, full-page highlighted quotes (no bottom captions), multiply bar charts, and crimson single-word climax (`أنصفت!`). |
| [02-collage-journey.jpg](02-collage-journey.jpg) | **Transparent Cutout Journey & Packet Split/Merge** | `BezierTraveler`, `SplitMergeGroup`, `VoxBold`, `SfxTrack`, `cut_assets.py` | Explaining a journey, caravan, letter transmission, or system: 1 object splits into transparent pieces → hops along a drawn Bezier arc on a map → reassembles at destination. |
| [03-collage-cause-ribbons.jpg](03-collage-cause-ribbons.jpg) | **Engraved Cutouts + Growing Cause→Effect Ribbons** | `CauseRibbon`, `VoxCamera`, `SLAP`, `FilmLook`, `cut_assets.py` | Explaining 1 cause → multiple outcomes (e.g. 1 ambassador → 3 tribes, 1 decision → 3 consequences) with camera pullback, animated ribbons, and spring-slap transparent props. |
| [04-vox-captions-style.jpg](04-vox-captions-style.jpg) | **Signature VOX Torn-Paper Arabic Captions** | `VoxCaptions`, `ArabicText`, `VoxTornBanner` | Default subtitle style across ALL Shorts: offline `Amiri` bold on `#f5e9cc` torn paper chips, active spoken word enlarged & punched in VOX yellow `#efd34b`. |
| [05-vox-balance-scale.jpg](05-vox-balance-scale.jpg) | **Animated VOX Archival Balance Scale** | `VoxBalanceScale`, `CinemaStage`, `cut_assets.py` | Moral/historical trade-off scenes (Luxury vs Faith, Power vs Truth): transparent cutouts drop onto right pan (tilts right), then decisive cutout drops onto left pan and tips beam with spring physics & golden glow over blurred golden cinema. |
| [06-vox-cta-card.jpg](06-vox-cta-card.jpg) | **YPP-Safe Animated VOX Mid-Roll CTA Card** | `VoxCtaCard`, `CinemaStage`, `SfxTrack` | Mandatory unique mid-roll CTA (placed at the cliffhanger pause right before the climax, ~4–6 s, unique spoken line + story-specific headline/prop, bottom captions hidden). |
| [07-vox-torn-split-screen.jpg](07-vox-torn-split-screen.jpg) | **Diagonal Torn-Paper Dual-Cinema Split Screen** | `VoxTornSplitScreen`, `CinemaStage`, `VoxCaptions` | Instant visual paradox / duality hook (Wealth vs Slavery, Luxury vs Hardship) ripping two live 35 mm cinema plates across a jagged paper seam. |
| [08-vox-accordion-timeline.jpg](08-vox-accordion-timeline.jpg) | **Mode-B Camera-Panning Polaroid Accordion Timeline** | `VoxAccordionTimeline`, `VoxCamera`, `VoxTornBanner` | Multi-city / multi-year journey or chronological turning points staged on warm halftone archival paper with taped Polaroids and `<VoxCamera>` pullback. |
| [09-vox-wax-seal-dossier.jpg](09-vox-wax-seal-dossier.jpg) | **Archival Case-File Dossier with Slamming Wax Seals** | `VoxWaxSealDossier`, `VoxWaxSealStamp`, `CinemaStage` | Investigative proofs, secret signs, conditions, or treaty clauses verified live with slamming crimson & gold scalloped wax seal stamps. |
| [10-vox-pro-tactile.jpg](10-vox-pro-tactile.jpg) | **VOX PRO v2 Tactile Motion Standard (Default Quality Bar!)** | `VoxProStage`, `VoxProStrip`, `VoxStickerProp`, `VoxHandDrawnCircle`, `VoxHandDrawnArrow`, `InkBlackout`, `SlantedSheet`, `TileMosaic`, `WhipBoard`, `CutCamera`, `FilmLook` | **Mandatory baseline for ALL new Shorts & Long Videos**: live 6 fps `<CollageFilters />` boil (`#tornFibre`, `#stickerTorn`, `#markerEdge`, `#pencil`, `#duoRed`), physical paper/ink transitions (zero bland crossfades), 12 fps `POP`/`STAMP` cutouts, 2.5D parallax & 3D tilted desks. |
| [11-vox-three-stage.jpg](11-vox-three-stage.jpg) | **Three.js spatial reveal** | `VoxThreeStage` | Reveal the order and depth of three layers as the stack opens in perspective. |

---

## How to Register a New Creative Invention
Whenever you invent a reusable Remotion visual component or motion effect in `src/engine/`:
1. Render a clean JPEG capture (`<= 300 KB`, max width `1400 px`) showing the effect in action and save it as `references/<NN>-<slug>.jpg`.
2. Add one row to the table above linking the capture to your component name.
3. Document the component using the exact standard template in `src/engine/docs/TOOLS_CATALOG.md`.
4. Commit and push via `python scripts/factory_cli.py push-checkpoint -m "feat(engine): add <ComponentName> + visual reference"`.
