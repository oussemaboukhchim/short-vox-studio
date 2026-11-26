# Méthode de Production — Vidéos Longues YouTube 16:9 (`2–5 min`, défaut `< 3 min`)

Ce document standardise la création des **micro-documentaires 16:9 (`1920×1080`, `24 fps`)** du studio `short-vox-studio` afin d'obtenir dès le 1er essai un rendu **VOX × Cinéma 35 mm** monétisable (YPP-safe) et distinct d'un épisode à l'autre.

---

## 1. Charte Islamique, Fidélité Source & Principes YPP (Obligatoires)
1. **Identité du Sahabi claire dès l'ouverture (`0–12 s`)** : nommer explicitement le compagnon (**الصَّحَابِيُّ الجَلِيلُ / أَحَدُ أَعْظَمِ الصَّحَابَةِ + رَضِيَ اللَّهُ عَنْهُ**) dans les 10–15 premières secondes. Ne jamais attendre le milieu de la vidéo pour faire comprendre qu'il s'agit d'un Sahabi.
2. **Nommer explicitement le Prophète ﷺ avec *adab* complet** : à chaque parole, geste ou scène concernant le Prophète ﷺ, **prononcer explicitement `رَسُولُ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ` ou `النَّبِيُّ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ`** — **JAMAIS** de pronom implicite ou sujet grammatical ambigu parlant du Prophète ﷺ sans le nommer.
3. **Fidélité absolue au texte source (`Rijel hawla al rassoul/NN - <Nom>.txt`)** :
   - Vérifier **chaque phrase du script ligne par ligne** contre le chapitre source avant de générer l'audio.
   - **Zéro fait ou chiffre inventé** (ex. distances en km, nombre inexact de personnes, compression trompeuse de deux lieux/moments distincts, dialogues fabriqués).
   - **Réécriture documentaire 100 % originale (YPP / Droit d'auteur)** : Khaled Mohammed Khaled (décédé en 1996) n'est pas dans le domaine public — ne jamais copier de tournures littéraires modernes (`>= 8 mots`) de son livre, et **ne jamais afficher ou mentionner** *« من كتاب رجال حول الرسول لخالد محمد خالد »* à l'écran ou en description. Reformuler en prose documentaire analytique originale, fidèle à 100 % aux faits et paroles authentiques, et valider avec `python scripts/ypp_audit.py --script ... --source ... --tsx ... --meta ... --format long` avant rendu et upload.
4. **Vision islamique authentique (*الرؤية الإسلامية*)** : la problématique, le vocabulaire et la leçon finale (*العبرة*) doivent exprimer le cœur spirituel authentique de l'histoire (*التوحيد، الإيمان، عهد رسول الله ﷺ، الزهد لله*), jamais un slogan de développement personnel séculier.
5. **Sources historiques classiques citées** : intégrer les sources primaires dans la description YouTube **et** dans le bandeau d'archives de l'écran de fin (*سيرة ابن هشام، الطبقات الكبرى لابن سعد، مسند الإمام أحمد، سير أعلام النبلاء للذهبي*).
6. **Contrainte visuelle islamique stricte** : **JAMAIS** de représentation visuelle du Prophète ﷺ (ni visage, ni silhouette, ni plan ambigu de mains/corps pendant une phrase décrivant une action du Prophète ﷺ — utiliser calligraphie, architecture, nature ou dossier d'archives VOX). Les plans 35 mm sobres montrant le visage des Sahaba sont autorisés.
7. **Anti-répétition (jamais le même template)** : garder 100 % la signature visuelle **VOX PRO v2** (`references/10-vox-pro-tactile.jpg`, `<VoxProStage />`), mais **ne jamais recopier la même séquence d'overlays que l'épisode précédent**.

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

Avant de composer, inspecter `references/01..09.jpg` et `src/engine/docs/TOOLS_CATALOG.md`.

- **12 plans cinéma 35 mm photoréalistes** (3 grilles `2×2` découpées via `scripts/slice_grid.py`) : photographie de film historique réaliste (jamais de dessin plat ni d'interface SaaS bleu nuit), coupes toutes les **4 à 7 s** dans `<CinemaStage />` avec `rackFocus`, `shake` sur les pics de tension et flou doré automatique (`overlayStrength`).
- **4 objets gravés vintage détourés** sur fond vert pur `#00FF00` puis découpés via `scripts/cut_assets.py --bg-remove green`.
- **Variété obligatoire par épisode** : combiner au moins **3 mécaniques VOX distinctes** qui ne répètent pas la séquence de l'épisode précédent, dont **au moins 1 séquence Collage Mode B plein écran** (`VoxAccordionTimeline`, `<SplitMergeGroup>`, `<VoxCamera>`) :
  - Contraste / paradoxe d'ouverture → `<VoxTornSplitScreen />`
  - Voyage / étapes → `<VoxAccordionTimeline />` ou carte parchemin Natural Earth (`world-atlas/land-50m.json` + `<PathReveal />` + `<BezierTraveler />`)
  - Indices / preuves / conditions → `<VoxWaxSealDossier />` ou carnet d'archives à côté du personnage 35 mm net
  - Choix moral / comparaison → `<VoxBalanceScale />`, `<VoxBarChartOverlay />` ou Mode-B `<SplitMergeGroup />`
  - Effet domino / 1 cause → N effets → `<CauseRibbon />`
- **Sous-titres unifiés** : toujours `<VoxCaptions />` (`Amiri`, `#f5e9cc`, mot actif `#efd34b`, punch `#9e2f21`), masqués via `hideRanges` pendant les citations pleine page et l'écran de fin.
- **Audio & Rendu** : `<Bgm />` auto-ducking en 2 actes + `<SfxTrack />` du catalogue officiel ; sur Windows, rendre les vidéos > 3 000 frames en **2 chunks (`--concurrency=2`)** assemblés via FFmpeg + mastering `-14 LUFS` + planche de contrôle `4×4` (`scripts/review_sheet.py`) + `scripts/verify_video.py`.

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
