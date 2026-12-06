# Revue de conformité au canevas — 2026-12-05

> Ce que le code fait **encore autrement** que les dix-huit planches, mesuré et non estimé.
>
> Cadre : [ADR 0023](adr/0023-la-cible-de-parite-visuelle-est-le-canevas.md) — « le canevas
> est la cible visuelle ». Les 26 [écarts assumés](ECARTS-ASSUMES.md) sont la seule divergence
> légitime ; tout le reste est soit un oubli, soit une décision prise en chemin et jamais consignée.
>
> **Méthode.** Les dix-huit planches ont été rendues dans un navigateur à 1280 × 800 et leur
> géométrie calculée relevée nœud par nœud (position, taille, police, interlettrage, couleur,
> rayon, ombre, flou, grille). L'app a été rendue dans le même navigateur avec un faux backend
> Tauri qui répond aux 45 commandes IPC, ce qui permet de mesurer **les vraies vues** — barre de
> lecture, cinq panneaux, modale réseau, plein écran — et pas seulement la coquille vide. Les deux
> relevés sont comparés par ancrage sur les libellés statiques communs, puis chaque écart est
> vérifié sur le relevé brut et, quand il porte à conséquence, dans le source.
>
> Rien ici ne vient d'une lecture de maquette à l'œil : chaque ligne est un nombre contre un nombre.

---

## Ce qui est conforme, et qu'il n'est pas utile de rouvrir

Vérifié, pas supposé :

- **Les tokens.** Les 29 tokens de couleur, les 8 d'espacement, les 3 de rayon, les 5 d'ombre, les
  10 tailles de police et les 3 familles de `tokens.css` correspondent exactement à
  `ds/hean/tokens.json` du canevas. Le fichier généré n'a pas dérivé.
- **La géométrie des cinq panneaux.** `file` et `egaliseur` à 320 px (abscisse 960), `infos` et
  `paroles` à 380 px (abscisse 900), `reglages` à 360 px (abscisse 920), hauteur 708 px — 800 px
  pour `reglages`, qui recouvre la barre. Identique à la planche, au pixel.
- **La largeur de la sidebar** (280 px) et **celle de la barre de lecture** (92 px), avec sa grille
  `60px 220px 1fr 190px`.
- **La réserve de 38 px en haut** (`--l-titre`). Les planches ne dessinent pas les boutons de
  fenêtre macOS ; `titleBarStyle: Overlay` les fait flotter au-dessus du contenu. Le décalage est
  voulu et documenté dans `base.css`. **Ce n'est pas un écart.**
- **Le bandeau « duplicates found in library »** du panneau Infos : implémenté
  (`PanneauInfos.svelte`), invisible seulement parce que le jeu de test n'a pas de doublon.
- **La bordure du bouton « Add content »** : présente (`ResumeBibliotheque.svelte` l. 132).
- **L'absence de raccourci pour l'égaliseur** : portage fidèle de V1, conforme à ce que la revue
  des panneaux avait déjà relevé.
- **Les cellules de mesure de l'indexation** : valeur en 14 px poids 600 Geist Mono blanche,
  conforme.
- **La modale réseau** : 520 px de large, fond `--surface-modale`, bordure `--glass-border`,
  ombre `--shadow-modale`, voile `--voile-modale`. Seul le rayon diffère (voir plus bas).

---

## A. Les oublis — à corriger, aucune décision requise

Ici le canevas et le système de tokens disent la même chose, et c'est le code qui s'en écarte.

### A1. La plaque bit-perfect ne crie plus (6 écrans)

| | Canevas | App |
|---|---|---|
| casse | `text-transform: uppercase` | **absente** |
| interlettrage | 3 px sur 9 px = **0,33 em** | 0,18 em |
| chaîne affichée | « BIT PERFECT » partout | `'BIT PERFECT'` en hero, **`'Bit perfect'`** dans la barre |

`PlaqueMetal.svelte` l. 202 et `PlaqueBitPerfect.svelte` l. 98. Conséquence visible : dans la barre
de lecture, la plaque affiche « Bit perfect » en casse mixte, très resserrée, là où la planche
affiche « BIT PERFECT » largement espacé. C'est l'élément de marque de l'application.

L'app porte en plus **deux chaînes différentes pour le même mot**, ce qui est la cause racine : le
`text-transform` manquant rend la différence visible au lieu de l'absorber.

### A2. Le panneau Infos a changé de registre et de mise en page

La planche pose **tous** les champs dans le même registre : libellé en Geist Mono 9 px capitales,
interlettrage 1,26 px, `#888` ; valeur en Geist Mono 12 px blanche ; **libellé au-dessus de la
valeur**, et Year / Track / Genre **côte à côte sur une seule ligne, en trois colonnes**
(abscisses 921, 1037, 1152).

L'app tient deux registres dans le même panneau :

| Champs | App | Canevas |
|---|---|---|
| Bit depth, Format, File | Geist Mono 10 px capitales ls 1,2 px — **proche** | Geist Mono 9 px ls 1,26 px |
| Artist, Album, Year, Genre, Track | **DM Sans 12 px, pas de capitales, pas d'interlettrage, `dt`/`dd` empilés** | Geist Mono 9 px capitales, 3 colonnes |

C'est le plus gros écart visuel de la revue : ce n'est pas un réglage, c'est une autre mise en page.
`PanneauInfos.svelte`.

### A3. Le fond des cinq panneaux

| | Canevas | App |
|---|---|---|
| fond | `rgba(10, 10, 10, 0.92)` | `--glass-bg` = `rgba(17, 17, 17, 0.78)` |
| ombre | `rgba(0,0,0,0.45)` | `--shadow-panel` = `rgba(0,0,0,0.5)` |
| en-tête : hauteur | **60 px** (64 px pour Settings) | **57 px** partout |
| en-tête : gap | 10 px | 12 px |

Le panneau de la planche est plus noir et plus opaque que celui de l'app. Aucun token ne nomme
`rgba(10,10,10,0.92)` : `--surface-flottante` vaut `rgba(25,25,25,0.92)`, `--surface-modale`
`rgba(20,20,20,0.95)`. Corriger demande donc soit un token de plus (règle de l'ADR 0023 : il doit
nommer une valeur existante — c'est le cas, elle est sur les cinq planches), soit d'assumer l'écart.
`Panneau.svelte`.

### A4. Les titres de panneau

| Panneau | Canevas | App |
|---|---|---|
| Queue, Equalizer | 14 px / 400 | 14 px / 400 ✔ |
| **Lyrics** | 12 px / **600**, capitales, ls 0,08 em | 12 px / **400**, capitales, ls 0,08 em |
| **Settings** | **15 px / 600**, ls −0,01 em | 14 px / 400 |

Les capitales de `Lyrics` sont bien reproduites — c'est seulement la graisse qui manque. `Settings`
est en revanche à un autre niveau que la planche. `Panneau.svelte` l. 96-105.

### A5. Les boutons en petites capitales mono sont devenus des boutons ordinaires

| Bouton | Canevas | App |
|---|---|---|
| `Reset` (égaliseur) | Geist Mono 10 px capitales, ls 0,6 px, `p: 4px 9px`, `r: 4px`, h. 23 | DM Sans 12 px, `p: 8px 12px`, `r: 6px`, h. **34** |
| `Check` (mises à jour) | Geist Mono 10 px capitales, ls 0,6 px, sans bordure, h. 13 | DM Sans 13 px/500, bordure `--glass-hi`, `r: 8px`, `p: 0 18px`, h. **32** |
| `Quit Hean` | Geist Mono 10 px capitales, **`--color-error-muted`**, `r: 4px` | DM Sans 13 px/500, **`--color-text-muted`**, `r: 8px` |

Trois fois le même glissement : un libellé mono discret est devenu un bouton générique. Pour
`Quit Hean`, la couleur d'action destructrice a disparu au passage.

### A6. Le panneau Réglages, ligne à ligne

| | Canevas | App |
|---|---|---|
| libellé de réglage | 12 px, `#ccc` | 13 px, `#fff` |
| titre de section | 10 px / **400**, ls 1,6 px | 10 px / **500**, ls 1,8 px |
| description sous le libellé | 10 px DM Sans | 12 px DM Sans |
| « Not sent » (Privacy) | 10 px DM Sans, **`--color-error-muted`** | 10 px Geist Mono capitales, **`#666`** |

`#666` est `--color-text-dimmed`, dont la note du système dit explicitement : 3,4:1 sur le fond,
**sous le seuil**, à réserver au texte de 24 px et plus. Il est ici sur du 10 px.

### A7. La barre latérale et les listes

| | Canevas | App | Fichier |
|---|---|---|---|
| entrée de navigation | 12 px | 13 px (`--fs-label`) | `BarreLaterale.svelte` l. 296 |
| en-tête de colonne : interlettrage | 1,8 px | 1,4 px | vue de liste |
| en-tête de colonne : padding | `0 20px 10px` | `0 16px 8px` | idem |
| ligne de piste : rayon | **4 px** | **aucun** | `LignePiste.svelte` |
| ligne de piste : padding horizontal | 20 px | 16 px | idem |
| numéro de piste | 13 px | 12 px | idem |
| eyebrow de la page Artiste | ls 2,8 px, marge basse 12 px | ls 1,8 px, **pas de marge** | vue Artiste |
| « total » (page Artiste) | ls 1,2 px | ls 0,2 px | idem |

### A8. Détails

- **Badge « BETA »** : DM Sans sur la planche, Geist Mono dans l'app.
- **Bouton « Sort »** : planche 68 × 28, `r: 8px`, bordure `--glass-hi`, libellé 11 px ls 0,3 px ;
  app 74 × 34, `r: 6px`, bordure `#333`, libellé 12 px sans interlettrage.
- **Carte d'album** : marge sous la pochette 10 px sur la planche, 8 px dans l'app.
- **Boutons secondaires** (`Shuffle`, `Add to queue`) : `#ccc` sur la planche, `--color-text-muted`
  (`#888`) dans l'app. `Bouton.svelte` l. 75.
- **Bouton primaire** (`Play album`) : poids 500 sur la planche, 600 dans l'app.
- **Valeurs techniques de la fiche** (`FLAC`, `192 kHz`) : Geist Mono sur la planche, DM Sans dans
  l'app. Une mesure écrite en police proportionnelle perd l'alignement des chiffres.
- **Rail alphabétique** : l'app ajoute `r: 2px` et `p: 0 3px` par lettre, et pose le rail à
  l'abscisse 1250 au lieu de 1266.

---

## B. Ce qui demande une décision de Thomas

### B1. Le canevas sort de ses propres échelles, et l'app le corrige à moitié

Mesuré sur les dix-huit planches contre les vingt-deux relevés de l'app :

| | Canevas hors échelle | App hors échelle |
|---|---|---|
| **tailles de police** | 12 % (8, 9, 16, 20, 26, 40, 44 px) | **1 %** |
| **rayons** | 43 % (1, 2, 3, 6, 9, 10, 14, 16, 20 px) | **10 %** |
| **gaps** | 60 % (1, 2, 3, 5, 6, 7, 9, 10, 14, 18, 28 px) | **51 %** |

L'app a donc **normalisé la typographie et les rayons sur l'échelle des tokens, et pas les
espacements**. Personne n'a écrit cette règle, et elle n'est appliquée qu'à moitié : l'app garde
du 8 px et du 9 px (rail alphabétique, étiquettes de fréquence de l'égaliseur) tout en relevant
l'autre 8 px et l'autre 9 px à 10 px.

Les cas concrets :

| Élément | Canevas | App | Remarque |
|---|---|---|---|
| unité des cellules d'indexation | 8 px | 10 px | la note du token dit « rien en dessous de 10 px » |
| badge de qualité | 9 px, `p: 3px 7px` | 10 px, `p: 3px 8px` | |
| mot de la plaque bit-perfect | 9 px | 10 px | |
| rayon de la modale réseau | 10 px | 12 px (`--radius-lg`) | |
| gap des boutons | 7 px | 8 px (`--sp-sm`) | |

**La décision.** Soit « le canevas tel quel » (ADR 0023 au pied de la lettre) et on redescend à
8 px / 9 px / 7 px / 10 px, contre la note du token et contre l'échelle de 4. Soit « l'échelle des
tokens gagne sur les valeurs isolées de la planche », et alors c'est un écart assumé à écrire, qui
couvre les cinq lignes ci-dessus d'un coup — et il faut finir le travail sur les espacements, qui
sont restés à 51 % hors échelle.

Tant que ce n'est pas tranché, l'état actuel n'est ni l'un ni l'autre.

### B2. Le badge de qualité

La planche dessine trois dégradés gris plats : `#2a2a2a → #404040` bordure `#444` texte `#999` pour
le 16/44,1 ; `#555 → #999` bordure `#888` texte blanc pour le 24/96 ; `#6b4f00 → #b8860b` bordure
`#b8860b` texte blanc pour le 24/192. L'app utilise l'échelle `--metal-*`, avec un texte sombre sur
les teintes claires.

C'est la décision ouverte « QualityBadge » déjà consignée dans `ECARTS-ASSUMES.md` (« la qualité
audio se dit de trois façons qui ne se parlent pas »). La revue la confirme : elle est encore
ouverte, et c'est elle qui décide du badge.

### B3. La couleur du « # » de l'en-tête de liste

Planche `#555` (`--color-text-faint`), app `#888`. L'écart 10 fait remonter à `#888` « les gris qui
portent une donnée » — un en-tête de colonne n'en porte pas. À dire dans un sens ou dans l'autre :
soit l'écart 10 s'étend aux libellés, soit le « # » redescend.

### B4. Dix pixels de moins à droite

Les listes et grilles de l'app sont ~10 px plus étroites que sur la planche (ligne de piste 990 px
contre 1000, colonnes 927 contre 940, rail à 1250 contre 1266). C'est la largeur exacte de la barre
de défilement déclarée dans `base.css`. Les planches ne modélisent pas de barre de défilement.
Soit on l'assume, soit on passe la gouttière en `scrollbar-gutter` stable des deux côtés.

---

## Ce que cette revue ne couvre pas

- **Le premier lancement** (`Onboard`) n'a pas pu être mesuré : l'écran ne s'affiche que si la
  bibliothèque est vide **et** qu'aucune source n'est déclarée, un état que le faux backend ne peut
  pas produire après le montage de l'application. À reprendre avec le protocole de
  [`PROTOCOLE-PREMIER-LANCEMENT.md`](PROTOCOLE-PREMIER-LANCEMENT.md).
- **`MainScroll`** (l'accueil déroulé) n'ajoute rien à `Main` sur le plan des mesures.
- **« Recently Played »** de l'accueil n'a pas pu être comparé : il demande un historique d'écoute.
- **Les états au survol, au focus et pressés** n'ont pas été relevés : les planches n'en portent
  qu'un échantillon.
- **L'écart 24** (la plaque qui lit l'égaliseur) garde la réserve déjà écrite dans
  `ECARTS-ASSUMES.md` : l'état rouge est inatteignable tel qu'il est branché. Hors périmètre d'une
  revue visuelle — c'est de la zone audio.

---

## Plan de correction

**Vague 1 — les oublis sans décision** (section A). Un commit par écart, dans cet ordre :

1. A1 plaque bit-perfect — capitales, interlettrage, chaîne unique
2. A2 panneau Infos — registre et mise en page des champs
3. A3 fond et en-tête des cinq panneaux
4. A4 titres `Lyrics` et `Settings`
5. A5 les trois boutons mono capitales
6. A6 panneau Réglages, ligne à ligne
7. A7 sidebar, en-têtes de colonne, lignes de piste, page Artiste
8. A8 les sept détails

**Vague 2 — après arbitrage** (section B) : B1 d'abord, parce qu'il change les valeurs de A8 et du
badge ; puis B2, B3, B4.

**Vague 3** : premier lancement, « Recently Played », états au survol.

Chaque vague se termine par `./check` et une recapture, pour que l'écart mesuré redevienne zéro.
