# Short VOX Studio — Guide Artistique & Capacités Techniques du Moteur

> **À lire APRÈS avoir verrouillé la narration (`script`), et AVANT de concevoir la mise en scène.**
> Ce guide recense **tout ce que le moteur sait faire techniquement** pour que l'agent exécute **sa propre décision artistique** — sans jamais laisser les références ou composants existants dicter ni uniformiser la création.

---

## 1. Règle d'Or — Décision Artistique d'Abord, Outils Ensuite (*Story-First*)

1. **Partir uniquement de l'histoire et de la narration** :
   - Avant d'ouvrir `references/*.jpg` ou `TOOLS_CATALOG.md`, définis ta direction artistique à partir du récit seul : *quelle émotion dominante ? quel rythme (tension, souffle, silence, bascule) ? quel premier plan (`factory/VISUAL_HOOK_METHOD.md`) ? quelles images mentales, contrastes d'échelle, métaphores spatiales, objets ou mots méritent d'exister à l'écran ?*
2. **Utiliser le moteur pour servir ton idée — jamais l'inverse** :
   - Une fois le découpage artistique décidé, pioche librement dans les **9 capacités techniques** ci-dessous pour réaliser exactement ce que tu as imaginé (primitives 2D/SVG, plans 35 mm, découpes transparentes, 3D Three.js, cartes D3, texte graphique, son).
3. **Zéro copier-coller de composants** :
   - Les composants spécialisés déjà présents dans `src/engine/vox/` (`VoxBalanceScale`, `VoxWaxSealDossier`, `VoxTornSplitScreen`, `VoxAccordionTimeline`, `VoxManuscriptOverlay`, `VoxBarChartOverlay`) sont des **exemples de réalisations conçues pour d'autres histoires**, **PAS** un menu de templates à réutiliser d'un Short à l'autre.
   - Ne force jamais un composant existant dans un récit qui ne l'appelle pas. Si ta vision demande un dispositif graphique inédit (ou une séquence épurée 35 mm + annotations au crayon + espace 3D), **construis-le sur mesure** à partir des primitives du moteur.

---

## 2. Identité de Chaîne (FIXE) vs Liberté Artistique (100 % LIBRE)

| Ce qui reste **CONSTANT** *(ADN reconnaissable de la chaîne)* | Ce qui est **100 % LIBRE** *(décision artistique propre à chaque Short)* |
| :--- | :--- |
| **Texture & grain VOX PRO v2** : `<VoxProStage />` (boil SVG vivant à ~7,5 Hz à 30 i/s / 6 Hz à 24 i/s + `<FilmLook />` grain cinéma 35 mm). | **Architecture visuelle du récit** : aucun modèle fixe de séquence ou d'overlays. |
| **Palette éditoriale chaude** : parchemin `#f5e9cc`, jaune surligneur `#efd34b`, cramoisi `#9e2f21` / `#b82518`, encre `#17110d`. | **Dosage des médias** : cinéma 35 mm pur, collage transparent, 3D Three.js, carte géographique, typographie cinétique, papier/annotations — selon ce que l'histoire demande. |
| **Typographie & sous-titres unifiés** : polices arabes offline (`Amiri`, `IBM Plex Sans Arabic`) + `<VoxCaptions tactile />` (`#tornFibre`). | **Dispositifs graphiques sur mesure** : liberté totale d'inventer des compositions, schémas, caméras, animations 12 fps ou scènes 3D uniques pour cette histoire. |
| **Éthique & qualité broadcast** : [`factory/CHARTER.md`](../../../factory/CHARTER.md), [`factory/VISUAL_HOOK_METHOD.md`](../../../factory/VISUAL_HOOK_METHOD.md), audio `-14 LUFS`, 4 dimensions QA ([`factory/QUALITY_FRAMEWORK.md`](../../../factory/QUALITY_FRAMEWORK.md)). | **Rythme, coupes, transitions & son** : choix libre des coupes physiques, temps de respiration, silences et placement des SFX. |

---

## 2B. Matrice Intention Narrative → Instruments Créatifs *(Boussole, jamais checklist)*

| Ce que le récit a besoin de faire ressentir ou comprendre | Instruments à considérer (uniquement si utiles à cette histoire) |
| :--- | :--- |
| **Tension humaine intime, dialogue, émotion faciale** | Plans 35 mm (`CinemaStage` en grilles `2×2` cohérentes), `rackFocus`, silences, recadrages subtils, annotations légères (`VoxHandDrawnCircle`). |
| **Vérification, citation prophétique ou hadith central** | `<VoxManuscriptOverlay wipeTiming="absolute" />` sur fond cinéma flouté doré (`overlayStrength`), ou planche d'archives parchemin (`VoxPaperSheet`). |
| **Voyage, exil, route de caravane ou distance géographique** | Carte réelle D3 (`<LandMap projection={regionProjection(width, height, HEJAZ_LEVANT_BOX)} />`, `MapRoute`, `hijaz-map.json`, `<PathReveal />`) + `<BezierTraveler />`. |
| **Tactique, volume, architecture ou changement d'échelle** | `<VoxThreeStage />` (Three.js WebGL transparent) ou parallaxe 2.5D + `<VoxCamera />`. |
| **Choix moral, cause → conséquences, contraste brutal** | Objets détourés (`cut_assets.py` + `<VoxStickerProp />`), `<CauseRibbon />`, `<SplitMergeGroup />`, contraste visuel sur mesure. |
| **Rupture d'acte, passage du temps ou bascule dramatique** | Transitions physiques (`InkBlackout`, `SlantedSheet`, `TileMosaic`, `WhipBoard`, `CutCamera`, `DiscIris` — toujours avec `autoUnmount` ou `until` en overlay !). |

> **Ne force jamais** la 3D, une carte ou un nombre arbitraire d'effets quand une mise en scène cinéma sobre sert mieux le récit. Pour les signatures TypeScript exactes, lis **[`API_CHEATSHEET.md`](API_CHEATSHEET.md)** avant de coder.

---

## 3. Les 9 Capacités Techniques Disponibles dans le Moteur

### 1. Génération d'images & plans cinéma 35 mm
- **Production** : génération de plans photoréalistes 35 mm (jamais cartoon/SaaS) en 9:16 ou 16:9, ou de planches `2×2` / `MxN` découpées automatiquement via `scripts/slice_grid.py`.
- **Mise en scène** : `<CinemaStage />` (`src/engine/vox/CinemaStage.tsx`) — enchaînement de plans, Ken Burns, panoramique, `rackFocus`, tremblement caméra (`shake`), poussières dorées (`<GoldenDustMotes />`), et flou doré progressif (`overlayStrength`) lorsqu'un graphisme flotte par-dessus.
- **Premier plan** : toujours validé d'abord en silence sans sous-titres selon `factory/VISUAL_HOOK_METHOD.md`.

### 2. Planches d'éléments graphiques sur fond transparent (*Cutout Props*)
- **Production** : génération de planches d'objets/symboles/gravures sur fond uni (`auto`, vert `#00FF00`, blanc) puis extraction automatique en PNG transparents propres via `scripts/cut_assets.py --bg-remove auto|green|white` avec cartes de vérification `*-proof.png`.
- **Mise en scène** : intégrables tels quels en collage 2D/2.5D, habillés en stickers papier déchiré (`<VoxStickerProp />` + filtre `#stickerTorn`), ou animés sur des trajectoires (voir Capacité 7).

### 3. Éléments & espaces 3D (`Three.js` / `@remotion/three`)
- **Moteur** : `three`, `@remotion/three`, `@react-three/fiber` via `<VoxThreeStage />` (`src/engine/vox/VoxThreeStage.tsx`, exemple `src/episodes/starter-demo/VoxThreeDemo.tsx`).
- **Capacités** : canvas WebGL transparent superposable entre un plan 35 mm et le texte 2D — géométries, textures, lumières, caméra perspective animée par `useCurrentFrame()`. Utile quand la **profondeur, le volume, l'occlusion, un changement d'échelle ou une perspective spatiale** sert réellement le récit.
- **Rendu headless** : utiliser `--gl=swangle` si l'environnement n'a pas de GPU matériel.

### 4. Cartographie géographique réelle & données vectorielles
- **Cartes réelles** : `d3-geo`, `topojson-client`, `world-atlas/land-50m.json`, `public/geo/hijaz-map.json`, et helpers `src/engine/collage/map.tsx` (**`regionProjection(width, height, HEJAZ_LEVANT_BOX)`**, `LandMap`, `MapRoute`, `<PathReveal />` / `@remotion/paths`, marqueurs, zooms caméra).
- **Données & comparaisons** : `src/engine/collage/data.tsx`, compteurs animés, barres en `multiply`, schémas vectoriels SVG animés frame par frame.

### 5. Texte comme élément graphique & typographie cinétique
- **Polices offline** : `<ArabicText face="amiri" | "plex" />` (`public/fonts/`, zéro requête réseau).
- **Effets graphiques texte** :
  - Bandeaux papier déchiré organique (`<VoxProStrip />` avec `#tornFibre` et option `boil`),
  - Surlignage au feutre rugueux (`#markerEdge` en `mixBlendMode: 'multiply'`),
  - Typographie « ransom-note » / éditoriale (`src/engine/collage/text.tsx`, `voxbold.tsx`),
  - Mots-chocs géants plein écran et sous-titres synchronisés mot à mot (`<VoxCaptions tactile />`, avec `hideRanges` dès qu'un texte graphique pleine page ou un CTA occupe l'écran).

### 6. Style organique VOX PRO v2 & matières tactiles
- **Scène unifiée** : `<VoxProStage />` (`src/engine/vox/VoxProTactile.tsx`) monte automatiquement `<CollageFilters />` (`src/engine/collage/filters.tsx`) avec un boil SVG vivant à 6 fps et `<FilmLook />` (grain + vignettage analogique).
- **Filtres SVG prêts à l'emploi sur n'importe quel élément HTML/SVG** :
  - `#tornFibre` (bords papier déchiré à fibres réelles),
  - `#stickerTorn` (bordure sticker blanche déchirée autour d'un PNG transparent),
  - `#markerEdge` (traits de surligneur organique),
  - `#pencil` & `#crayon` (traits de crayon/craie cireux — utilisés par `<VoxHandDrawnCircle />` et `<VoxHandDrawnArrow />` ou sur n'importe quel `<path>` SVG sur mesure),
  - `#warp` (micro-tremblement organique), `#duoRed` (flash bichrome cramoisi haute tension), `#sepiaWarm`.
- **Textures & formes** : `public/textures/paper-vintage.jpg`, `src/engine/collage/materials.tsx`, `shapes.tsx`, `tokens.ts`, `<VoxPaperSheet />`.

### 7. Animations, caméra & transitions physiques
- **Rythme stop-motion 12 fps & physique** : tables `POP`, `STAMP`, `SLAP`, `table()` (`src/engine/collage/motion.ts`), `spring()` / `interpolate()` Remotion, bruit organique `@remotion/noise`, parallaxe 2.5D CSS (`perspective`, `rotateX/Y`).
- **Ancrage temporel sur les mots parlés** : `findCueTime`, `secToFrame`, `shiftCuesAfterRange` (`src/engine/vox/timing.ts`) pour résister aux nouvelles prises TTS.
- **Caméra virtuelle** : `<VoxCamera />` (`src/engine/collage/camera.tsx`) — zooms, travellings, recadrages keyframés sur une scène/table de travail complète.
- **Mouvements sémantiques** (`src/engine/vox/SemanticMotion.tsx`) : `<BezierTraveler />` (déplacement sur courbe), `<CauseRibbon />` (lien cause → effet), `<SplitMergeGroup />` (éclatement / rassemblement d'éléments).
- **Transitions physiques** (`src/engine/collage/transitions.tsx`) : `<CutCamera />` (poussée/impact de coupe), `<SlantedSheet />` (balayage feuille de papier), `<InkBlackout />` (voile d'encre), `<TileMosaic />` (mosaïque), `<WhipBoard />` (whip-pan), `<DiscIris />` (iris à disques) — utiliser `autoUnmount` ou `until` en overlay !

### 8. Éléments sonores & pipeline audio broadcast
- **Voix off** : `scripts/tts_gemini.py` (Gemini `Mako` avec indications de jeu en anglais `[...]`), alignement mot à mot `scripts/align_whisper.py` + projection vocalisée exacte `scripts/sync_captions_text.py`.
- **Musique (`<Bgm />`)** : 4 ambiances documentaires dans `public/audio/bgm/` avec auto-ducking automatique sous la voix (ou génération procédurale via `scripts/generate_bgm.py`).
- **Sound design (`<SfxTrack />`)** : **22 événements × 3 variantes = 60 SFX WAV** (`public/audio/catalog.json` : `titleHit`, `slam`, `stamp`, `whip`, `pageTurn`, `highlight`, `scribble`, `popIn`, `burst`, `inkBlackout`, `mosaic`, `mapFly`, `payoff`, `seal`, etc.) calés à la frame exacte des mouvements.
- **Mastering** : `scripts/master_audio.py` (EBU R128 deux passes à `-14 LUFS`).

### 9. CTA en couches & contrôles rapides
- **CTA modulaire** : `<ShortCta />` (`src/cta/ShortCta.tsx` + `factory/cta/README.md`) assemblant vidéo, voix et sous-titres comme couches séparées (politique unifiée dans `factory/CHARTER.md` §4).
- **Vérification rapide & 4 dimensions** : `scripts/preflight.py`, `scripts/preview_stills.py` (aperçu clé en ~20 s avant rendu complet), `scripts/ypp_audit.py` (pré-contrôle heuristique interne), `scripts/review_sheet.py`, `scripts/verify_video.py`, et [`factory/QUALITY_FRAMEWORK.md`](../../../factory/QUALITY_FRAMEWORK.md).

---

## 4. Capitalisation proportionnée & liens techniques
- **[`API_CHEATSHEET.md`](API_CHEATSHEET.md)** : signatures TypeScript exactes, origines de temps et cycle de vie des transitions.
- **[`TOOLS_CATALOG.md`](TOOLS_CATALOG.md)** : catalogue descriptif des briques et scripts CLI.
- **[`references/INDEX.md`](../../../references/INDEX.md)** : niveau de finition visuelle attendu (jamais un modèle à recopier).
- **Capitalisation proportionnée** : prototype librement dans `src/episodes/<slug>/`. Ne promeus un nouveau composant dans `src/engine/` + `TOOLS_CATALOG.md` + `references/` que lorsqu'il est réellement réutilisable sur plusieurs histoires.
