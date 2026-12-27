# CTA réutilisable pour les Shorts

Le [ZIP compact](cta-sources.zip) contient le plan brut à 432 × 768 et 24 i/s, la voix en AAC mono et le SRT d'origine. Le montage utilise les [repères mot à mot](../../src/cta/captions.json) avec `VoxCaptions`. Le présentateur tient un livre dans un intérieur éclairé par une lumière chaude. Les sous-titres arabes sont en Amiri sur papier déchiré, avec le mot prononcé en jaune.

| Variante | Ouverture | Durée à 30 i/s |
| --- | --- | --- |
| Pendant le récit | « قبل أن نكمل أصدقائي » | 10 s, 300 images |
| Après la conclusion | « أصدقائي، نبذل جهداً كبيراً » | 9,1 s, 273 images |

**Politique CTA (voir [`factory/CHARTER.md`](../CHARTER.md) §4)** : la combinaison préférée est la boucle narrative naturelle + `<ShortCta />` au milieu (mid-roll, 10 s). Rechercher une pause naturelle durant l'écriture, question et réponse ensemble, vers 43–53 s si adapté au récit. Si la pause au milieu nuit au récit, utiliser la version de fin (`ending`, 9,1 s) après la conclusion. Une fin sans boucle est autorisée si la boucle n'est pas naturelle ; ne jamais la forcer pour accompagner un CTA final. Un récit sans boucle peut néanmoins accueillir un CTA au milieu si cela fonctionne. N'omettre `<ShortCta />` que sur demande explicite de l'utilisateur.

## Montage dans Remotion

```bash
unzip -o factory/cta/cta-sources.zip -d public/generated/short-cta
```

Dans le `VoxProStage` de l'épisode, importer `ShortCta` et `shortCtaDurationInFrames` depuis `src/cta/ShortCta.tsx`. Placer la séquence au premier mot du CTA, après la dernière phrase du récit ou à la pause choisie. Par exemple, pour une conclusion à 30 i/s où la voix et les sous-titres précèdent l'image d'une demi-seconde :

```tsx
const ctaDuration = shortCtaDurationInFrames(true);

<Sequence from={ctaStart} durationInFrames={ctaDuration}>
  <ShortCta ending pictureDelayFrames={15} />
</Sequence>
```

Prolonger le plan du récit jusqu'au changement d'image. La voix et les sous-titres du CTA démarrent ensemble. L'image du présentateur apparaît à `pictureDelayFrames` au point correspondant de la vidéo source, en gardant la synchro labiale. Régler ce délai selon la coupe. Par défaut, la version complète montre le présentateur après les 27 premières images de voix, et la version de fin le montre dès son premier mot. La valeur `0` affiche l'image dès le début du CTA.

Réserver toute la fenêtre audio du CTA dans `VoxCaptions.hideRanges` pour masquer les sous-titres du récit. Mettre la narration en pause et baisser le fond sonore pendant cette fenêtre. Pour un nouveau style, adapter le cadrage et les sous-titres dans la composition, puis vérifier la jonction, la synchronisation et la lisibilité dans le rendu de l'épisode. Documenter le style réutilisable dans ce guide.
