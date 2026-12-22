# Vérification en rendu de la vague 1 — 2026-12-05

> La recapture que le plan de correction prévoyait en fin de vague.
>
> La PR [#38](https://github.com/thomasdugue/heanV2/pull/38) note que le rendu n'a pas été
> recapturé, « la mesure de l'app demande le faux backend Tauri de la session de revue, qui ne
> vit pas dans le dépôt ». Elle l'a été depuis cette session-là, et voici les relevés.
>
> Ce document complète [`REVUE-CONFORMITE-CANEVAS-2026-12-05.md`](REVUE-CONFORMITE-CANEVAS-2026-12-05.md) :
> la revue dit ce qui divergeait, celui-ci dit ce que le rendu fait une fois corrigé.

**Méthode.** Serveur Vite sur la branche `claude/conformite-canevas-vague-1-681594` à
`ed19df5` — la tête de la PR 38, après la fusion du `main` local de Thomas (`7924e41`, le clic
droit des playlists) et le correctif de rayon `a63ca30`. Tout a été remesuré à cette tête :
les cinq panneaux, les plaques et les boutons mono sont **inchangés au pixel** par rapport aux
mesures prises à `e5899dc`. Fenêtre 1280 × 800, faux backend Tauri répondant aux 45 commandes IPC, animations
forcées à leur état final avant chaque mesure (`document.getAnimations().forEach(a =>
a.finish())` — sans quoi les panneaux se mesurent encore hors écran, à mi-glissement).

---

## Les cinq panneaux

| Panneau | Géométrie | Fond | En-tête | Titre |
|---|---|---|---|---|
| `file` | 320 × 708 @960,0 | `rgba(10,10,10,0.92)` | 60 px, gap 10 | « Queue » 14/400 |
| `egaliseur` | 320 × 708 @960,0 | `rgba(10,10,10,0.92)` | 60 px, gap 10 | « Equalizer » 14/400 |
| `infos` | 380 × 708 @900,0 | `rgba(10,10,10,0.92)` | 60 px, gap 10 | **« Info »** 14/400 |
| `paroles` | 380 × 708 @900,0 | `rgba(10,10,10,0.92)` | 60 px, gap 10 | « Lyrics » 12/**600** caps |
| `reglages` | 360 × 800 @920,0 | `rgba(10,10,10,0.92)` | **64 px**, gap 10 | « Settings » **15/600** ls −0,15 px |

Ombre relevée : `rgba(0,0,0,0.45) -8px 0 40px`. **La géométrie n'a pas bougé d'un pixel** — elle
était déjà exacte avant la vague 1, et elle l'est restée. Aucun panneau ne défile ni ne déborde.

## Le panneau Infos

Les neuf champs sont dans **un seul registre** : libellé Geist Mono 10 px capitales,
interlettrage 1,2 px, `#888` ; valeur Geist Mono 12 px blanche. Year / Track / Genre tombent
**sur une seule ligne**, aux abscisses 921 / 1035 / 1148.

## La plaque bit-perfect — le vrai risque de la vague

Passer l'interlettrage de 0,18 em à 0,33 em pouvait faire déborder le mot de sa plaque. Il ne
déborde pas :

| | Mot | Plaque | Marge |
|---|---|---|---|
| hero | 150 px | 182 px | 16 px |
| barre de lecture | 172 px | 190 px | 9 px |

Les deux plaques sont en `overflow: hidden`, rien n'est coupé. Casse `uppercase` et chaîne
unique confirmées aux deux emplacements.

## Les trois libellés mono

| | Mesure | Police | Rayon | Couleur |
|---|---|---|---|---|
| `Reset` | 53 × 23 | Geist Mono 10 px caps, ls 0,6 px | 4 px | `#888` |
| `Check` | 35 × 13 | Geist Mono 10 px caps, ls 0,6 px | — (sans cadre) | `#888` |
| `Quit Hean` | 79 × 23 | Geist Mono 10 px caps, ls 0,6 px | 4 px | **`#ff6b6b`** |

## Le reste

Titres de section des réglages 10 px / **400** / ls 1,6 px · libellés de réglage 12 px `#ccc` ·
barre latérale 12 px DM Sans · lignes de piste **`border-radius: 4px`** et numéro **13 px**
Geist Mono.

La ligne de piste a bougé depuis : `a63ca30` a remplacé la bordure gauche de 3 px du titre en
lecture par une ombre peinte (`box-shadow: inset 3px 0 0 #fff`). Mesuré sur les 52 lignes :
les 51 ordinaires n'ont **ni bordure ni ombre**, la seule `enLecture` porte l'ombre interne et
le fond `rgba(255,255,255,0.1)`. Les quatre coins font 4 px dans les deux cas — une ombre
interne est découpée par le rayon, là où une bordure le rabotait. Le défaut est corrigé.

Mais le remplacement a déplacé une valeur : le padding gauche est passé à **19 px**
(`0 16px 0 19px`), pour que le texte reste là où la bordure de 3 px le posait. Le rendu est
identique, la valeur déclarée ne l'est plus.

Vérifié aussi qu'**aucune valeur littérale** de taille de police ou de rayon n'entre dans le
diff : tout passe par les tokens, et le groupe B n'est pas entamé.

---

## Quatre choses que seul le rendu montre, pour le groupe B

1. **Le pas des trois colonnes d'Infos est de 114 px**, contre 116 au canevas. C'est le gap à
   12 px (`--sp-md`) là où la planche en pose 14, hors échelle. Conséquence directe de B1.
2. **L'interlettrage de la plaque fait 3,3 px**, pas 3 : 0,33 em appliqué à 10 px au lieu des
   9 px du canevas. Même cause, et c'est cohérent — mais c'est B1 qui décide.
3. **Le padding gauche des lignes de piste fait 19 px**, soit 16 + les 3 px de l'ancienne
   bordure. Le rendu est juste, mais 19 n'est sur aucune échelle : ni les 4 px de l'app, ni
   une valeur du canevas. C'est le même arbitrage que B1, sur un quatrième cas.
4. **`Check` mesure 35 × 13 px.** C'est ce que dessine la planche et l'ADR 0023 dit de la
   suivre, mais 13 px de haut est sous le minimum de 24 px de la WCAG 2.5.8 pour une cible de
   pointage. Ça mérite d'entrer dans le groupe B plutôt que de passer en silence.

## Une note sur le harnais, sans rapport avec la vague 1

La zone principale rendait **vide** dans le worktree de la branche, aux premières mesures. Ce
n'était pas une régression : un worktree servi depuis `.claude/worktrees/` déclenche une
rafale de rechargements qui emporte le serveur de dev. Le correctif était déjà écrit sur le
`main` de Thomas — `watch: { ignored: [..., '**/.claude/**'] }` — et la fusion l'a apporté sur
la branche. Les mesures de ce document ont été reprises avec, sans rien contourner.

Une seule chose a changé dans la manière de mesurer : la vague 1 a introduit une animation
infinie sur la plaque (`cycle-mot`), et `Animation.finish()` lève sur une animation sans fin.
Il faut l'envelopper dans un `try`. Noté ici pour la prochaine capture.

## Ce qui n'est pas vérifié

Le premier lancement (`Onboard`), « Recently Played », et les états au survol et au focus —
inchangés par cette vague, et hors de portée du harnais actuel pour les deux premiers.
