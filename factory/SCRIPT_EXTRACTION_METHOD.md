# Méthode d'Extraction et de Notation des Shorts (60 Histoires — رجال حول الرسول)

Chaque histoire dans `Rijel hawla al rassoul/NN - <Nom>.txt` suit exactement ce protocole avant toute production vidéo.

---

## 1. Vérifier d'abord les scripts manuels
Avant de générer quoi que ce soit pour une histoire `NN` :
- Vérifier si `factory/stories/NN/scripts.json` ou `factory/stories/NN/scripts.md` existe déjà.
- Si l'utilisateur a déjà pushé des scripts manuels, **NE PAS les écraser** : les enregistrer tels quels (`"manual": true`) et passer directement à la production.

---

## 2. Génération de 10 Shorts à partir du texte source
Si aucun script n'existe encore pour l'histoire `NN` :
1. Lire **l'intégralité** du fichier `Rijel hawla al rassoul/NN - <Nom>.txt`.
2. Identifier les **10 moments les plus puissants, distincts et complets** de la biographie (chaque Short raconte un seul micro-drame autonome, sans redondance entre les 10).
3. Rédiger chaque Short en **arabe classique fluide, vocalisé (tashkil complet)** :
   - **Durée cible** : **50 à 90 secondes** (~110 à 190 mots vocalisés).
   - **Fidélité absolue à la source** : 100 % fidèle aux faits et citations du texte source — n'inventer aucun dialogue ni événement.
   - **Éthique islamique stricte** : ne jamais prévoir de représentation visuelle du Prophète ﷺ.
   - **Balises audio Gemini TTS** : insérer les indications de ton/rythme uniquement en **anglais court entre crochets `[...]`** (ex. `[warm dramatic tone]`, `[gentle respectful voice]`, `[fierce angry voice]`) — **jamais d'arabe dans `[...]`** car `gemini-3.8-flash-tts` peut lire à haute voix des balises arabes.
   - **CTA VOX unique obligatoire (anti-répétition YPP)** : prévoir une phrase CTA courte (~4–6 s) au moment d'un cliffhanger avant la chute finale (affichée avec `<VoxCtaCard />` personnalisé au compagnon, en gardant la fin 100 % en boucle infinie).
   - **Boucle infinie fluide (Seamless Loop)** : la dernière phrase doit s'enchaîner grammaticalement et dramatiquement avec la toute première phrase du Short.
   - **Note de mise en scène VOX** : préciser pour chaque Short les 1 à 3 moments clés où utiliser le **Mode Cinéma × VOX**, le **Collage Transparent Explicatif** (`BezierTraveler` / `CauseRibbon` / `SplitMergeGroup`), ou une **Archive Manuscrite / Carte / Graphique** (avec flou doré en arrière-plan).

---

## 3. Grille de Notation Stricte (`/10`) & Filtre `>= 8/10`
Noter honnêtement chacun des 10 Shorts selon ces **5 critères (2 points chacun = 10 points)** :

| Critère | Points | Ce qui est évalué |
| :--- | :---: | :--- |
| **1. Hook 3 secondes** | `/2` | Première phrase irrésistible qui stoppe le scroll immédiatement |
| **2. Arc dramatique & émotion** | `/2` | Montée en tension claire + retournement / chute mémorable |
| **3. Potentiel visuel VOX & Collage** | `/2` | Scènes visuellement fortes (trajet carte, objets détourés animés, citation manuscrite, confrontation) |
| **4. Boucle infinie (Loop)** | `/2` | Transition finale → ouverture 100 % naturelle et sans rupture |
| **5. Fidélité source & clarté** | `/2` | 100 % fidèle au texte source, rythme parfait pour un Short |

**Règle de sélection automatique :**
- **`score >= 8.0`** → retenu en production (`status: TODO`).
- **`score < 8.0`** → archivé non produit (`status: SKIPPED`).

---

## 4. Format exact de `factory/stories/NN/scripts.json`

```json
{
  "story_id": "01",
  "story_title": "خالد بن الوليد",
  "manual": false,
  "shorts": [
    {
      "id": "01-short-01",
      "title": "Titre court arabe du Short",
      "score": 9.5,
      "score_breakdown": {
        "hook": 2.0,
        "drama": 2.0,
        "visual": 2.0,
        "loop": 1.5,
        "fidelity": 2.0
      },
      "reason": "Courte justification de la note",
      "visual_modes": ["cinema_vox", "manuscript_overlay", "bezier_map"],
      "dramatic_words": ["كلمة_الذروة!"],
      "script": "[بنبرة مشوّقة وهادئة] نص القصة الكامل بالتشكيل مع الجملة الأخيرة التي تعود بسلاسة إلى البداية...",
      "youtube_meta": {
        "title": "Titre YouTube Shorts accrocheur #Shorts",
        "description": "Description courte + hashtags",
        "tags": ["قصص_الصحابة", "رجال_حول_الرسول", "Shorts"]
      }
    }
  ]
}
```

Une fois le fichier écrit, enregistrer immédiatement et pusher :
```bash
python scripts/factory_cli.py register-scripts --story 01 --file factory/stories/01/scripts.json
python scripts/factory_cli.py push-checkpoint -m "scripts(01): generated 10 Shorts and filtered >= 8/10"
```
