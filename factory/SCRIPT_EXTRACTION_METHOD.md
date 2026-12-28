# Méthode d'Extraction et de Notation des Shorts (60 Histoires — رجال حول الرسول)

Pour choisir un angle, écrire ou relire un Short historique, applique la [skill goal-driven-historical-shorts](../.agents/skills/goal-driven-historical-shorts/SKILL.md). Lis toutes les références qu’elle indique, surtout [l’analyse narrative détaillée de Hudhayfa](../.agents/skills/goal-driven-historical-shorts/references/hudhayfa-narrative-analysis.md) et le chapitre complet dans `Rijel hawla al rassoul/`. Compare l’effet recherché sur le spectateur au cas de Hudhayfa. Le choix de l’accroche, du moment où apparaît le nom et de la chute dépend du récit et des faits attestés.

Si la demande porte sur des idées, présente les angles vérifiés, en attente et écartés, avec les sources et la raison du choix. Pour un script complet, livre un titre, un texte de miniature, la narration en arabe vocalisé et les références précises. Le fichier `script_file` contient le texte à dire et ses indications de jeu. Conserve le texte de miniature dans le manifeste et les références des livres (numéro de hadith, volume/page ou chapitre) dans la description. Les URLs de recherche restent dans les notes internes; ne pas mentionner le titre du livre moderne en narration ou description. Applique la grille du studio après vérification pour décider quels scripts entrent en production.

**Les Compagnons comme exemples pour le public musulman.** Appliquer la mission de la [charte §0](CHARTER.md) et [les pratiques YouTube communes](YOUTUBE_PRACTICES.md). Suivre les scènes et le parcours du chapitre, sans imposer une qualité centrale ni écarter un épisode pour ne pas servir une thèse inventée. Pour un Short, adapter une séquence autonome du récit à partir des faits établis, conserver le sens et l'ordre utiles à la compréhension. Choisis dans le chapitre une situation où l'auditeur peut reconnaître une qualité du Compagnon dans ce qu'il dit, dans le choix qu'il fait et dans la suite des événements. Laisse les paroles attestées et les actes porter ce sens. Dans le récit approuvé d'Abu Dharr, son retour à Ghifar et la transmission de ce qu'il a entendu rendent visible sa fidélité à la mission confiée. Le récit s'achève sur cette conséquence. La qualité guide le choix et la révision du récit et reste implicite dans la narration.

**L'écriture du récit est un travail littéraire.** Lis le passage comme un auteur, choisis ce qui mérite d'être raconté et écris un premier jet en arabe pour la voix humaine. Relis-le à voix haute et retravaille ses images, son rythme et ses silences. La notation, les balises de synthèse et la mise en scène interviennent après cette révision.

---

## 1. Vérifier d'abord les scripts manuels
Avant de générer quoi que ce soit pour une histoire `NN` :
- Vérifier si `factory/stories/NN/scripts.json` ou `factory/stories/NN/scripts.md` existe déjà.
- Si l'utilisateur a déjà pushé des scripts manuels, **NE PAS les écraser** : les enregistrer tels quels (`"manual": true`) et passer directement à la production.

---

## 2. Choix des récits dans le chapitre
Si aucun script n'existe encore pour l'histoire `NN` :
1. Lire **l'intégralité** du fichier `Rijel hawla al rassoul/NN - <Nom>.txt`. Ce chapitre détermine le choix de l'épisode, son contexte et la matière du récit. Réécrire cette matière dans une prose originale.
2. **Explorer tout le potentiel du chapitre (sans quota artificiel)** : sélectionner autant de récits autonomes vérifiés que le chapitre le justifie (jusqu'à 10 par manifeste). Le chevauchement entre plusieurs Shorts issus du même chapitre n'est **pas** un défaut : chaque Short doit être évalué indépendamment sur sa valeur narrative complète et autonome. Ne jamais sacrifier un bon récit pour créer une différence artificielle. Pour chaque sujet, remonter de l'événement marquant jusqu'au contexte qui lui donne son poids, puis suivre les faits jusqu'à leur conséquence. Consigner brièvement les angles vérifiés, en attente et écartés dans `chapter_exploration`.
3. Rédiger chaque Short en **arabe classique fluide, vocalisé (tashkil complet)** :
   - **Durée cible** : **50 à 90 secondes** à titre indicatif (~110 à 190 mots vocalisés ; estimable avant TTS via `python scripts/ypp_audit.py --script ... --source ...` à ~1,9 mot/s). Accepter un récit complet plus court ou légèrement plus long si le rythme reste sans temps mort.
   - **Charte Islamique, *Adab*, Fidélité & Hygiène YPP** : appliquer intégralement **[`factory/CHARTER.md`](CHARTER.md)** (réécriture 100 % originale de la prose moderne `< 8` mots consécutifs, sources de preuve coraniques et classiques effectivement vérifiées, identité du Sahabi `رَضِيَ اللَّهُ عَنْهُ`, mention explicite du Prophète `صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ`, zéro représentation visuelle du Prophète ﷺ, vision islamique authentique).
   - **Règle stricte pour les versets coraniques (zéro texte ni audio généré par l'IA)** : ne **JAMAIS** écrire ou recopier un verset coranique (`﴿...﴾`) dans le script `.txt` ni dans la composition `.tsx`. Insérer **uniquement** la formule d'introduction respectueuse suivie de la balise de référence API `[QURAN:sourate:verset]` (ex. `قَالَ اللَّهُ تَعَالَى: [QURAN:31:15]`). L'audio du Qari et le texte Uthmani exact proviennent exclusivement de l'API Coran vérifiée (`scripts/quran_api.py`).
   - **Balises audio Gemini TTS** : une fois le récit relu et validé, ajouter les indications de ton ou de rythme aux endroits où elles aident l'interprétation. Utiliser des indications courtes en anglais entre crochets `[...]` (ex. `[warm dramatic tone]`). `gemini-3.8-flash-tts` peut lire à haute voix les balises en arabe.
   - **Boucle & CTA officiel `<ShortCta />`** : appliquer la règle unifiée de [`factory/CHARTER.md`](CHARTER.md) §4 et [`factory/cta/README.md`](cta/README.md) (choix préféré : une boucle naturelle et une pause pour `<ShortCta />` au milieu ; si la boucle ne fonctionne pas, conclure naturellement ; si aucune pause ne convient, placer `<ShortCta ending />` après le dénouement. Jamais de phrase d'abonnement bricolée dans le `.txt`).
   - **Interdiction absolue du style « fiche Wikipédia / rapport académique »** : ne **JAMAIS** rédiger à distance avec des formules plates comme *« تَرْوِي السِّيرَةُ... »*, *« تَنْقُلُ كُتُبُ التَّرَاجِمِ... »*, *« ذَكَرَتِ الرِّوَايَةُ... »*, *« تَخْتَلِفُ الْأَخْبَارُ فِي... »*. Raconte une **scène vécue, cinématographique et incarnée** (gestes, tensions, dialogues authentiques vérifiés, bascule dramatique) qui donne de la vraie matière visuelle au moteur VOX PRO v2.
   - **Respect de `manual: true` vs révision des brouillons `AI_GENERATED`** : un script manuel (`manual: true`) ne doit jamais être réécrit. En revanche, un brouillon `AI_GENERATED` déjà en file qui sonne plat/scolaire ou contient un ancien CTA parlé inline DOIT être retravaillé au niveau des références ci-dessous avant Gemini TTS (et les étapes dépendantes invalidées via `factory_cli.py invalidate`).
   - **Liberté artistique (zéro `visual_modes` imposé)** : ne pas figer de composants Remotion dans `scripts.json` — après verrouillage de la narration, la direction artistique est choisie librement à partir de l'histoire puis mobilise `src/engine/docs/ENGINE_CAPABILITIES.md`.

### 2B. Consigne du scripteur YouTube Shorts
Confier la rédaction à un **scripteur YouTube Shorts spécialisé dans le récit historique en arabe**. Si un agent dédié est disponible, lui transmettre le brief, le passage du chapitre et les références de style ci-dessous. Sinon, appliquer ce rôle dans le cycle de production. Le coordinateur contrôle le résultat phrase par phrase avant la synthèse.

> Raconte une histoire entière à quelqu'un qui la découvre dans le fil des Shorts. Donne-lui dès l'ouverture une raison concrète de rester. Situe rapidement le personnage, le lieu et ce qu'il cherche ou risque. Choisis les détails qui changent la compréhension de ses actes et répartis-les là où ils deviennent nécessaires. Fais avancer le récit par des gestes, des paroles et des conséquences. Donne sa place à la décision ou à la bascule, puis montre ce qui a changé. Fais sentir ce que l'auditeur peut retenir de l'histoire dans le dénouement, par un fait, un geste ou une parole.
>
> Reformule les faits du chapitre en préservant leur sens et leur chronologie. Si l'ouverture montre un moment ultérieur, rends le retour au début clair. Appuie l'émotion sur les détails que donne le texte. N'invente ni dialogue, ni motif, ni sentiment, ni lien de cause à effet. Réserve les guillemets aux citations dont le libellé a été vérifié. Lis le texte à voix haute et reprends les passages qui sonnent comme une fiche, une série de questions ou une morale plaquée.

**Public musulman non spécialiste.** Écris pour une personne qui découvre cette histoire à la première écoute, avec un arabe classique accessible. Dès le premier mouvement, donne les repères de temps, de lieu et de situation nécessaires pour comprendre l'action en cours. Introduis ensuite chaque nom, terme historique ou détail de contexte au moment où il éclaire un geste, une décision ou sa conséquence. Une courte précision intégrée à la phrase suffit souvent. Choisis des mots qui évoquent le bon cadre historique, comme « مَكَّةُ قَبْلَ الْهِجْرَةِ » à l'ouverture et « الْكَعْبَةُ » au moment de la proclamation. Laisse les conséquences et les révélations arriver au moment où elles répondent à la tension du récit.

À la relecture orale, vérifie qu'un auditeur peut dire où et quand il se trouve, qui agit et pourquoi l'action compte, au moment où il en a besoin. Si un passage l'oblige à deviner un repère essentiel, introduis ce repère plus tôt. Si une explication suspend l'action ou livre déjà le dénouement, raccourcis-la ou replace-la dans la scène où elle devient utile.

**Chaque Short se regarde seul.** Écris pour un spectateur qui arrive directement sur cette vidéo depuis son fil. Tu peux reprendre un événement, une réplique ou un repère déjà raconté dans un autre Short dès qu'il aide à comprendre celui-ci. Rappelle, par exemple, la rencontre à La Mecque et la mission confiée à Abu Dharr en une phrase dans le Short sur la conversion de Ghifar. À la relecture, vérifie que le contexte, les décisions et le dénouement se comprennent à partir de cette seule vidéo.

**Contexte qui sert l'action.** Chez Rostam, l'apparat de la cour et le protocole qu'elle impose donnent son poids au refus du cavalier de descendre. Dans le récit approuvé d'Abu Dharr, sa situation d'étranger au début de la prédication explique le poids de sa proclamation à La Mecque. Le trajet des caravanes par Ghifar apparaît au moment où il explique l'intervention d'Al-ʿAbbās.

**Objectif de diffusion sur YouTube.** Choisir le sujet et écrire le titre, le premier plan et la première phrase autour de la même promesse, fidèle aux faits. Viser l'arrêt du défilement avec une situation immédiatement lisible, puis le maintien de l'attention par des avancées concrètes, une réponse au moment attendu et une fin qui donne envie de raconter ou de partager l'histoire. Vérifier que chaque détail de contexte éclaire un enjeu, une décision ou une conséquence. Proscrire les titres trompeurs, les enjeux grossis, le choc gratuit et les ajouts invérifiables. Les principes d'adab, de fidélité et de représentation s'appliquent aussi au titre et aux images.

**Références complémentaires du studio** pour l'accroche, la tension dramatique, le dialogue authentique et l'oralité :

Lis ces exemples pour calibrer le niveau d'exigence du studio — ils doivent inspirer l'intensité, la clarté visuelle et la cadence orale de tout nouveau Short (sans jamais recopier une structure mécanique).

- **[Khalid ibn al-Walid — La bannière de Mu'ta et l'Épée d'Allah](references/khalid-muta-banner.txt)** — **étalon narratif principal du studio** (accroche choc en 2 secondes, identification immédiate du Sahabi `رضي الله عنه`, dialogue noble vérifié, bascule tactique visuelle, climax prophétique `ﷺ` + boucle fluide ; en montage vidéo final, la pause mid-roll laisse place au composant officiel `<ShortCta />`).
- **[Hudhayfa ibn Mihsan devant Rostam — version finale](references/hudhayfa-ibn-mihsan-v2.txt)** — **co-étalon principal** (le Short correspondant a dépassé 300 000 vues sur la chaîne).
- **[Abu Dharr — ماذا حمل أبو ذر من مكة إلى غفار؟](references/abu-dharr-approved-bf8e21b.txt)** — version approuvée par l'utilisateur (restaurée de la révision Git `bf8e21b`). L'ouverture donne à voir la proclamation. Le retour au début de la prédication éclaire ce que risque Abu Dharr. Une pause donne du poids à la parole qui l'envoie vers les siens. La rencontre à La Mecque prend tout son sens dans la dernière scène, quand des gens de Ghifar accueillent à leur tour la prédication.
- [Hudhayfa ibn Mihsan devant Rostam — première version](references/hudhayfa-ibn-mihsan.txt).
- [Abu Talha et le jardin de Bayruha](references/abu-talha.txt).
- [Al-Qaʿqāʿ ibn ʿAmr à al-Qādisiyya](references/al-qaqaa.txt).
- [Ribʿī ibn ʿĀmir devant Rostam](references/ribi-ibn-amir.txt).

**Relecture au niveau des références.** Choisir l'ouverture et le rythme en fonction de chaque histoire. Quand plusieurs Shorts sont demandés, donner à chacun son propre brief de rédaction à partir de son passage du chapitre. Avant de noter le texte, le lire à voix haute d'un trait et vérifier quatre points.

1. La première image et les premiers mots donnent une raison de rester. Le premier mouvement situe le personnage, le lieu et l'enjeu à l'oreille.
2. Les repères arrivent quand ils éclairent l'action. Chaque passage fait avancer la situation ou modifie ce que l'auditeur comprend.
3. La parole ou la décision qui fait basculer le récit se repère à l'écoute. Les silences et la longueur des phrases lui donnent le temps de porter.
4. Le dernier geste ou la dernière conséquence tient la promesse du titre. Après l'écoute, on peut nommer la qualité du Compagnon qui ressort du récit et citer l'acte qui la montre. Si seule une morale ajoutée la rend perceptible, revoir les scènes. Si l'arc dépend d'un fait écarté à la vérification, retourner au chapitre pour choisir un épisode qui se tient.

Comparer le résultat aux références et reprendre les passages qui échouent à cette écoute avant d'appliquer la grille de notation.

### 2C. Cycle de rédaction et preuve éditoriale (AI_GENERATED uniquement)

1. **Choisir le récit avant de rédiger** : chapitre complet, angles vérifiés/en attente/écartés, promesse concrète et dénouement réellement attesté. Comparer l'expérience attendue au benchmark (notamment les découvertes successives), pas imposer ses étapes.
2. **Écrire librement en arabe** : un premier jet continu; pas de score ni de JSON pendant l'écriture. Vérifier ce que chaque passage change dans la compréhension/attente. Les transitions et silences utiles sont légitimes; les répétitions qui n'ajoutent rien et les questions creuses sont à reprendre.
3. **Relire à froid puis réécrire** : ne pas donner au relecteur la note ni la justification de l'auteur. Faire une passe distincte explicitement déclarée si aucun autre relecteur n'est disponible, sans prétendre à une indépendance. Identifier le passage le plus faible en le citant; le réviser, puis relire l'ensemble. Si la résolution manque, garder le brouillon hors production; réexaminer l'angle si nécessaire.
4. **Verrouiller la version** : remplir les preuves ci-dessous avec des extraits exacts du script final (hors balises TTS); noter seulement ensuite. Pour chaque fait déterminant et citation, vérifier les sources, distinguer les paroles du personnage des commentaires du transmetteur. Un score élevé ne compense jamais un fait non attesté ou une fin qui ne tient pas la promesse.

La preuve est attachée au texte et au titre final, pas à un simple booléen. Calculer le SHA-256 des octets du fichier définitif (Python: `python -c "import hashlib,sys; print(hashlib.sha256(open(sys.argv[1],'rb').read()).hexdigest())" <script.txt>`). Utiliser `review_mode: independent` uniquement si un autre relecteur a examiné le texte sans note de l'auteur, sinon `separate_self_review`. Les preuves ne sont pas une grille de phrases obligatoires : l'arc peut être calme ou bref. Essayer d'abord une boucle naturelle et un CTA mid-roll; lorsqu'une approche nuit au récit, justifier brièvement dans la relecture la fin sans boucle et/ou le CTA final. Ne pas sacrifier la progression, la conséquence ou la vérité historique. Le CLI vérifie la cohérence des preuves avec le fichier, non la vérité historique ni la qualité artistique.

Pour un Short AI déjà enregistré, compléter ou mettre à jour son entrée dans le manifeste et exécuter `python scripts/factory_cli.py review-short <id>` **avant** toute nouvelle TTS. Un texte modifié exige une nouvelle relecture et une invalidation des étapes dépendantes; ne jamais modifier les MANUAL. Le checkpoint TTS_DONE contrôle également la preuve. Ne pas contourner avec --allow-legacy (import historique uniquement).


**Avant Gemini et à la reprise d'un Short non livré** : rattacher chaque phrase factuelle au passage précis du chapitre et identifier les transitions écrites pour le récit. Appliquer la grille ci-dessous aux brouillons automatiques déjà en file et consigner dans le rapport la promesse du titre, le contexte utile, la bascule, le dénouement et la note. Relire à voix haute et vérifier l'audit YPP. Si la relecture d'une production en cours exige une modification de la narration, refaire la synthèse et les étapes qui dépendent de l'ancien texte. Préserver le texte des scripts manuels et consigner les points à signaler à l'auteur.

**Vérification des sources classiques.** Rechercher les scènes et les paroles retenues dans le chapitre sur Al-Maktaba al-Shamela ou, si la bibliothèque est indisponible, dans une édition fiable de la source primaire. Utiliser les passages retrouvés pour corroborer le récit et fournir les références de la description. En cas de divergence, garder les éléments du chapitre que la vérification permet de soutenir. Écarter du script les faits contredits ou restés sans appui, ainsi que les paroles attribuées au Prophète ou aux Compagnons dont l'attribution ou le libellé ne sont pas établis. Si le sens d'une parole est attesté, on peut le rapporter au discours indirect. Si l'élément écarté portait l'histoire, reprendre le choix d'un épisode dans le chapitre.

**Rapport et description YouTube.** Consigner les éléments corroborés, ceux qui ont été écartés et le degré de fiabilité lorsqu'il est connu. Dans `youtube_meta.description`, citer les passages classiques effectivement vérifiés, avec le titre de l'ouvrage, le numéro du hadith ou le tome et la page, et le lien du passage si l'édition consultée est en ligne. Préciser ce que chaque passage corrobore. Privilégier les hadiths authentifiés lorsqu'ils portent sur l'événement. [Al-Maktaba al-Shamela](https://shamela.ws/)

---

## 3. Grille de notation sur 10 et seuil de production

Évaluer le potentiel de diffusion avant production. Pour chaque critère, **0** signifie absent ou défaillant, **1** présent mais partiel, et **2** convaincant. Justifier la note à partir de passages précis du script.

| Clé JSON | Points | Ce qui est évalué |
| :--- | :---: | :--- |
| `hook` | /2 | Le titre, le premier plan envisagé et les premiers mots font la même promesse. En quelques secondes, quelqu'un qui découvre l'histoire comprend ce qui mérite son attention. |
| `drama` | /2 | Un auditeur musulman non spécialiste comprend le cadre, le personnage et l'enjeu à la première écoute. Les repères arrivent au fil de l'action et chaque étape nourrit l'attente jusqu'à une décision ou une bascule dont l'auditeur comprend le poids. |
| `visual` | /2 | Les gestes et les lieux facilitent la compréhension sur mobile. Le rythme de la narration et la succession d'images entretiennent l'attention. |
| `loop` | /2 | Le dénouement répond à la promesse d'ouverture et montre une conséquence. L'auditeur retient quelque chose qui mérite d'être transmis. La boucle naturelle est préférée, mais la clé historique `loop` mesure la qualité de la fin; une conclusion sans boucle peut obtenir 2/2 si elle est la fin la plus juste et tient la promesse. |
| `fidelity` | /2 | Les faits, les citations et les enchaînements sont vérifiés. La portée islamique de l'histoire ressort des actes racontés. La narration, le titre et la mise en scène prévue respectent la charte du projet. |

**Conditions de production & fiabilité du jugement.** Une auto-évaluation chiffrée (`9.5/10`) ne constitue **jamais** à elle seule une preuve de qualité. Pour tout nouveau script généré, `editorial_pass` est **obligatoire** (boolean explicite validé par `factory_cli.py register-scripts`) et s'appuie sur une **relecture à froid** (`editorial_review` : résumé spontané d'un auditeur non spécialiste, objection principale identifiée, résolution, idéalement par un relecteur indépendant sans lui transmettre la note de l'auteur — voir [`factory/QUALITY_FRAMEWORK.md`](QUALITY_FRAMEWORK.md)) :

1. Un auditeur musulman non spécialiste suit seul le récit dès la première écoute, du contexte au dénouement.
2. Le titre et l'ouverture promettent ce que le récit tient.
3. Les faits et citations essentiels sont vérifiés sur sources primaires et respectent [`factory/CHARTER.md`](CHARTER.md).

Un seul échec donne `editorial_pass: false`, quel que soit le total. Pour un PASS AI, la preuve versionnée et les citations exactes ci-dessous sont obligatoires en plus de ces conditions.

- **`score >= 8.0` et `editorial_pass: true`** → retenu en production (`TODO`).
- **`score < 8.0` ou `editorial_pass: false`** → archivé (`SKIPPED`).

Les anciens manifestes antérieurs à cette règle restent importables uniquement via `--allow-legacy` (ne dispense pas d’une revue avant une nouvelle TTS). Les scripts manuels (`manual: true`) gardent leur procédure d'enregistrement intacte.

Le score est une estimation éditoriale. Si les données YouTube sont disponibles après publication publique, comparer les hypothèses au taux de spectateurs qui ont choisi de regarder plutôt que de passer, à la rétention aux étapes du récit et aux partages. Utiliser les résultats pour calibrer les scripts suivants.

---

## 4. Format exact de `factory/stories/NN/scripts.json`

```json
{
  "story_id": "01",
  "story_title": "خالد بن الوليد",
  "manual": false,
  "chapter_exploration": {
    "verified_angles": ["Bannière de Mu'ta — récit principal"],
    "pending_angles": ["Angle nécessitant vérification de chaîne supplémentaire"],
    "excluded_angles": ["Micro-anecdote sans tension dramatique autonome ou non établie"]
  },
  "shorts": [
    {
      "id": "01-short-01",
      "title": "Titre court arabe du Short",
      "thumbnail_text": "Texte court en arabe pour la miniature",
      "score": 9.5,
      "editorial_pass": true,
      "score_breakdown": {
        "hook": 2.0,
        "drama": 2.0,
        "visual": 2.0,
        "loop": 1.5,
        "fidelity": 2.0
      },
      "reason": "Promesse tenue, contexte utile, décision, conséquence et portée vérifiées",
      "editorial_review": {
        "review_mode": "separate_self_review",
        "script_sha256": "<SHA-256 du fichier final>",
        "reviewed_title": "Titre court arabe du Short",
        "cold_read_summary": "Ce qu'un lecteur à froid comprend et retient en une phrase",
        "promise": "Question concrète que le début donne envie de résoudre",
        "opening_excerpt": "Extrait exact du début de la narration",
        "progression": [
          {"excerpt": "Extrait exact d'un passage intermédiaire", "audience_effect": "Ce qui est découvert ou change dans l'attente"}
        ],
        "closing_excerpt": "Extrait exact de la fin de la narration",
        "payoff": "Ce que la fin résout et montre concrètement",
        "source_checks": [
          {"excerpt": "Extrait exact du script", "reference": "رقم ...", "finding": "Ce que la source attestée confirme exactement"}
        ],
        "main_objection": "Faiblesse ou risque d'incompréhension principal identifié",
        "objection_resolution": "Comment le texte y répond (ou pourquoi c'est assumé)"
      },
      "sources": [
        {
          "book": "صحيح البخاري",
          "reference": "رقم ...",
          "grading": "صحيح",
          "corroborates": "Fait ou citation exacte"
        }
      ],
      "dramatic_words": ["كلمة_الذروة!"],
      "script_file": "factory/stories/01/01-short-01.txt",
      "youtube_meta": {
        "title": "Titre YouTube Shorts accrocheur #Shorts",
        "description": "Accroche, références classiques vérifiées pour cet événement avec numéros ou pages et liens consultés, puis hashtags",
        "tags": ["قصص_الصحابة", "رجال_حول_الرسول", "Shorts"]
      }
    }
  ]
}
```

Une fois le fichier écrit, enregistrer (et ne pousser qu'en mode `shared-git` autorisé) :
```bash
python scripts/factory_cli.py register-scripts --story 01 --file factory/stories/01/scripts.json
# Optionnel en mode shared-git autorisé :
python scripts/factory_cli.py push-checkpoint --paths factory/state.json factory/stories/01 -m "scripts(01): register reviewed Shorts" --push
```
