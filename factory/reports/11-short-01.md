# Production Report — `11-short-01`

- **Story**: `11` — أبو موسى الأشعري (`Rijel hawla al rassoul/11 - أبو موسى الأشعري.txt`)
- **Title**: لماذا كره أبو موسى الأشعري أن يحكي ما جرى لقدميه؟
- **Format**: `short`
- **Score**: `9.0/10` (Origin: `AI_GENERATED`)
- **Execution Mode**: `youtube`
- **Status**: `BLOCKED`
- **Current / Last Agent**: `cloud`
- **Entered (UTC)**: `2026-12-26T04:01:25Z`
- **Exited (UTC)**: `2026-12-26T04:06:53Z`
- **Delivery / YouTube**: _pending_
- **Delivery State**: `-`
- **Verified (UTC)**: `-`
- **YouTube scheduled (UTC)**: `-`

## Checkpoints (Resume from the first unchecked item)

- [x] `SCRIPT_READY`
- [ ] `TTS_DONE`
- [ ] `ALIGNED`
- [ ] `ASSETS_READY`
- [ ] `COMPOSED`
- [ ] `RENDERED`
- [ ] `MASTERED`
- [ ] `VERIFIED`
- [ ] `DELIVERED`

## Activity Log

- `2026-12-26T04:01:25Z` — **ENTRY** (`TTS_DONE`): Six hommes, une monture. Le tissu et le secret de l’œuvre. Bukhari 4128.
- `2026-12-26T04:06:53Z` — **EXIT** (`BLOCKED`): SCRIPT_READY. TTS Gemini et accès YouTube indisponibles. Sept plans et composition préparatoire conservés. Aucun téléversement.

## Producer Notes
<!-- PRODUCER_NOTES_START -->
### Préparation du 26 décembre 2026
Archive GitHub main 2b8695b vérifiée par son arbre Git. Aucun checkout hérité, aucun reçu local récupérable. Contrôles de la file et du chapitre 11 effectués. Source du récit et des deux citations vérifiée dans [صحيح البخاري ٤١٢٨](https://sunnah.com/bukhari:4128). Le motif final reste explicitement attribué au rapporteur.
### Continuité visuelle prévue
Hijaz, VIIe siècle. Abou Moussa, adulte à barbe noire courte, turban écru et manteau indigo mat. Choix de reconstitution, âge précis indéterminé. Soleil rasant, roches ocre, lin écru effiloché. Ouverture à hauteur de la cheville, tension de la bande serrée par la main au-dessus du milieu, sans plaie visible. À la mention du Prophète ﷺ, uniquement une selle vide et des roches, aucun corps ni ombre humaine. Diagramme de six tours autour d’une selle, puis dépliage du tissu en fac-similé typographique distinguant la parole du commentaire du rapporteur. Retour au tissu pour la chute.

### Éléments disponibles
Sept plans synthétiques retenus après inspection. Vue aérienne écartée pour un figurant en trop. Sur l’ouverture muette, la main tire le lin en diagonale au-dessus du pied enveloppé. Référence 12 examinée pour la densité et le contraste. Composant préparatoire Riqa.tsx piloté par les repères de paroles. Deux types de transition, schéma animé et annotation au crayon, 14 SFX, sous-titres à 1460, CTA final en couches. TypeScript et audit statique script + source + TSX + métadonnées réussis. Estimation de 70 s de voix et 9,1 s de CTA. Aucun minutage réel disponible.

16 images de prévisualisation inspectées sous Chromium headless avec un minutage estimatif local, sans voix. Avance du bandeau initial pour sa lisibilité dès la première image. Aucun fichier de simulation inclus dans Git.

### Blocage et reprise
La commande de narration échoue car GEMINI_API_KEY est absente. Aucun accès OAuth YouTube configuré dans cet environnement. Aucun transfert lancé. Le dernier jalon attesté reste SCRIPT_READY.
Après rétablissement des accès, reprendre explicitement avec `python scripts/factory_cli.py enter 11-short-01 --format short --agent cloud --mode youtube` car next ne reprend pas automatiquement les Shorts BLOCKED. Générer la piste, aligner, vérifier les repères, puis brancher Riqa dans src/Root.tsx avec cues, duration et narration et utiliser riqaFrames(duration) à 1080 × 1920, 30 fps. Refaire la prévisualisation synchronisée et tous les contrôles. Rendu final, mastering, planche 4×3, vérification et programmation restent à faire. Déclarer les médias synthétiques et conserver le reçu hors Git.
<!-- PRODUCER_NOTES_END -->
