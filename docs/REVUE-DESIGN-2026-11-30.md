# Revue de design — les quatorze planches

Revue intégrale du canevas Hean, le 2026-11-30. Quatre axes demandés : facilité des parcours, clarté des messages, qualité de l'UI, originalité de la marque.

**Méthode.** Tout ce qui est chiffré ici est compté sur les fichiers des quatorze planches, pas estimé à l'œil. Les ratios de contraste sont calculés sur `#0a0a0a`. Les règles citées sont celles du système de design lui-même : la plupart des défauts relevés sont des endroits où **le système se contredit**, pas des questions de goût.

---

## Verdict

Le produit a une identité visuelle réelle et un parcours principal très court — écouter un album demande un geste. Ce qui le retient n'est pas l'esthétique, c'est **l'inventaire** : quatre rouges pour deux tokens, douze rayons pour trois, un accent ambre que la règle n°1 interdit, et 242 textes sous le plancher que le système s'est lui-même fixé. Rien de tout cela ne se voit sur une planche isolée ; tout se voit quand on les met côte à côte.

Un seul défaut mérite d'être corrigé avant tout le reste : **le cœur des favoris**. C'est le contrôle le plus présent de l'application, et c'est à la fois le plus petit (20 px) et le moins lisible (2,7:1) — alors que le système écrit noir sur blanc qu'il doit se lire sans passer la souris.

---

## 1. Les parcours

| Constat | Gravité | Recommandation |
|---|---|---|
| **Aucun menu contextuel, sur aucune planche.** Zéro `onContextMenu` sur les quatorze. En V1, le clic droit sur une piste est le chemin de la moitié des actions : retirer de la playlist, réordonner, aller à l'album, éditer les métadonnées. Sans lui, deux demandes déjà formulées restent impossibles à dessiner | 🔴 | Dessiner le menu contextuel de piste. C'est le chaînon manquant, pas un supplément |
| **Ajouter un NAS demande neuf gestes**, dont deux doubles clics : Réglages → Add network folder → appareil → Connect → double clic sur le partage → clic sur le dossier → Add selected folder → nom → Confirm | 🟡 | Le nom est facultatif : l'étape 8 peut disparaître au profit d'un champ prérempli dans l'étape de confirmation. Huit gestes au lieu de neuf, une section de moins |
| **L'égaliseur n'a qu'un seul chemin** : un bouton de 20 px en forme de courbe, *dans* le menu de sortie audio. Rien d'autre, nulle part, ne dit que l'application en a un | 🟡 | Décision ouverte depuis trois séances. Un raccourci serait un écart, pas un portage — mais le statu quo est un écran mort |
| **Le double clic porte une action unique** : ouvrir un dossier dans le navigateur de fichiers. Nulle part ailleurs dans l'application le double clic ne fait quelque chose | 🟡 | Le chevron au survol aide. À terme, un simple clic sur le chevron devrait ouvrir, le double clic restant un raccourci |
| **Échap ne ferme pas les modales** sur les maquettes (limite du format, pas du produit) | 🟢 | Rien à faire ici ; à vérifier à l'implémentation, V1 le faisait |
| Lancer un album depuis l'accueil : **un geste**. Créer une playlist : trois. Ouvrir un panneau : un | ✅ | Le parcours principal est court et il ne triche pas |

---

## 2. La clarté des messages

C'est l'axe qui a le plus progressé, et celui où il reste le plus de travail invisible.

**Ce qui est maintenant juste.** Les blocs d'erreur disent la cause, puis le geste, puis la ligne brute repliée. Les noms de machines apparaissent dans le texte (« 192.168.1.42 refused this user and password » plutôt que « Connection failed »). Les états vides ont un titre, une cause probable et une issue. Aucun écran n'est un cul-de-sac.

**Ce qui reste à reprendre :**

- **Les libellés de colonne mentent par omission.** La colonne `#` d'une liste de pistes devient l'égaliseur animé quand la piste joue. L'en-tête continue de dire `#`. Ce n'est pas grave, c'est juste faux.
- **« Add selected folder » est exact, « Add network folder (NAS) » l'est moins.** Le titre de la modale annonce un dossier ; les trois premières étapes parlent de serveur. Le titre devrait nommer le but final (« Add a network source »), pas l'objet de la dernière étape.
- **Deux mots pour une chose.** « Indexing » dans la sidebar, « Scanning network » dans l'onboarding, « re-indexing » dans les toasts : trois mots pour deux opérations distinctes (chercher des machines / lire des fichiers). Le vocabulaire doit être tranché une fois.
- **Les messages d'erreur sont en anglais, et c'est cohérent** avec la décision prise. Mais ce sont les seuls textes longs de l'interface : ce sont eux qui diront si l'anglais tient jusqu'au bout pour un utilisateur francophone.

---

## 3. La qualité de l'UI

### Hiérarchie

Ce qui attire l'œil en premier, sur l'accueil, est le grand bouton de lecture blanc — c'est juste. Sur la page album, c'est la pochette puis le titre, dans cet ordre — juste aussi. Sur les panneaux, c'est le bord gauche en verre qui annonce la surface avant son contenu : bonne idée, bien tenue sur les cinq.

Un seul endroit où la hiérarchie se trompe : **la rangée d'en-têtes d'une liste de pistes**. `Title` est en `#fff`, `#` en `#555`. Deux greys à trois crans d'écart dans la même rangée, pour deux libellés de même rang. L'œil lit un titre de section à gauche et un en-tête de colonne à droite.

### Cohérence — l'inventaire

| Élément | Constat mesuré | Recommandation |
|---|---|---|
| **Rayons** | **12 valeurs distinctes** pour 3 définies (4 / 8 / 12). Les modales sont à 10 px (31 occurrences), les onglets à 6 px (60) | Ramener les modales à 12, les onglets à 8. Les 1 / 2 / 3 px sont légitimes (barres fines) |
| **Rouges** | **4 valeurs** pour 2 tokens : `#ff4444`, `#ff6b6b` (tokens), `#ff8f8f` (34 fois), `#ffb3b3` (3) | `#ff6b6b` partout en texte ; un survol monte le fond, pas la teinte |
| **Accent ambre non documenté** | `#f0a830` et `#e8a33d`, 5 occurrences, sur la ligne de mise à jour des Réglages | C'est la **règle n°1** du système qui tombe (« aucune couleur d'accent statique hors error et green »). Soit l'ambre devient un token avec son usage écrit, soit la ligne de mise à jour repasse en monochrome |
| **Gris hors palette** | `#999` dans le dégradé du badge « acier », `#333` et `#222` employés comme couleur de texte | Documenter le `#999` du badge avec l'échelle de métaux ; les deux autres sont des accidents |
| **Taille de texte** | **242 textes sous 10 px** : 94 à 8 px, 148 à 9 px — tous en Geist Mono, tous en capitales espacées. Le système écrit « rien sous 10 px » | **À trancher, et c'est une vraie décision** : ces micro-labels sont l'instrument de bord de la marque (`SRC`, `OUT`, les intitulés de section). Soit la règle s'amende pour les nommer explicitement, soit 242 textes remontent. Aujourd'hui le système se contredit à chaque planche |

### Accessibilité

- **Contrastes.** Le gros du texte est à `#888` (5,6:1) ou `#ccc` (12,3:1) : conforme. Il reste du `#555` (2,7:1), sous le seuil de 4,5:1, à deux endroits : l'**en-tête de colonne `#`** sur sept planches, et le **cœur des favoris au repos** — celui-là sur les douze planches qui ont une liste de pistes. Le second n'apparaît pas dans les styles en ligne : il est écrit dans la logique (`favC`), ce qui est précisément pourquoi la passe de contraste précédente l'a manqué.
- **Cibles.** **17 boutons mesurent 20 à 23 px**, sous le minimum de 24×24 de WCAG 2.2 (critère 2.5.8). Sur une application pilotée à la souris c'est mineur — sauf pour le cœur, qui est le plus cliqué.
- **Lisibilité.** Corps à 12 px, interlignage 1,5 : correct. Les 8 px en capitales espacées restent lisibles **en tant qu'étiquettes**, pas en tant que texte : ils ne portent jamais de phrase, ce qui les sauve.
- **Sémantique.** Les contrôles sont de vrais `button role="switch"`, `input type="range"`, avec `aria-checked` et des libellés. C'est tenu partout, y compris là où « c'était juste pour voir ».

---

## 4. L'originalité de la marque

**Ce qui n'appartient qu'à Hean**, et c'est plus que je ne m'y attendais :

1. **Le poinçon.** Dire la qualité audio par une échelle de métaux — or pour le 24/192, argent, acier — est une idée de marque, pas une décoration. Elle emprunte à l'horlogerie et à l'orfèvrerie, deux domaines où un poinçon certifie une matière. Aucun lecteur concurrent ne fait ça.
2. **La plaque BIT PERFECT** et son éclat argenté toutes les 15 secondes, qui alterne avec `SRC → OUT`. C'est l'objet le plus singulier de l'application : il transforme une information technique en instrument.
3. **La discipline monochrome.** Deux couleurs statiques autorisées, et la seule couleur vivante est extraite de la pochette — donc la couleur de l'application est celle de la musique qu'on écoute. C'est une idée forte, et elle est tenue (à l'ambre près).
4. **Geist Mono en fonte d'instrument, DM Sans en fonte de prose.** Les chiffres, les specs, les chemins en chasse fixe ; les titres et les phrases en proportionnelle. Le partage est net et il raconte quelque chose : la machine parle en mono, l'humain en sans.

**Ce qui ne lui appartient pas.** La structure — sidebar à gauche, grille au centre, barre de lecture en bas, panneaux à droite — est le gabarit exact de Spotify, d'Apple Music et de Roon. Rien dans la mise en page ne dit Hean. C'est défendable (on ne réapprend pas à un audiophile où est sa file d'attente), mais il faut le savoir : **l'identité tient entièrement dans trois objets et une palette**, pas dans l'architecture.

**Les deux failles de la marque :**

- **Le poinçon ne poinçonne plus.** Depuis que le badge écrit « 24 bit · 192 kHz » en texte, la couleur du métal ne porte plus aucune information : elle répète. L'idée la plus distinctive de l'application est devenue un ornement. Il faut choisir — le métal **ou** le texte.
- **DM Sans n'est embarquée nulle part.** C'est la fonte d'interface, et elle n'existe dans aucun fichier du dépôt. Aujourd'hui, l'identité typographique de Hean tient à une connexion internet.

---

## Ce qui marche, et qu'il ne faut pas toucher

- **L'échelle d'opacité des surfaces flottantes** (sidebar 0,75 → barre 0,82 → menu 0,92 → modale 0,95) : la profondeur se lit sans une seule ombre portée.
- **Un seul panneau ouvert à la fois.** Règle de V1, gardée. Elle évite la cabine de pilotage.
- **Quatre panneaux s'arrêtent au-dessus de la barre de lecture, un seul descend jusqu'en bas.** Ce détail dit que la lecture est au-dessus de la configuration.
- **Le voile de survol à 6 %** plutôt qu'un gris plein : le bandeau coloré de la pochette reste visible sous la ligne survolée.
- **Les blocs d'erreur** : trois temps, la ligne brute gardée mais repliée. C'est un standard réutilisable, pas un écran.
- **L'honnêteté du canevas.** Les défauts mesurés de V1 sont montrés, pas corrigés en douce, et les dix-neuf écarts sont écrits avec leur raison.

---

## Trois priorités

### 1. Le cœur des favoris — 20 px, 2,7:1, sur la liste la plus vue

Le système écrit, dans sa propre fiche `TrackRow` : « le favori est un **état du morceau**, il doit se lire sans passer la souris ». Et il le dessine dans le gris le moins lisible de la palette, dans la plus petite cible de l'interface. Les deux phrases ne peuvent pas être vraies en même temps.

**Correction :** `#888` au repos (5,6:1), cible portée à 24 px sans changer la taille du glyphe, `#fff` rempli à l'état actif. Et dans la même passe, l'en-tête `#` de `#555` à `#888` sur les sept planches où il subsiste.

### 2. Le menu contextuel de piste

Il bloque deux choses déjà demandées — réordonner les pistes d'une playlist, en retirer une — et c'est le seul chemin de V1 vers la moitié des actions sur une piste. Tant qu'il n'existe pas, les lignes de piste n'offrent que deux boutons au survol, et tout le reste est inatteignable.

### 3. Trancher le plancher typographique

Deux issues, et c'est une décision de marque, pas d'accessibilité : amender la règle pour autoriser nommément les micro-étiquettes en chasse fixe, capitales, espacées, jamais porteuses de phrase — ou remonter 242 textes à 10 px et perdre l'aspect instrument de bord.

Mon avis : **amender la règle.** Ces 8 px sont une partie de l'identité, et ils ne portent jamais d'information qu'on doive lire pour agir. Mais il faut l'écrire, sinon chaque nouvelle planche rejouera l'arbitrage.

---

*Suite logique, hors priorités : les douze rayons ramenés à trois, les quatre rouges à deux, et l'ambre des mises à jour tranché (token ou monochrome).*

---

## Depuis cette revue — 1er décembre 2026

- **Les quatre rouges sont ramenés à un.** `#ff8f8f` et `#ffb3b3`, que j'avais inventés, sont remplacés par le token `#ff6b6b` sur les seize planches du canevas (v41). Il reste donc les deux tokens de V1, `#ff4444` et `#ff6b6b`.
- **Les douze rayons et l'ambre des mises à jour** ne sont pas traités : ils attendent toujours.
- **Le plancher typographique de 10 px** n'est pas tranché : ni amendé, ni appliqué.
