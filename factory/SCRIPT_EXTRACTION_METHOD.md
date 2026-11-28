# Méthode d'Extraction et de Notation des Shorts (60 Histoires — رجال حول الرسول)

Chaque histoire dans `Rijel hawla al rassoul/NN - <Nom>.txt` suit exactement ce protocole avant toute production vidéo.

**L'écriture du récit est un travail littéraire.** Lis le passage comme un auteur, choisis ce qui mérite d'être raconté et écris un premier jet en arabe pour la voix humaine. Relis-le à voix haute et retravaille ses images, son rythme et ses silences. La notation, les balises de synthèse et la mise en scène interviennent après cette révision.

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
   - **Durée cible** : **50 à 90 secondes** à titre indicatif (~110 à 190 mots vocalisés). Accepter un récit complet plus court.
   - **Fidélité factuelle + Réécriture 100 % originale (YPP / Droit d'auteur)** : utiliser `Rijel hawla al rassoul/NN - <Nom>.txt` uniquement comme **fiche factuelle** (zéro fait, chiffre ou dialogue inventé). Le texte moderne de Khaled Mohammed Khaled (décédé en 1996) n'est **pas dans le domaine public** : ne copier **aucune tournure littéraire >= 8 mots** de sa prose moderne (seules les citations/hadiths classiques sont conservés fidèlement), et **ne jamais créditer** *« من كتاب رجال حول الرسول لخالد محمد خالد »* à l'écran ou en description (citer les sources historiques classiques : *ابن سعد، ابن هشام، أحمد، الذهبي*). Valider via `python scripts/ypp_audit.py --script ... --source ...` avant TTS.
   - **Charte Islamique & *Adab* obligatoires** :
     - Identifier clairement le héros comme **Sahabi (`الصَّحَابِيُّ ... رَضِيَ اللَّهُ عَنْهُ`)** dès l'ouverture (jamais tardivement).
     - Nommer **explicitement** le Prophète ﷺ (`رَسُولُ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ` / `النَّبِيُّ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ`) à chaque parole ou action qui lui est attribuée — **jamais** de pronom implicite ambigu sans le nommer.
     - Garder une **vision islamique authentique** (foi, *tawhid*, *sunna*, *'ibra* spirituelle — jamais un angle « self-help » séculier).
     - **Contrainte visuelle** : ne **jamais** représenter le Prophète ﷺ (ni visage, ni silhouette, ni geste ambigu de mains/corps lors de sa mention). Les visages des Sahaba en plans 35 mm sobres sont autorisés.
   - **Balises audio Gemini TTS** : une fois le récit relu et validé, ajouter les indications de ton ou de rythme aux endroits où elles aident l'interprétation. Utiliser des indications courtes en anglais entre crochets `[...]` (ex. `[warm dramatic tone]`). `gemini-3.8-flash-tts` peut lire à haute voix les balises en arabe.
   - **Boucle facultative** : si le récit boucle, lire la fin et le début à la suite pour vérifier l'enchaînement. Le CTA au milieu du récit s'insère uniquement à une pause naturelle. Un Short en boucle peut sortir sans CTA.
   - **CTA officiel `<ShortCta />` (jamais de CTA parlé bricolé dans la narration)** : ne pas écrire de phrase d'abonnement générique lue par le narrateur à l'intérieur du `.txt` de narration — prévoir à la place une pause dramatique naturelle (mid-roll) ou la fin du récit (sans boucle) pour insérer le composant officiel en couches [`<ShortCta />`](cta/README.md) (vidéo + voix + sous-titres synchronisés).
   - **Interdiction absolue du style « fiche Wikipédia / rapport académique »** : ne **JAMAIS** rédiger à distance avec des formules plates comme *« تَرْوِي السِّيرَةُ... »*, *« تَنْقُلُ كُتُبُ التَّرَاجِمِ... »*, *« ذَكَرَتِ الرِّوَايَةُ... »*, *« تَخْتَلِفُ الْأَخْبَارُ فِي... »*. Raconte une **scène vécue, cinématographique et incarnée** (gestes, tensions, dialogues authentiques vérifiés, bascule dramatique) qui donne de la vraie matière visuelle au moteur VOX PRO v2.
   - **Respect de `manual: true` vs révision des brouillons `AI_GENERATED`** : un script manuel (`manual: true`) ne doit jamais être réécrit. En revanche, un brouillon `AI_GENERATED` déjà en file qui sonne plat/scolaire ou contient un ancien CTA parlé inline DOIT être retravaillé au niveau des références ci-dessous avant Gemini TTS.
   - **Liberté artistique (zéro `visual_modes` imposé)** : ne pas figer de composants Remotion dans `scripts.json` — après verrouillage de la narration, l'agent choisit sa direction artistique librement à partir de l'histoire puis mobilise `src/engine/docs/ENGINE_CAPABILITIES.md`.

### 2B. Consigne du scripteur YouTube Shorts
Confier la rédaction à un **scripteur YouTube Shorts spécialisé dans le récit historique en arabe**. Si un agent dédié est disponible, lui transmettre le brief, le passage du chapitre et les références de style ci-dessous. Sinon, appliquer ce rôle dans le cycle de production. Le coordinateur contrôle le résultat phrase par phrase avant la synthèse.

> Choisis un seul événement du chapitre fourni de `Rijel hawla al rassoul/`. Repère le geste, la parole ou le détail qui en porte le sens et décide où placer l'auditeur dans le récit. Écris une ouverture qui donne envie d'écouter la suite. Un détail, un contraste ou une action en cours peut suffire. Pose une question à voix haute si elle vient naturellement. Nomme tôt le personnage. Varie la longueur des phrases et laisse respirer les moments qui le méritent. Termine sur un geste, une conséquence ou une parole qui donne à l'épisode sa portée. La boucle reste possible si elle vient naturellement à l'oreille.
>
> Reformule les faits du chapitre en préservant leur sens et leur chronologie. Si l'ouverture montre un moment ultérieur, rends le retour au début clair. Appuie l'émotion sur les détails que donne le texte. N'invente ni dialogue, ni motif, ni sentiment, ni lien de cause à effet. Réserve les guillemets aux citations dont le libellé a été vérifié. Lis le texte à voix haute et reprends les passages qui sonnent comme une fiche, une série de questions ou une morale plaquée.

**Références de style officielles (à lire obligatoirement avant d'écrire ou de valider un script)** pour l'accroche, la tension dramatique, le dialogue authentique et l'oralité :

Lis ces exemples pour calibrer le niveau d'exigence du studio — ils doivent inspirer l'intensité, la clarté visuelle et la cadence orale de tout nouveau Short (sans jamais recopier une structure mécanique).

- **[Khalid ibn al-Walid — La bannière de Mu'ta et l'Épée d'Allah](references/khalid-muta-banner.txt)** — **étalon narratif principal du studio** (accroche choc en 2 secondes, identification immédiate du Sahabi `رضي الله عنه`, dialogue noble vérifié, bascule tactique visuelle, climax prophétique `ﷺ` + boucle fluide ; en montage vidéo final, la pause mid-roll laisse place au composant officiel `<ShortCta />`).
- **[Hudhayfa ibn Mihsan devant Rostam — version finale](references/hudhayfa-ibn-mihsan-v2.txt)** — **co-étalon principal** (le Short correspondant a dépassé 300 000 vues sur la chaîne).
- [Hudhayfa ibn Mihsan devant Rostam — première version](references/hudhayfa-ibn-mihsan.txt).
- [Abu Talha et le jardin de Bayruha](references/abu-talha.txt).
- [Al-Qaʿqāʿ ibn ʿAmr à al-Qādisiyya](references/al-qaqaa.txt).
- [Ribʿī ibn ʿĀmir devant Rostam](references/ribi-ibn-amir.txt).

**Avant Gemini** : rattacher chaque phrase factuelle au passage précis du chapitre et identifier les transitions écrites pour le récit. Appliquer ce contrôle aux brouillons automatiques déjà en file avant leur première synthèse. Consigner les choix dans le rapport, puis vérifier l'oralité et l'audit YPP.

**Note de vérification des sources** : après rédaction, rechercher la même scène dans les ouvrages sunnites classiques sur [Al-Maktaba al-Shamela](https://shamela.ws/), à partir des noms, du lieu et d'expressions distinctives. Lire le passage et sa suite si nécessaire. Noter dans le rapport si l'événement a été retrouvé, avec le titre du livre, le numéro du hadith ou le tome et la page, et le lien exact. Indiquer quels détails sont corroborés et quels éléments n'ont pas été retrouvés ou divergent. Préciser le degré de fiabilité lorsqu'il est connu. Les résultats alimentent la note et la description. Le chapitre du projet reste la source des faits racontés dans le script.

**Sources de la description YouTube** : citer dans `youtube_meta.description` les passages de Shamela effectivement vérifiés et préciser ce que chacun rapporte. Privilégier les hadiths authentifiés lorsqu'ils portent sur l'événement.

---

## 3. Grille de Notation Stricte (`/10`) & Filtre `>= 8/10`
Noter honnêtement chacun des 10 Shorts selon ces **5 critères (2 points chacun = 10 points)** :

| Critère | Points | Ce qui est évalué |
| :--- | :---: | :--- |
| **1. Accroche** | `/2` | Dès les premières secondes, un détail, une tension ou une émotion ancrée dans le récit donne envie d'écouter la suite |
| **2. Arc dramatique & émotion** | `/2` | Montée en tension claire + retournement / chute mémorable |
| **3. Potentiel visuel VOX & Collage** | `/2` | Moments qui restent clairs à l’oral et offrent des images utiles au récit |
| **4. Conclusion et enchaînement** | `/2` | Réponse nette à la question initiale et enchaînement naturel si une boucle est prévue |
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
      "dramatic_words": ["كلمة_الذروة!"],
      "script_file": "factory/stories/01/01-short-01.txt",
      "youtube_meta": {
        "title": "Titre YouTube Shorts accrocheur #Shorts",
        "description": "Accroche, puis références classiques vérifiées pour cet événement, numéros ou pages et liens Shamela, puis hashtags",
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
