# ADR 0023 — La cible de parité visuelle est le canevas de design, et ses écarts sont assumés

- **Date** : 2026-12-02
- **État** : Acceptée
- **Remplace** : [0004](0004-cible-de-parite.md) **sur le visuel seulement**. Le reste de 0004
  — la liste des features, le code de référence, le commit `e12a200` comme source des
  *valeurs* — reste en vigueur.

## Contexte

L'ADR 0004 fixait la cible visuelle au redesign v3 de V1 (commit `e12a200`), et l'index des
ADR portait depuis une décision ouverte : « nouvelle cible de parité après la passe davantage
de DM Sans que Thomas fait côté design », bloquant la phase 4.

Cette passe a eu lieu. Elle a produit un canevas de seize planches et un système de design,
tous deux relus par Thomas écran par écran, avec une revue de design le 30 novembre et
**vingt-quatre écarts assumés** consignés dans [`../ECARTS-ASSUMES.md`](../ECARTS-ASSUMES.md).

## Décision

**Le canevas est la cible visuelle.** Interrogé le 2026-12-02 avant l'intégration, Thomas a
tranché « le canevas tel quel » : les vingt-trois écarts décidés sont intégrés, et seul
l'écart 24 — la plaque bit-perfect qui lit l'état de l'égaliseur — attend encore, parce qu'il
demande du code dans la zone audio.

Trois conséquences, et la première est la seule qui touche le harnais.

**1. Les tokens peuvent grandir, mais seulement pour nommer ce que V1 écrivait en dur.**
`tools/gen/tokens.mjs` dit que les tokens de V2 ne peuvent pas diverger de la cible, donc les
changer demande cet ADR. Quinze variables s'ajoutent aux 64 de V1, et **aucune n'est inventée** :

| Ajout | Ce que c'était en V1 |
|---|---|
| `--font-mono` | appelée **huit fois** dans `styles.css`, définie nulle part |
| `--surface-sidebar/player/flottante/modale`, `--voile-modale` | l'échelle d'opacité des surfaces flottantes, relevée valeur par valeur |
| `--fond-plaque`, `--relief-audio` | le fond d'une plaque de mesure et le seul relief physique de l'interface |
| `--shadow-panel/menu/modale` | trois ombres que le système nomme et que les 64 ne portaient pas |
| `--metal-argent/bronze/platine/or` | l'échelle de métaux des badges de qualité |

Le critère est écrit pour la prochaine fois : **un token nouveau nomme une valeur existante,
ou il demande un autre ADR.** Sans lui, « on peut ajouter des tokens » devient « on peut
choisir des couleurs », ce que la première règle du système interdit.

**2. Les quatre métaux sont portés sans être tranchés.** L'échelle argent / bronze / platine /
or contredit la règle « aucune couleur d'accent statique hors erreur et statut ». Le système
de design pose trois sorties et n'arbitre pas ; « porter d'abord, améliorer ensuite » donne
donc V1. Les quatre valeurs sont des tokens **pour que trancher coûte quatre lignes** au lieu
de quatorze écrans. Le `hires-badge` violet des carrousels, lui, n'est pas porté : il dit la
même chose dans une autre couleur, sans trace de décision.

**3. L'interface est en anglais, les documents en français.** Au passage, le menu de tri des
Albums et des Artistes de V1 était en français au milieu d'une application anglaise : c'est
corrigé, et ce n'est pas un écart — c'est une incohérence de V1.

## Alternatives écartées

**Porter V1 à l'identique, écarts ensuite.** C'est la lecture littérale de « porter d'abord ».
Écartée pour une raison de fait : le canevas **est** le résultat de la passe de design que
l'ADR 0004 annonçait, et il a été revu planche par planche. Intégrer les défauts que cette
revue a mesurés — contrastes sous le seuil, états vides sans issue, contrôles muets — pour les
corriger ensuite aurait fait revoir à Thomas une interface qu'il a déjà jugée insuffisante.

**Trancher les métaux et les deux registres de titre ici.** Écartée : ce sont des décisions de
produit, et cet ADR n'en est pas le lieu. Elles restent ouvertes, dans l'index.

## Ce que cette décision ne couvre pas

- ~~**DM Sans n'est pas embarquée**~~ — **réglé le 2026-12-02**, quelques heures après cet ADR :
  Thomas a autorisé le téléchargement, les deux sous-ensembles `latin` et `latin-ext` sont dans
  `src/assets/fonts/` (93 Ko), et la fonte rend vraiment — mesuré à l'écran, pas seulement
  déclaré. La ligne est barrée et non supprimée : un ADR ne se réécrit pas.
- ~~**Geist Mono est redistribuée sans sa licence**~~ — **réglé le même jour**. Les deux `OFL.txt`
  sont à côté des fichiers.
- **L'écart 24** : la plaque qui lit l'égaliseur. Seule sa *condition d'affichage* est décidée.
