# Méthode de Production — Vidéos Longues YouTube 16:9 (`2–5 min`, défaut `< 3 min`)

> Ce document reste le profil historique des micro-films 2–5 min. Pour les documentaires autonomes de 15 à 45 minutes, lire [DOCUMENTARY_METHOD.md](DOCUMENTARY_METHOD.md).

Ce document standardise la création des **micro-documentaires 16:9 (`1920×1080`, `24 fps`)** du studio `short-vox-studio` afin d'obtenir dès le 1er essai un rendu **VOX × Cinéma 35 mm** monétisable (YPP-safe) et distinct d'un épisode à l'autre.

---

## 1. Charte Islamique, Fidélité Source & Principes YPP (Obligatoires)
Appliquer intégralement **[`factory/CHARTER.md`](CHARTER.md)** (identité claire du Sahabi `رَضِيَ اللَّهُ عَنْهُ`, mention explicite du Prophète `صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ`, zéro représentation visuelle du Prophète ﷺ, fidélité absolue sans fait/chiffre inventé, réécriture originale `< 8` mots de prose moderne, sources historiques classiques citées dans la description YouTube **et** le carton d'archives final, zéro copie de template).

- Enregistrer une production longue dans la file via `python scripts/factory_cli.py register-long --story NN --id NN-long-01 --title "..."` (support natif `--profile long` sur `VERIFIED` et `DELIVERED`).
- Valider l'hygiène statique via `python scripts/ypp_audit.py --script ... --source ... --tsx ... --meta ... --format long` puis prévisualiser les frames clés via `scripts/preview_stills.py` avant rendu complet.

---

## 2. Architecture du Script en 4 Actes (+ Écran de fin)

Durée cible par défaut : **`2 min 45 s – 2 min 55 s` (`< 3 min`)** (~300 à 330 mots arabes vocalisés + 12–15 s d'écran de fin), ou **`3 min 30 s – 5 min`** pour les épisodes spéciaux.

| Acte | Timing (`< 3 min`) | Objectif narratif & rétention |
| :--- | :---: | :--- |
| **Acte 1 — Hook Paradoxe** | `0:00 – 0:28` | Répond immédiatement à la promesse du titre et de la miniature (conflit, contraste fort, enjeu humain). Aucune intro générique. |
| **Acte 2 — Contexte / Voyage / Montée + CTA Mid-Roll** | `0:28 – 1:15` | Pose le décor historique et la tension via un dispositif visuel VOX dédié (ex. `VoxAccordionTimeline`, carte Natural Earth ou carnet d'archives), puis place un **CTA VOX court (`4–6 s`) au cliffhanger du milieu de la vidéo** (s'abonner / commentaire) **sans jamais citer le titre d'une autre vidéo spécifique**. |
| **Acte 3 — Climax & Retournement** | `1:15 – 2:05` | Scène pivot, preuve, confrontation ou bascule émotionnelle + 1 à 3 punchs cramoisis `<VoxCaptions dramatic: true>`. |
| **Acte 4 — Épilogue & Leçon (*العبرة*)** | `2:05 – 2:48` | Chute biographique forte + leçon spirituelle authentique (*الرؤية الإسلامية*) issue de la source (valeur ajoutée humaine clé pour YPP). |
| **Clôture Archives (Sans long outro)** | `2:48 – 2:55` | Bref carton visuel d'archives (`4–6 s`) avec les sources historiques classiques (sans recommandation orale d'une autre vidéo spécifique afin de préserver la rétention et la flexibilité de publication). |

**Règle TTS Gemini (`gemini-3.8-flash-tts`, voix `Mako`)** :
- Toujours utiliser des indications de rythme/ton en **anglais court entre `[...]`** — jamais d'arabe dans `[...]`.
- Remplacer le ligature `ﷺ` par `صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ` dans `script-tts.txt` pour une prononciation fluide.
- Aligner via `scripts/align_whisper.py`, puis projeter le texte arabe vocalisé exact via `scripts/sync_captions_text.py`.

---

## 3. Direction Visuelle VOX × Cinéma 35 mm (Anti-Répétition)

Avant de composer, consulter [`src/engine/docs/ENGINE_CAPABILITIES.md`](../src/engine/docs/ENGINE_CAPABILITIES.md), [`src/engine/docs/API_CHEATSHEET.md`](../src/engine/docs/API_CHEATSHEET.md) et [`references/INDEX.md`](../references/INDEX.md) (calibrage de finition uniquement, jamais template).

- **12 plans cinéma 35 mm photoréalistes** (3 grilles `2×2` découpées via `scripts/slice_grid.py`) : photographie de film historique réaliste (jamais de dessin plat ni d'interface SaaS bleu nuit), coupes toutes les **4 à 7 s** dans `<CinemaStage />` avec `rackFocus`, `shake` sur les pics de tension et flou doré automatique (`overlayStrength`).
- **4 objets gravés vintage détourés** sur fond vert pur `#00FF00` puis découpés via `scripts/cut_assets.py --bg-remove green`.
- **Variété obligatoire par épisode** : combiner au moins **3 mécaniques VOX distinctes** qui ne répètent pas la séquence de l'épisode précédent, dont **au moins 1 séquence Collage Mode B plein écran** (`VoxAccordionTimeline`, `<SplitMergeGroup>`, `<VoxCamera>`) :
  - Contraste / paradoxe d'ouverture → `<VoxTornSplitScreen />`
  - Voyage / étapes → `<VoxAccordionTimeline />` ou carte parchemin Natural Earth (`world-atlas/land-50m.json` + `<PathReveal />` + `<BezierTraveler />`)
  - Indices / preuves / conditions → `<VoxWaxSealDossier />` ou carnet d'archives à côté du personnage 35 mm net
  - Choix moral / comparaison → `<VoxBalanceScale />`, `<VoxBarChartOverlay />` ou Mode-B `<SplitMergeGroup />`
  - Effet domino / 1 cause → N effets → `<CauseRibbon />`
- **Sous-titres unifiés** : toujours `<VoxCaptions />` (`Amiri`, `#f5e9cc`, mot actif `#efd34b`, punch `#9e2f21`), masqués via `hideRanges` pendant les citations pleine page et l'écran de fin.
- **Audio, Prévisualisation & Rendu** : `<Bgm />` auto-ducking en 2 actes + `<SfxTrack />` du catalogue officiel ; valider d'abord les frames clés via `scripts/preview_stills.py <CompId> out/<slug>-stills.jpg --fps 24` ; sur Windows, rendre les vidéos > 3 000 frames en **2 chunks (`--concurrency=2`)** assemblés via FFmpeg + mastering `-14 LUFS` + planche de contrôle `4×4` (`scripts/review_sheet.py`) + `scripts/verify_video.py --profile long`.

---

## 4. Packaging YouTube Haute Conversion (CTR + YPP)

1. **Hiérarchie de la miniature (`1280×720`, lisible en `0,5 s` sur mobile)** :
   - **1er regard (`0,2 s`)** : sujet/visage expressif lumineux à droite, yeux nets et éclairés (jamais sombre/bouché), détouré ou détaché par une lumière chaude/claire.
   - **2e regard (`0,5 s`)** : texte papier déchiré VOX à gauche, **2 à 3 mots max** qui créent la tension **sans répéter le titre** (éviter le coin bas-droit masqué par la durée YouTube).
   - **3e regard (`1,0 s`)** : le titre sous la vidéo.
   - Préparer **2 variantes** pour le test A/B YouTube Studio.
2. **Titre (`45–60 caractères`)** : mot-clé ou paradoxe dans les 3 premiers mots, curiosité honnête tenue dès les 30 premières secondes.
3. **Description & Studio** :
   - Accroche 2 lignes + **chapitres `00:00`** + **sources historiques classiques** + question d'engagement.
   - Cocher **« Contenu modifié ou synthétique » = Oui** dans YouTube Studio lorsque la vidéo contient des visuels IA réalistes *(aucun impact négatif sur les vues ou la monétisation)*.
   - Placer les 2 éléments d'écran de fin YouTube Studio (vidéo suivante + bouton S'abonner) sur les 12–15 dernières secondes.
