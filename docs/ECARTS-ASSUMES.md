# Écarts assumés avec V1

> Ce que la revue de design a **volontairement** changé par rapport à la cible de parité
> (commit `e12a200`). Pas des défauts, pas des oublis : des décisions.
>
> La phase 8 du plan de reconstruction demande cette liste pour la recette de parité. Elle sert
> aussi aux notes de version : c'est ce qui permet de distinguer « on a choisi d'enlever » de
> « on a oublié de porter ». Sans elle, le risque que le plan nomme — *perdre des features sans le
> voir* — devient impossible à écarter.
>
> Ouverte le 2026-11-29, pendant la revue des trois premiers écrans sur le canvas
> [Hean — les écrans](https://claude.ai/artifact/1wYgmLymGE572T9MJNzRba). Étendue le même jour aux
> quatre écrans suivants, puis aux cinq panneaux. Chaque décision est celle de Thomas, prise en
> commentaire sur une planche.
>
> **Les écarts 25 et 26 sont nés le 2026-12-04**, en portant les sept sections des réglages :
> ce ne sont pas des choix de dessin mais des choix de VÉRITÉ — ce qu'un contrôle peut
> promettre quand le mécanisme derrière n'existe pas, ou existe sans se régler.
>
> **La revue des cinq panneaux n'a produit aucun écart nouveau** (les écarts 11 à 13 viennent des retours du matin sur les sept pages, pas des panneaux). Queue, Infos piste, Paroles,
> Égaliseur et Réglages se portent tels quels : géométrie, largeurs, verre, glissement, et la règle
> « un seul ouvert à la fois ». Elle a seulement **étendu** deux écarts déjà pris — le 4 et le 10 —
> et trouvé deux divergences de V1 que personne n'avait décidées. Elles sont en bas de page.

## Comment lire ce tableau

**Vérifié** dit si l'écart a été mesuré ou simplement décidé. Un écart décidé sur une maquette n'est
pas un écart validé dans l'app : il le devient quand le code le porte et que quelqu'un le regarde.

---

## 1. La ligne d'en-tête de l'accueil est supprimée

| | |
|---|---|
| **V1** | `HEAN · 29 NOV · 01:12`, point pulsant et filet dégradé, en tête de l'accueil |
| **V2** | supprimée ; l'accueil ouvre directement sur la bande de lecture |
| **Pourquoi** | décision de Thomas, sans motif écrit |
| **Conséquence** | c'était le seul endroit de l'accueil qui affichait la date et l'heure |
| **Vérifié** | décidé sur maquette |

## 2. ~~La hiérarchie de la bande de lecture est inversée~~ — ANNULÉ

**Cet écart n'existe pas. Il est gardé ici parce qu'il raconte quelque chose d'utile.**

J'avais inversé la hiérarchie de l'écran d'ouverture — la piste en 44 px, l'album en lien — sur une **interprétation** : Thomas avait cliqué un élément en 10 px en l'appelant « le nom de l'album », alors que c'était le nom de la piste, et il demandait qu'il soit plus gros, à côté de l'artiste, et cliquable. Prise au mot, la demande était impossible : l'album était déjà le plus gros élément de l'écran.

J'ai lu ça comme un refus de la hiérarchie de V1 — qui fait effectivement l'inverse de tous les autres lecteurs — et je l'ai dit explicitement dans le fil, en proposant de revenir en arrière.

Sa réponse a tenu en deux mots : « album cliquable ». **La hiérarchie de V1 est donc rendue** : piste en 10 px au-dessus, album en grand titre de 44 px, cliquable, artiste en dessous, cliquable aussi.

Ce que ça apprend : une interprétation annoncée coûte un aller-retour ; une interprétation silencieuse aurait coûté un écart non consigné dans l'écran d'ouverture de l'application.

## 3. DM Sans devient la fonte d'interface

| | |
|---|---|
| **V1** | Geist Mono partout (62 déclarations) ; DM Sans sur 26 éléments seulement |
| **V2** | DM Sans pour tout ce qui se lit ; Geist Mono pour ce qui s'aligne ou se mesure — durées, numéros, fréquences, badges, plaque `SRC → OUT`, libellés en capitales espacées |
| **Pourquoi** | ce n'est pas un changement de direction : `bootstrap/02-design/DESIGN-SYSTEM.md` écrivait **déjà** que DM Sans était la fonte de corps. Le code faisait l'inverse. La décision met le code d'accord avec son propre design system |
| **Prérequis bloquant** | **DM Sans n'est embarquée nulle part.** V1 la chargeait depuis Google Fonts ; la CSP de V2 impose `font-src 'self'`. Sans le fichier dans l'app, tout retombe sur la fonte système sans prévenir |
| **Vérifié** | décidé ; le prérequis est mesuré et non levé |

## 4. Les icônes passent toutes en `feather`

| | |
|---|---|
| **V1** | `feather` pour Réglages et File d'attente ; des **caractères typographiques** pour le reste — `⤮` (U+2928), `⟳`, `⏮`, `⏸`, `⏭` |
| **V2** | `feather` partout : aléatoire, transport, répéter, paroles, file, volume, sortie — et, depuis la revue des panneaux, la poignée de glissement de la file (`⠿`, U+283F) et sa croix de suppression (`✕`) |
| **Pourquoi** | les glyphes de police ne pouvaient s'accorder avec aucun jeu d'icônes. On ne change pas de famille, on finit celle que V1 avait commencée |
| **Vérifié** | décidé sur maquette |
| **Étendu** | 2026-11-29, revue des cinq panneaux : deux glyphes de plus |

## 5. L'onglet Pistes prend une note de musique

| | |
|---|---|
| **V1** | trois traits horizontaux — **le même pictogramme** que File d'attente dans la barre de lecture |
| **V2** | une note de musique |
| **Pourquoi** | deux sens pour une forme |
| **Vérifié** | décidé sur maquette |

## 6. Les paroles prennent un micro

| | |
|---|---|
| **V1** | deux croches de musique |
| **V2** | un micro |
| **Pourquoi** | dans un lecteur de musique, une note ne distingue rien — et elle entrait en collision avec l'écart n° 5 |
| **Vérifié** | décidé sur maquette |

## 7. Le bouton Retour de la page album porte son propre fond

| | |
|---|---|
| **V1** | « ← Retour » en texte gris `#888` sur le bandeau coloré de l'album |
| **V2** | un cercle de 38 px, chevron blanc, fond sombre à 55 % et flou |
| **Pourquoi** | **défaut mesuré** : le contraste du texte variait avec la pochette. Sur un album clair, le bouton devenait illisible, et rien ne le signalait |
| **Vérifié** | défaut mesuré, correction décidée sur maquette |

## 8. Le texte du badge bit-perfect passe en sombre

| | |
|---|---|
| **V1** | texte blanc sur le platine `#C0C5CE` |
| **V2** | texte sombre `#14171a` sur la plaque métal |
| **Pourquoi** | **défaut mesuré** : blanc sur `#C0C5CE` donne 1,5:1, très en dessous du seuil de 4,5:1 |
| **Vérifié** | défaut mesuré, correction décidée sur maquette |

## 9. L'en-tête « Album · 1959 » de la page album est supprimé

| | |
|---|---|
| **V1** | `ALBUM · 1959` en capitales espacées au-dessus du titre |
| **V2** | supprimé ; l'année est reprise dans le panneau de droite, groupe Album, ligne Sortie — et plus précise (`17 août 1959`) |
| **Pourquoi** | le mot « Album » était redondant sur une page d'album |
| **Vérifié** | décidé sur maquette |

## 10. Les gris qui portent une donnée remontent à `#888`

| | |
|---|---|
| **V1** | numéros de piste et durées en `color-text-faint` (`#555`), specs et sous-titres en `color-text-dimmed` (`#666`) |
| **V2** | tout ce qui porte une donnée passe à `color-text-muted` (`#888`) : numéros, durées, fréquences, compteurs, noms d'artiste en liste, libellés de section |
| **Pourquoi** | **défaut mesuré** : `#555` donne 2,7:1 et `#666` 3,4:1, contre un seuil de 4,5:1. Le texte le plus lu de l'application — la colonne des durées — était le moins lisible |
| **Mesure** | `#888` donne 5,6:1 sur `color-bg` et 4,6:1 sur `color-bg-hover`. 14 éléments changés sur les trois écrans |
| **Reste sous le seuil** | la ligne sélectionnée de la page album, où `glass-hi` se superpose à la partie la plus claire du bandeau coloré. Le vrai correctif serait de baisser l'opacité du bandeau — décision ouverte |
| **Aucun nouveau token** | `#888` est `color-text-muted`, déjà dans le système |
| **Vérifié** | défaut mesuré, correction mesurée, non vue dans l'app |

**Prolongement du 2026-11-29, revue des cinq panneaux — et c'était pire là.**

Les panneaux descendaient jusqu'à `#444`, soit **1,9:1**, et c'était la couleur des **lignes de paroles non encore chantées**. Le seul écran de l'application dont la fonction est de lire du texte portait son plus mauvais contraste. Un gris sous le seuil ne devient pas acceptable parce que l'élément est « secondaire » : une ligne de paroles qu'on n'a pas encore atteinte est du texte qu'on lit à l'avance.

Même mesure appliquée au reste de la famille : titres de section des réglages (`rgba(255,255,255,0.35)`, 2,9:1), descriptions de réglages (`#555`), labels de la file (`#555`), labels dB de l'égaliseur (`#444`), labels de fréquences (`#555`), poignée de glissement (`#333` au repos, `#555` au survol). Tous à `#888`.

Toujours aucun nouveau token.


## 11. La sidebar se replie à la demande, pas seulement par la largeur

| | |
|---|---|
| **V1** | la sidebar se repliait en icônes seules **uniquement** en dessous de 900 px de large. Aucun bouton, aucun moyen de la replier soi-même sur un grand écran |
| **V2** | un bouton à droite du logo replie et rouvre la sidebar à n'importe quelle largeur. Repliée, elle fait 56 px : icônes seules, marque seule, bulle au survol |
| **Pourquoi** | demande de Thomas, 2026-11-29 : « je dois pouvoir le réduire totalement jusqu'à ne retrouver que les icônes » |
| **Ce qui est porté** | l'apparence repliée vient de V1 : icônes centrées, libellés masqués, bulles au survol, playlists en icônes sans leurs boutons. Seul le **déclencheur** est neuf |
| **Vérifié** | décidé sur maquette, le bouton fonctionne sur les douze planches |

## 12. Les libellés de tri passent en anglais

| | |
|---|---|
| **V1** | « Artiste A → Z », « Album Z → A », « Derniers Ajouts », « Nom A → Z » — **en français**, dans une interface qui était en anglais partout ailleurs |
| **V2** | « Artist A → Z », « Album Z → A », « Recently added », « Name A → Z » |
| **Pourquoi** | la règle décidée est que l'interface est en anglais. Ce menu était la seule poche de français de l'application |
| **Ce que ça corrige aussi** | **mon propre relevé.** J'avais écrit, ici et dans le système de design, que V1 était « en anglais de bout en bout ». C'était une généralisation faite sur les quelques écrans que j'avais lus, pas une mesure. Les deux documents sont corrigés |
| **Vérifié** | défaut mesuré dans `views.js`, correction décidée sur maquette |

## 13. Une playlist affiche son nombre de pistes dans la sidebar

| | |
|---|---|
| **V1** | le nom seul, avec sa mosaïque de pochettes |
| **V2** | le nom, et le nombre de pistes aligné à droite en chasse fixe |
| **Pourquoi** | c'est le seul endroit où la taille d'une playlist se lit sans l'ouvrir. Aucune ligne ajoutée : le nombre tient dans la place libre à droite |
| **Vérifié** | décidé sur maquette ; à confirmer par Thomas, qui peut préférer sans |

## 14. Les pages album et artiste gardent un bouton Shuffle

| | |
|---|---|
| **V1** | deux contrôles dans l'en-tête : « Play » (bouton blanc) et un bouton-icône de 36 px pour la file, sans texte. Aucun Shuffle, ni sur album ni sur artiste. Le seul shuffle de V1 est la bascule globale de la barre de lecture (`views.js` 947-959, invariant 19) |
| **V2** | trois boutons libellés : « Play album », « Shuffle », « Add to queue » |
| **Pourquoi** | lancer un album en aléatoire est un geste courant, et la bascule de la barre ne le fait pas : elle change un mode, elle ne lance rien. Les trois gardent leur texte parce qu'une icône muette entre deux boutons libellés se lit mal |
| **Reste à trancher** | à l'implémentation : lancer un album en aléatoire doit-il allumer la bascule globale, ou rester un tirage isolé qui la laisse éteinte ? |
| **Vérifié** | ajout **décidé** par Thomas le 2026-11-30 ; V1 relue dans `views.js` |

## 15. Le premier lancement a des états d'erreur

| | |
|---|---|
| **V1** | le parcours d'onboarding n'a **aucun** état d'échec. L'étape d'authentification fait `showToast('Connection failed: ' + e)` (`onboarding.js` 533-535) : un bandeau qui disparaît, portant la ligne brute de libsmbclient (`SMB connection failed to 192.168.1.42: Connection timed out (os error 60)`). L'utilisateur reste sur l'étape, le bouton se réarme, rien ne dit quoi faire. Mot de passe faux, serveur éteint et partage interdit donnent le même bandeau |
| **V2** | un bloc persistant sous le bouton, en trois temps : la cause en clair, le geste à faire, puis la ligne brute **repliée** sous « Technical detail ». Un texte par cause. Même bloc à l'étape de navigation, pour un partage qui refuse sa liste |
| **Pourquoi** | la panne la plus probable du produit — un NAS qui refuse — était la moins expliquée. La ligne brute n'est pas supprimée, elle est reléguée : un testeur en a besoin pour un rapport de bug |
| **Vérifié** | défaut **mesuré** dans `onboarding.js` ; **implémenté le 2026-12-04** — sept états, un par geste qui peut échouer, éprouvés dans `tests/unit/bienvenue.test.ts`. ⚠️ Aucun ne devine sa cause, et c'est le backend qui l'impose : `network/erreur.rs` écrit que `pavao` rend la même erreur pour un accès refusé et un chemin absent. Ils sont donc nommés par le geste — chercher, se connecter, lire, enregistrer, indexer — pas par un diagnostic. **Pas encore regardé dans l'app** : demande un NAS, [protocole](PROTOCOLE-PREMIER-LANCEMENT.md) |

## 16. La découverte réseau peut être relancée

| | |
|---|---|
| **V1** | `initDiscovery()` ne tourne qu'à l'ouverture. Aucun bouton ne la relance : si le NAS se réveille après, il faut fermer et réouvrir la modale. Et si elle ne trouve rien, « Scanning network… » tourne **sans fin** — le spinner est du markup statique, que rien ne masque (`onboarding.js` 148 ; aucun code ne le retire) |
| **V2** | un bouton « Search again » à côté du décompte, et un état de fin de recherche : « No device answered », la cause la plus fréquente (le service SMB est actif mais son annonce est coupée), et les deux issues — saisir l'adresse, ou chercher encore |
| **Pourquoi** | un spinner sans fin est un cul-de-sac. L'onglet Manual existait déjà, mais rien n'y menait |
| **Vérifié** | défaut **mesuré** ; **implémenté le 2026-12-04** — « Search again » au pied, la saisie manuelle en issue du bloc d'erreur, et deux états distincts : la recherche qui ÉCHOUE (permission « Local Network » de macOS) et celle qui n'aboutit pas. V1 les confondait en n'en montrant aucune. **Pas encore regardé dans l'app** : demande un NAS, [protocole](PROTOCOLE-PREMIER-LANCEMENT.md) |

## 17. L'emplacement et la sélection sont deux lignes distinctes

| | |
|---|---|
| **V1** | une seule ligne de chemin, et elle montre l'**emplacement** parcouru (`updateBrowsePath`), tandis que « Add this folder » ajoute le dossier **sélectionné**. Les deux peuvent différer : on peut être dans `/Music` et avoir sélectionné `/Music/FLAC 24-bit` |
| **V2** | la ligne du haut dit où on est. Une seconde ligne, sous la liste, dit ce qui sera ajouté (`Will add //nas.local/Music/FLAC 24-bit`), avec une coche verte. Le bouton s'appelle « Add selected folder » |
| **Pourquoi** | ajouter la mauvaise source réseau coûte un scan complet. Le libellé « this folder » désignait quelque chose que l'écran n'affichait pas |
| **Vérifié** | ambiguïté **mesurée** dans `onboarding.js` et `network.js` ; **implémentée le 2026-12-04** dans `LigneAjout.svelte`, et **des deux côtés** — le premier lancement et la modale `SourceNAS` posent la même question, n'y répondre que d'un côté aurait fait diverger deux parcours du même geste. La coche est en `--color-green` et non `--color-success`, qui vaut `#fff` dans les tokens de V1 |

## 18. Le retour du navigateur de fichiers nomme sa destination

| | |
|---|---|
| **V1** | la ligne de retour s'appelle `..`, en `--color-text-faint` (#555, soit 2,7:1) : le seul contrôle de navigation de la liste est son élément le moins lisible |
| **V2** | « All shares » à la racine, « Back to Music » ailleurs, en #888. Un chevron n'apparaît au survol que sur les lignes qui s'ouvrent vraiment |
| **Pourquoi** | `..` est une convention de terminal. Et V1 connaissait déjà la destination : elle la calculait pour naviguer |
| **Vérifié** | défaut **mesuré** ; **implémenté le 2026-12-04** dans le premier lancement (`retour()` nomme le partage à la racine, le dossier parent ailleurs). La modale `SourceNAS` n'est pas touchée : son retour est un bouton de pied libellé « Up one level », donc elle n'a jamais porté le défaut — le `..` en `--color-text-faint` était dans la liste |

## 19. Une indexation interrompue a une sortie

| | |
|---|---|
| **V1** | l'étape d'indexation n'écoute que `scan_progress` et `scan_complete` (`onboarding.js` 848-905). Aucun écouteur d'erreur, aucun délai de garde, aucun bouton — ni retour, ni fermeture. Si le NAS s'endort pendant le premier scan, le compteur se fige et l'écran reste là, définitivement |
| **V2** | un état « The server stopped answering », le nombre de pistes déjà lues, et deux issues : garder ce qui a été trouvé (la bibliothèque est partielle, et l'écran final le dit) ou relancer |
| **Pourquoi** | un NAS qui s'endort pendant un premier scan est le cas le plus banal, et c'était le seul écran de l'application sans aucune sortie |
| **Vérifié** | défaut **mesuré** dans `onboarding.js` ; **implémenté le 2026-12-04** — deux issues, « Scan again » et « Keep what was read », et la source reste enregistrée (éprouvé). ⚠️ **Le nombre de pistes déjà lues n'y est pas** : `scan_network_source` ne rend un rapport qu'à la fin et n'émet rien pendant, donc ce chiffre n'existe pas côté interface. Un compteur demanderait un canal de progression côté Rust — même limite que `Indexation.svelte`, et INV-28 interdit de l'inventer. Ce qui est montré est le temps écoulé, compté sur place |

---

## 20. Les menus contextuels ont un déclencheur visible

| | |
|---|---|
| **V1** | les six menus — piste, sélection multiple, album, artiste, playlist, ligne de file — ne s'ouvrent **qu'au clic droit**. Aucun indice visible, sur aucune surface |
| **V2** | un `…` de 24 px au survol d'une ligne, ou un bouton d'icône dans l'en-tête d'une page. Le clic droit reste, en second chemin |
| **Pourquoi** | « Create playlist from this album », « Export M3U », « Edit Metadata » : des fonctions entières n'étaient atteignables que par un geste que rien n'annonce. La colonne d'actions d'une ligne de piste passe de 60 à 84 px pour l'accueillir |
| **Vérifié** | défaut **mesuré** (`panels.js`, `playlists.js`, `views.js` : seuls des écouteurs `contextmenu`) ; dessiné, non implémenté |

---

## 21. Le menu d'une ligne de file peut la retirer de la file

| | |
|---|---|
| **V1** | le clic droit sur une ligne de la file d'attente affiche le menu de la **bibliothèque**, inchangé (`panels.js` 229-239) : donc « Add to queue » sur une piste qui y est déjà, et aucune entrée pour l'en sortir |
| **V2** | « Remove from queue » remplace « Add to queue ». Pas en rouge : c'est réversible. Le rouge reste pour « Remove from library », qui est définitif |
| **Pourquoi** | un menu doit dire le verbe du lieu où il s'ouvre. Le `x` de la ligne fait déjà ce travail, mais il n'apparaît qu'au survol |
| **Vérifié** | défaut **mesuré** ; dessiné, non implémenté |

---

## 22. Le menu d'une piste de playlist peut la retirer de la playlist

| | |
|---|---|
| **V1** | même cause : le menu de la bibliothèque, sans « Remove from this playlist » (`playlists.js` 757-767). La seule sortie est un `x` au survol de la ligne |
| **V2** | l'entrée est dans le menu. Et le `x` de V1, que ma planche Playlist avait oublié, est revenu |
| **Pourquoi** | retirer une piste d'une playlist est l'action la plus fréquente sur une playlist. La cacher dans un survol la rend invisible au clavier et sur un écran tactile |
| **Vérifié** | défaut **mesuré** ; dessiné, non implémenté |

---

## 23. Le plein écran efface vraiment ses contrôles après 3 secondes

| | |
|---|---|
| **V1** | `fullscreen-player.js` pose la classe `fs-idle` et retire `fs-active` après 3 s sans souris. **Aucune règle CSS ne définit ces deux classes** — zéro occurrence dans les 12 517 lignes de `styles.css`. Le minuteur tourne, les classes changent, rien ne bouge |
| **V2** | les deux règles manquantes : contrôles, bouton fermer, bouton paroles et ligne « Next » à l'opacité 0 en 0,6 s, et `cursor: none`. Il reste la pochette, le titre et la chaîne du signal |
| **Pourquoi** | ce n'est pas une idée neuve : c'est l'intention de V1, écrite en JavaScript et jamais branchée. Même motif que `--font-mono` |
| **Vérifié** | défaut **mesuré** (`_fsResetIdleTimer` existe, le CSS non) ; dessiné, non implémenté |

---

## 24. La plaque bit-perfect regarde l'égaliseur — et devient la porte du panneau

| | |
|---|---|
| **V1** | `playback.js` 880-891 décide d'allumer « BIT PERFECT » sur **une seule condition** : `specs.is_mismatch`, l'écart de fréquence source / sortie. L'égaliseur n'entre pas dans le calcul. Or `eq.rs` bypasse une bande à 0 dB mais fait tourner un filtre biquad IIR dès qu'un gain bouge. On peut donc pousser 32 Hz de +6 dB pendant que la plaque métal clame BIT PERFECT toutes les 5 secondes |
| **V2** | dès qu'une bande quitte 0 dB, la plaque **perd son métal** et devient une chaîne sobre : `SRC 24/192 → EQ +4 → OUT 24/192`. Le segment `EQ` est cliquable et ouvre le panneau. Un bouton « Bypass » sort les filtres du chemin en gardant la courbe : la plaque redevient métal sous les yeux |
| **Pourquoi** | sur un lecteur dont le bit-perfect est l'argument, une attestation fausse est le défaut le plus grave de l'application. Et l'égaliseur, aujourd'hui caché dans le pied du menu de sortie audio, cesse d'être introuvable sans ajouter un seul bouton : il n'apparaît que quand il agit |
| **Condition d'affichage** | **tranchée le 1er décembre 2026.** Le mot « bit-perfect » ne sort **que s'il y a du bit-perfect en jeu**. Si le DAC plafonne sous la fréquence du fichier, V1 rééchantillonne **déjà** (`is_mismatch`, état `.audio-specs.resampled`) : activer l'égaliseur n'enlève rien, donc **aucun avertissement rouge**. On dit alors le traitement sans crier la perte — « l'égaliseur s'ajoute à une conversion déjà en cours », en gris, et la chaîne devient `FILE → EQ → RESAMPLE → DAC`. Quatre états en tout : plaque métal (bit-perfect, pas d'égaliseur) · chaîne + rouge (bit-perfect perdu) · plaque neutre (rééchantillonné, pas d'égaliseur) · chaîne + gris (rééchantillonné **et** égalisé) |
| **Piège hérité** | `is_mismatch = source_sample_rate != output_sample_rate` (`audio_engine.rs` 546) : **seule la fréquence est comparée, jamais la profondeur de bits**. Un fichier 24 bits envoyé à un DAC qui sort en 16 bits affiche BIT PERFECT aujourd'hui. La condition ci-dessus hérite de ce trou tant qu'il n'est pas bouché — à traiter avec le même code, sinon on remplace une attestation fausse par une autre |
| **Coût** | **demande du code**, pas seulement du dessin : l'état de l'égaliseur doit remonter jusqu'à la décision d'allumer la plaque. C'est le seul écart de cette liste dans ce cas |
| **Vérifié** | défaut **mesuré** (`playback.js` + `eq.rs` + `audio_engine.rs`) ; condition d'affichage **décidée** le 1er décembre ; **implémenté le 2026-12-04** — l'égaliseur atteint le son, il est entré dans les conditions du bit-perfect côté moteur, et la plaque reçoit `traitement`. ⚠️ Le branchement a rendu l'état **rouge** inatteignable tel qu'il était écrit (`bitPerfect && traitement` ne peut plus être vrai, le drapeau tombant à faux dès que la courbe bouge) : le croisement demande une troisième entrée, `sansReechantillonnage`, qui dit laquelle des conditions manque. Reste à juger à l'oreille : `docs/PROTOCOLE-SON.md`, étapes 19 à 24 |


## 25. La section Updates annonce, elle n'installe pas

| | |
|---|---|
| **V1** | « Auto-check », « Check », et un bouton **« Install »** qui apparaît quand une version existe — portés par l'updater de Tauri |
| **V2** | les deux premiers, à l'identique. Pas de « Install » : on montre le numéro trouvé et **l'adresse de sa page**, en texte sélectionnable |
| **Pourquoi** | l'updater demande quatre pièces qu'heanV2 n'a pas (clés de signature, `latest.json` publié, tarball fabriqué après la notarisation, endpoint vivant), et V1 montre ce qui arrive quand l'une manque : **son endpoint a renvoyé 404 pendant toute la bêta**. « Check » n'a jamais rien trouvé chez personne. Un bouton qui échoue en silence fait croire que la question est réglée |
| **Conséquence** | mettre à jour demande d'ouvrir la page et de télécharger à la main. L'application est en 0.0.0 et n'a aucune publication, donc personne ne le fait aujourd'hui |
| **Décision ouverte** | « Installer une mise à jour depuis l'application », index des ADR. Elle revient avec la chaîne de release, d'un bloc |
| **Vérifié** | décidé et **implémenté le 2026-12-04** ([`0025`](adr/0025-la-mise-a-jour-sannonce-elle-ne-sinstalle-pas.md)). La vérification n'a pas encore pu trouver quoi que ce soit : le dépôt n'a aucune publication |

## 26. Deux lignes des réglages sont des états, pas des interrupteurs

| | |
|---|---|
| **V1** | « Gapless playback » et « Send error reports » sont deux interrupteurs de `PanSettings`, cochés par défaut |
| **V2** | deux **états** : « Always on » pour l'enchaînement, et une section Privacy qui dit ce qui sort de l'application et sur quel geste. Aucun rail, aucune pastille, rien à cliquer |
| **Pourquoi** | les deux commanderaient le vide, mais pas pour la même raison. **Gapless** : heanV2 est enchaîné *par construction* — le fil garde le même tampon tant que le format ne change pas, il n'y a aucune machinerie à allumer, et l'éteindre voudrait dire **insérer du silence exprès**, c'est-à-dire écrire du code pour dégrader le son. **Error reports** : heanV2 n'a aucun client de télémétrie, donc rien ne part, jamais, et il n'y a rien à éteindre — l'interrupteur laisserait même croire que par défaut quelque chose part |
| **Conséquence** | on perd deux interrupteurs et on gagne deux phrases vraies. Un interrupteur **désactivé** aurait dit « on pourrait, mais pas maintenant », ce qui est faux dans les deux cas |
| **Limite dite à l'écran** | pour l'enchaînement, le changement de fréquence d'échantillonnage : le DAC reverrouille son horloge, et le silence est irréductible. Le chiffre (≈ 200 ms, `audio/lecteur/mod.rs`) **n'est pas annoncé** : il n'a pas été mesuré sur une vraie sortie, et INV-28 interdit d'annoncer un nombre dont on ne peut pas dire d'où il vient |
| **Vérifié** | décidé et implémenté le 2026-12-04. Rendre l'enchaînement réglable toucherait la **zone audio**, qu'un travail d'interface n'ouvre pas |

---

## Ce qui n'est pas un écart

Ces changements **corrigent la reproduction**, pas V1. Ils ne vont pas dans les notes de version.

- la barre de lecture réalignée : ma maquette plaçait les contrôles à cheval sur deux rangées, V1 ne l'a jamais fait ;
- les six menus contextuels ramenés à **une seule surface** : V1 définissait `.context-menu` trois fois dans `styles.css` (5156, 9384, 10017), la dernière avec six `!important`. On garde la cascade gagnante — et mon menu « … » de playlist, qui avait dérivé à 12 px et 190 px de large, s'y aligne ;
- le sous-menu « Add to playlist » passé au verre : c'était le seul élément flottant de V1 à être opaque ;
- les paroles du plein écran de `#444` à `#888` : c'est le prolongement de l'écart 10, pas un écart neuf ;
- le bouton Réglages remis au bord droit : ma maquette le laissait échoué au milieu de la rangée ;
- l'égaliseur de la bande de lecture passé de 3 px à 11 px de haut : le mécanisme de V1 est conservé à l'identique, seule sa taille change — il était invisible ;
- le logo : j'avais pris `app_logo.svg` (la marque seule) au lieu du logo de la bêta, qui vit **en ligne dans le HTML** et porte la marque, le mot HEAN et la pastille BETA ;
- le verre dépoli de la barre de lecture : les valeurs sont celles de V1, ma maquette ne les rendait pas visibles faute de poser la barre au-dessus du contenu ;
- **l'interface repasse en anglais** : V1 était en anglais presque partout (`Now Playing`, `Recently Added`, `Give feedback`, `Hog mode`). Je l'avais traduite en français sans le noter — c'était donc un écart que j'avais introduit à mon insu. Il est corrigé, pas créé. Les annotations du canvas et cette liste restent en français : ce sont des documents de travail, pas l'interface. **Correction du 2026-11-29 :** j'avais écrit « de bout en bout », et c'est faux — voir l'écart 12 ;
- le composant `BIT PERFECT` qui alterne avec `SRC → OUT`, et son balayage : c'est l'animation de V1, que j'avais omise en ne reproduisant que la plaque ;
- le menu de sortie audio avec sa liste de périphériques et son interrupteur Hog mode : c'est l'UX de V1, que j'avais réduite à un bouton inerte.

## Ce que la revue a révélé sur le dépôt, et qui reste à traiter

- **Il n'existe aucun jeu d'icônes en fichiers.** Les icônes de V1 sont écrites à la main dans
  `index.html` et `views.js`. Le logo de la bêta aussi. Rien de tout ça n'est réutilisable ni
  versionnable.
- **La qualité audio se dit de trois façons** qui ne se parlent pas : cellules monochromes, échelle
  de métaux, badge violet. Décision ouverte — voir le composant `QualityBadge` du système de design.
- ~~**Deux gris de texte sont sous le seuil de contraste**~~ — **tranché**, voir l'écart 10 et son prolongement. Les deux gris restent dans la palette pour les ornements, avec l'interdiction écrite dans leur note.
- **Geist Mono est redistribuée sans sa licence** dans les deux dépôts.

---

## Ce que la revue des panneaux a trouvé, et qui attend une décision

Ce ne sont pas des écarts : personne ne les a décidés. Ce sont des divergences du code de V1, trouvées en le lisant pour le porter. Les laisser telles quelles **est** un portage fidèle ; les corriger serait un écart, à consigner ici.

### L'égaliseur est pratiquement introuvable — et je t'ai dit le contraire

**Correction.** Je t'avais écrit que l'égaliseur s'ouvrait avec `Cmd+Shift+E`. C'est faux. J'ai cherché dans tout le front de la cible de parité : ce raccourci n'existe nulle part, et la liste des quatorze raccourcis de V1 ne mentionne pas l'égaliseur.

Le seul chemin pour l'ouvrir est un bouton de 20 px, en forme de courbe, **à l'intérieur du menu de sortie audio** de la barre de lecture — un menu qu'on ouvre pour changer de DAC. Rien d'autre, nulle part, ne dit que l'application a un égaliseur. `Échap` le ferme, comme les quatre autres.

Trois issues, et c'est ta décision :

- **laisser comme V1** : fidèle, et la fonction reste cachée ;
- **lui donner un raccourci** : écart assumé, à consigner ;
- **le sortir du menu de sortie** : écart plus profond, parce qu'il faut alors décider où il vit.

### Deux registres de titre dans les en-têtes de panneau

Quatre panneaux titrent en **14 px, poids 400**. `Lyrics` titre en **12 px, capitales, interlettrage de 0,08 em** — le registre d'un label de section, pas d'un en-tête. Les deux viennent de V1, et rien ne justifie la différence.

Les deux sont reproduits tels quels sur le canvas, pour que la divergence se voie. À trancher dans un sens ou dans l'autre.
