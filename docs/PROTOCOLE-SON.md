# Protocole — le son sort-il, et sort-il juste ?

Ce que **toi seul** peux vérifier : le moteur de sortie parle à CoreAudio, donc à du
matériel, et la CI n'en a pas. Ce qui s'éprouve sans toi est déjà éprouvé (le tampon
circulaire, le refus de fréquence, la lecture des périphériques) ; tout ce qui suit demande
tes oreilles ou ton DAC.

Compte **vingt minutes**. Les étapes 1 à 9 se font sans rien brancher ; 10 à 14 demandent le
DAC. Si une étape échoue, note son numéro et passe à la suivante — aucune ne dépend de la
précédente, sauf le lancement.

## Lancement

```bash
cd $HOME/Documents/Thomas/heanV2 && npm run tauri dev
```

La PR #25 est fusionnée (2026-11-26, squash `f171218`) : **le moteur est dans le dossier
principal**, c'est celui-là qu'il faut lancer. Le dossier de la branche
(`.claude/worktrees/phase-2-bibliotheque-dce2d1`) existe encore mais n'est plus à jour — ne
pars pas de lui.

**« Port 1420 is already in use »** : une fenêtre de développement tourne déjà quelque part,
souvent oubliée d'une session précédente. Elle tient le port, et rien d'autre ne démarrera
avant qu'elle soit arrêtée — Ctrl-C dans son terminal. Pour savoir lequel :

```bash
lsof -nP -iTCP:1420 -sTCP:LISTEN
```

La fenêtre s'ouvre sur l'interface du canevas. *(Cette ligne décrivait « Hean — coquille de
phase 3 » et sa section Lecture en haut : c'était vrai jusqu'au portage du canevas.)*

**Échec** : la fenêtre ne s'ouvre pas, ou la section Lecture est absente.

## Déjà passées sur ton matériel, les 2026-11-26 et 27

Relevé dans le journal de ta session ou jugé par Thomas lui-même, pas déduit d'un test.
**Tu peux sauter les lignes qui portent un numéro d'étape, celles-là seulement.** Les deux
lignes sans numéro sont des observations utiles qui ne valident aucune étape de la liste.

| | Ce que le journal montre, ou ce que Thomas a jugé |
|---|---|
| **2** — une piste locale joue | `piste ouverte` puis `sortie démarrée` en **52 ms** (`03 - ATLiens.flac`, 16 bits / 44,1 kHz) |
| **9** — le 192 kHz perd le badge | `repli de fréquence : l'AUHAL rééchantillonne` · `source_hz=192000 sortie_hz=96000` · `bit_perfect=false`, sur trois fichiers |
| *(aucun numéro)* — changer de sortie | `sortie changée, défaut système synchronisé id=86`, et la piste réouverte à `depart_ms=6315` : la position est conservée. **Ne saute pas l'étape 11** : elle dit « un 24/192 joue sur le DAC, et le DAC passe vraiment à 192 kHz », et elle n'a pas été faite |
| *(aucun numéro)* — le matériel est rendu | la fréquence d'origine est remise à **chaque** fermeture de flux, et pas seulement en quittant l'app. **Ne saute pas l'étape 14** : elle demande que ton DAC retrouve sa fréquence, et aucun DAC n'a été branché |
| **8** — l'album s'enchaîne sans trou | `piste enchaînée dans le même flux fichier=07 - Supernature.flac`, et **rien** derrière : ni fréquence réglée, ni flux rouvert, ni sortie redémarrée — le tampon n'a pas été touché. Jugé sans trou à l'oreille par Thomas |
| **4** — pause et reprise | jugées instantanées par Thomas. Elles le sont par construction : la pause n'est qu'un drapeau que lit le callback, le tampon n'est pas jeté et le flux reste ouvert — donc le journal n'en dit rien, et il n'y a rien à y chercher |
| **7** — le volume | jugé immédiat par Thomas, même remarque : un atomique, et rien dans le journal |
| **5** — le déplacement | repassée par Thomas **après correction** de la barre. Le détail est juste en dessous, parce que c'est la seule étape de la liste qui a trouvé un défaut |
| **6** — suivante et précédente | sept changements de piste à la main d'affilée, chacun rouvrant le flux, `sortie démarrée` une vingtaine de millisecondes après `piste ouverte`, et **aucun avertissement** |
| **12** — le mode exclusif | `mode exclusif actif peripherique=Écouteurs externes`, la piste rouverte à `depart_ms=8544` : la position est conservée. Thomas a envoyé la copie d'écran — badge **Bit-perfect**, volume à 100 %, compteur de trous à 0 |
| **13bis** — déplacement après un saut | aucun avertissement à la fermeture du flux qui suivait le déplacement : le saut n'a ajouté aucun trou |
| **3** — zéro trou sur trois minutes | **3 min 15 s de lecture d'affilée**, un seul flux, aucun avertissement à la fermeture (`In Your Eyes`, 16 bits / 44,1 kHz) |
| **1** — la liste des sorties | les **six** sorties que macOS expose sont là, relevées à l'instant par `system_profiler` : l'écran en HDMI, les écouteurs, les haut-parleurs du Mac mini, le micro USB et les deux périphériques virtuels de Steam. Aucun nom manquant |
| **19** — une piste du NAS, sans trou | **5 min 52 s d'affilée** sur un FLAC **24 bits / 192 kHz** du NAS (`0009 Sweet Child o' Mine.flac`), puis **enchaînement automatique** sur la piste suivante avec renégociation de 192 vers 44,1 kHz — et **aucun avertissement à la fermeture du flux**. Le son est parti **112 ms** après l'ouverture, mesuré entre deux lignes du journal |
| **17** — la sortie change dans macOS | Thomas a basculé macOS vers « Écouteurs externes » pendant que Hean jouait sur les haut-parleurs : le son **n'a pas bougé**, et Hean a continué d'afficher sa propre sortie. **Rien dans le journal**, ce qui est le comportement attendu — l'AudioUnit est lié au périphérique, pas au défaut système |

**5 (déplacement) a échoué du premier coup, et le défaut était dans la barre, pas dans le
moteur.** Le curseur se relisait depuis l'état sondé : chaque relevé réécrivait sa valeur
sous le doigt, donc viser était impossible. Corrigé, puis **repassée par Thomas**. Ce qui
rendait le défaut invisible à la relecture : le curseur de volume a la même forme et marche,
parce que la valeur qu'il relit est celle qu'on vient d'y poser — elle ne bouge pas
d'elle-même. **Un deuxième contrôle de la même forme qui fonctionne ne prouve rien sur le
premier.**

« Pas bit-perfect : le mode exclusif est coupé » n'est pas un défaut : c'est la quatrième des
quatre conditions (ADR 0007), et c'est l'**étape 12** qui la lève en cochant la case.

**3 est tenue depuis le 2026-11-27 au soir**, et c'est elle qui portait le plus : aucun
avertissement sur les huit fermetures de flux du 26, ni sur celles du 27, **ni sur trois
minutes et quinze secondes d'un seul morceau sans y toucher**. La promesse « ça ne coupe
pas » est désormais mesurée sur de la vraie musique, et pas seulement déduite d'un test.

⚠️ **Trouvé à l'étape 17, et ce n'est pas l'étape 17 : changer de sortie DANS Hean peut
laisser le son inaudible.** Thomas est passé des écouteurs aux haut-parleurs du Mac mini
depuis l'application ; la lecture a bien suivi (`sortie changée, défaut système synchronisé
id=80`, position conservée à `depart_ms=18390`), mais **il n'entendait rien avant d'appuyer
sur la touche volume +** de son clavier. La cause est mesurée dans le code : le moteur
**n'écrit jamais** le volume matériel — aucune écriture de `kAudioDevicePropertyVolumeScalar`
dans tout `src-tauri/src/audio/` — et notre volume est interne, appliqué sur les échantillons.
macOS garde un volume **par périphérique** : on atterrit donc sur celui du nouveau, qui peut
être à zéro, pendant que Hean affiche « 100 % » et que rien n'explique le silence. C'est la
famille de l'indicateur qui ment, celle que l'étape 9 existe pour empêcher. **Décision
ouverte pour Thomas** : lire le volume du périphérique et le dire, le relever, ou ne rien
faire. Non corrigé ici — ce n'est pas le périmètre de cette session.

**Treize étapes sur vingt-deux** sont tenues et **une est sans objet** ici (voir juste en
dessous). Des huit qui restent, **une seule se fait sans matériel** : l'étape **20**, jouer
pendant un scan. Les sept autres attendent le DAC ou un AirPlay : 10, 11, 13, 14, 15, 16, 18.

**Ce que l'étape 19 a prouvé au-delà de ce qu'elle demandait**, le 2026-11-28 à 00:45. Le
fichier joué était un **24/192** — le débit le plus exigeant de la bibliothèque, environ
**1,1 Mo/s** d'audio décodé à soutenir sans interruption — et le NAS a tenu **six minutes**.
Comme ce fichier dépasse ce que les écouteurs savent jouer, l'étape a aussi rejoué le repli de
fréquence de l'**étape 9** sur une piste **distante** : 192 → 96 kHz, badge perdu, affiché.
Puis l'enchaînement vers un 44,1 kHz a renégocié la sortie, tampon vidé, sans un trou. Rien de
tout cela n'était demandé par l'étape : c'est le journal qui l'a montré.

⚠️ **9bis ne se fera pas sur ce matériel : aucun DAC de Thomas ne monte à 192 kHz** (dit par
lui le 2026-11-27). **Mais son but est déjà atteint autrement**, et c'est ce qui compte : elle
existe pour qu'un indicateur **bloqué** sur « rééchantillonné » ne puisse pas passer pour
juste. Or toutes les lectures en 44,1 kHz affichent « Sortie : 44,1 kHz » **sans** la mention
et **avec** le badge bit-perfect, là où le 192 kHz affiche « 96 kHz (rééchantillonné) » et le
perd. L'indicateur distingue donc bien les deux cas, et il n'est pas collé sur l'un d'eux.
Ce que 9bis aurait ajouté et qui reste non éprouvé, nommément : que Hean fasse **monter** un
DAC à 192 kHz. Tant qu'aucun DAC de ce calibre n'est là, cette étape se saute — elle ne
compte ni comme tenue ni comme dette. Et **aucune étape du bloc DAC (10, 11, 13, 14) n'est
passée** : le repli à 96 kHz de l'étape 9 s'est fait sur une **sortie intégrée** qui plafonne
là, pas sur un DAC — le journal nomme `id=86`, soit « Écouteurs externes ». **Hean n'a encore
jamais piloté ton DAC** : c'est la partie qui reste entièrement à éprouver.

## Sans rien brancher

1. **La liste des sorties est juste.** Déplie « sortie ». Tu dois y voir tes
   haut-parleurs, ton écran, et tout ce qui est branché — avec, le cas échéant, la mention
   « (AirPlay — jamais bit-perfect) » ou « (Bluetooth) ».
   **Échec** : liste vide, ou un nom manquant alors que macOS le montre dans Réglages → Son.

2. **Une piste locale joue.** Ajoute un dossier de musique, scanne, clique une piste.
   Tu dois **entendre le son dans la seconde**, et la position doit avancer.
   **Échec** : silence, ou un message d'erreur, ou la position reste à 0:00.
   ⚠️ **Une piste du NAS joue, depuis le 2026-11-28** (ADR 0022). Si elle refuse, c'est un
   bug à signaler, et le message affiché nomme l'hôte et le chemin : recopie-le.

3. **Le compteur de trous reste à zéro.** En bas de la section Lecture :
   « Trous dans le son depuis le début : **0** ». Laisse jouer trois minutes.
   **Échec** : n'importe quel nombre au-dessus de zéro. C'est le défaut le plus important de
   toute cette liste — il veut dire que le son a coupé, même si tu ne l'as pas entendu.

4. **Pause et reprise sont instantanées.** Le son s'arrête net, reprend exactement où il
   s'était arrêté.
   **Échec** : un délai, un craquement, ou une reprise qui a sauté un bout.

5. **Le déplacement dans la piste est net.** Tire la barre « position ».
   **Échec** : tu entends un fragment de l'ancienne position avant la nouvelle (un hoquet),
   ou la barre recule d'elle-même juste après.

6. **Piste suivante et précédente répondent.** Un court silence est normal en changeant
   de piste à la main.
   **Échec** : rien ne se passe, ou ça joue la mauvaise piste.

7. **Le volume agit tout de suite**, et l'indicateur passe à « Pas bit-perfect : le volume
   n'est pas à 100 % » dès que tu bouges le curseur. Remets-le à 100 %.
   **Échec** : un délai de plusieurs secondes avant d'entendre le changement (cela
   voudrait dire que le volume est appliqué trop tôt dans la chaîne).

8. **L'enchaînement d'un album est sans trou.** Prends un album dont deux pistes se suivent
   sans silence entre elles — un live, un concept album. Clique la première et attends le
   passage à la seconde **sans toucher à rien**.
   **Échec** : un silence, un clic, ou une coupure au moment du passage. Le compteur de trous
   doit aussi rester à 0.

9. **Un fichier que la sortie ne sait pas jouer nativement affiche LES DEUX fréquences, et
   perd le badge bit-perfect.** C'est le point le plus important de la liste.
   Choisis « Haut-parleurs Mac mini » comme sortie — ils plafonnent à **96 kHz**, mesuré le
   2026-11-26 — puis joue un FLAC en 192 kHz. Tu dois lire :
   « Source : **192 kHz / 24 bits** · Sortie : **96 kHz (rééchantillonné)** », et juste en
   dessous « **Pas bit-perfect** : la sortie ne sait pas jouer cette fréquence. Le son est
   joué, mais il est converti — ce n'est pas une panne. »
   **Échec** : ça joue en affichant « Bit-perfect », ou la sortie affiche 192 kHz alors que
   le matériel ne sait pas le faire. Ce serait une altération que rien ne signale, et c'est
   exactement ce que l'indicateur existe pour empêcher.

9bis. **Et le même fichier sur un DAC qui sait faire 192 kHz affiche les deux fois 192 kHz**,
   avec le badge. C'est le témoin de l'étape précédente : sans lui, un indicateur bloqué sur
   « rééchantillonné » passerait pour juste.

19. **Une piste du NAS joue, et le compteur de trous reste à zéro.** C'est **la mesure sur
   laquelle l'ADR 0022 a été tranché**, et sans cette étape cette décision n'a aucun gage :
   la lecture directe est jouable si le débit moyen du NAS suit, et c'est le compteur qui le
   dit. Clique une piste du NAS, laisse jouer trois minutes, regarde « Trous dans le son ».
   **Échec** : n'importe quel nombre au-dessus de zéro. Si ça troue, le téléchargement en
   fond redevient le repli prévu — mais sur ce chiffre, pas sur une intuition.
   ⚠️ Le son peut mettre une seconde de plus à partir qu'en local : le premier mégaoctet
   doit arriver. Ce n'est un défaut que s'il dépasse quelques secondes.

20. **Une piste du NAS joue pendant qu'une source réseau se scanne.** Lance un scan réseau,
   puis clique une piste du NAS et laisse jouer. **Pourquoi cette étape existe** : SMB est un
   singleton de process (PLAT-2), donc chaque bloc de lecture attend derrière les lectures du
   scan — et si les deux portent sur des **sources différentes**, la session SMB est détruite
   et rouverte à chaque alternance. Personne n'a mesuré ce que ça coûte.
   **Échec** : le compteur de trous monte, ou le son se coupe.

## Avec le DAC

10. **Le DAC apparaît sans relancer l'app.** Branche-le pendant que l'app tourne, puis
    déplie « sortie ».
    **Échec** : il n'y est pas.

11. **Un 24/192 joue sur le DAC, et le DAC passe vraiment à 192 kHz.** Choisis le DAC, joue
    le fichier, puis ouvre **Configuration audio et MIDI** (dans Utilitaires) et regarde le
    format du DAC : il doit afficher 192 000 Hz.
    **Échec** : le son sort mais le DAC affiche une autre fréquence → c'est un
    rééchantillonnage silencieux, le défaut que tout ce travail existe pour fermer.

11bis. **Un DAC qui annonce une fréquence sans la tenir joue quand même, converti.** C'est le
    cas mesuré sur **tes écouteurs** : ils annoncent 88,2 kHz, Hean le règle, le HAL accepte,
    et la relecture rend 44,1. Avant le 2026-12-05 la piste ne partait pas du tout. Joue un
    FLAC en **88,2 kHz** sur eux. Tu dois **entendre le son**, et lire
    `SRC 24/88 → OUT 44,1 kHz ↓` **sans** le badge bit-perfect. Dans le terminal :
    `le périphérique n'a pas pris la fréquence demandée : repli sur ce qu'il sert`.
    **Échec** : le silence, ou un message d'erreur, ou — le pire — la plaque métal
    « Bit perfect » alors que la sortie tourne à 44,1. ⚠️ **Cette étape est la seule preuve
    qui existera** : le repli du DAC menteur n'a aucun test automatique, et l'ADR 0024 dit
    pourquoi il ne peut pas en avoir.

12. **Le mode exclusif s'active, et l'indicateur passe à « Bit-perfect ».** Coche la case.
    Il faut les quatre conditions réunies : pas de rééchantillonnage, volume à 100 %, mode
    exclusif, égaliseur plat — les quatre se vérifient depuis le 2026-12-04.
    **Échec** : « Pas bit-perfect » alors que les trois conditions sont visiblement remplies
    — la phrase dit alors laquelle manque, note-la.

13. **Débrancher le DAC en pleine lecture ne fait pas planter l'app.** Le son peut s'arrêter
    ou basculer sur les haut-parleurs ; les deux sont acceptables à ce stade.
    **Échec** : l'app se ferme, se fige, ou le son continue sur un périphérique muet.

13bis. **Un déplacement juste après un saut ne doit pas ajouter de trou.** Tire la barre de
   position, laisse jouer dix secondes, regarde le compteur.
   **Échec** : le compteur monte. Le temps de reconstituer l'avance après un saut est normal
   et n'est pas compté ; au-delà d'environ sept dixièmes de seconde, c'en est un vrai.

14. **En quittant, le DAC retrouve sa fréquence d'origine.** Note la fréquence du DAC dans
    Configuration audio et MIDI **avant** de lancer Hean, puis vérifie après l'avoir quitté.
    **Échec** : le DAC reste à 192 kHz. Hean ne doit pas laisser ton matériel dans un état
    que tu n'as pas demandé.

## Les deux pièges que je ne peux pas déclencher ici

Ils demandent de débrancher ou de changer de sortie au mauvais moment, et c'est justement là
que V1 se cassait.

17. **Changer la sortie dans les Réglages Son de macOS PENDANT une piste.** Le son continue
   sur l'ancienne sortie — c'est le comportement actuel, et c'est assumé : suivre ce
   changement en cours de piste n'est pas porté. Ce que l'app ne doit **pas** faire, c'est
   afficher le nom de la nouvelle sortie pendant que l'ancienne joue.
   **Échec** : le nom affiché change alors que le son ne bouge pas. Ce serait un indicateur
   qui mentirait sur la sortie, après en avoir menti sur la fréquence.

18. **Débrancher le DAC entre deux pistes d'un album.** Attends au plus quinze secondes.
   **Échec** : la lecture reste figée indéfiniment, barre immobile, sans message. Tu dois
   voir « La sortie audio ne répond plus — la fin de la piste est perdue. »

## L'égaliseur, branché le 2026-12-04

Il n'atteignait pas le son jusque-là, et le panneau le disait en toutes lettres. Ces cinq
étapes sont les seules qui jugent le portage des filtres : **aucun test ne peut dire si ça
sonne juste**, et les tests qui existent ne prouvent que les décibels, pas le plaisir.

Pour ouvrir le panneau : clique la plaque de la barre de lecture quand elle montre la chaîne,
sinon par le pied du menu de sortie audio (le bouton en forme de courbe).

19. **Un boost s'entend, et il s'entend tout de suite.** Bascule « Enabled », puis tire la
    bande 250 Hz à +6 dB **pendant** que ça joue.
    **Échec** : rien ne change ; le son ne change qu'au relâchement ; ou il faut attendre
    plusieurs secondes — la courbe est relue à chaque callback, donc c'est immédiat ou c'est
    un défaut.

20. **Une coupe coupe.** Tire 250 Hz à −12 dB. ⚠️ **C'est l'étape qui compte le plus.** En
    V1, cette même courbe faisait *monter* le grave d'environ 0,25 dB au lieu de le baisser
    de 12 : un gain linéaire était passé là où des décibels étaient attendus (le défaut, sa
    mesure et les tests qui l'attrapent sont en tête de `src-tauri/src/audio/egaliseur.rs`).
    Si tu entends le grave remonter, ou ne pas bouger, le défaut a été reporté avec le reste.
    **Échec** : le grave ne descend pas franchement.

21. **Reset rend le bit-perfect.** Courbe active, la plaque doit montrer la chaîne avec son
    segment `EQ` et la phrase rouge. Clique Reset : la plaque métal revient.
    **Échec** : la plaque reste rouge avec une courbe plate ; ou — et c'est le défaut le plus
    grave que cette application puisse avoir — elle annonce BIT PERFECT avec une bande tirée.

22. **Éteindre l'interrupteur rend exactement le son d'avant.** Sur une courbe marquée,
    bascule « Enabled » en pleine lecture.
    **Échec** : un clic audible, un silence d'une fraction de seconde, ou le traitement qui
    continue.

23. **La courbe survit à un redémarrage.** Règle une courbe, quitte, relance, rejoue sans
    ouvrir le panneau.
    **Échec** : les curseurs sont revenus à plat ; ou ils montrent la courbe sans que le son
    la porte — la plaque tranche, elle doit dire qu'un traitement tourne.

24. **Le plein écran respire avec le son.** Ouvre-le sur une piste qui joue : la lueur au
    point de convergence et le trait du courant doivent suivre le niveau, et retomber au
    calme en pause.
    **Échec** : rien ne bouge ; ou ça clignote comme un gyrophare — c'est alors trop, et
    l'amplitude est à réduire dans `ChampParticules.svelte`.

## Si tu as un AirPlay sous la main

15. **Choisir un AirPlay joue, et annonce que ce n'est pas bit-perfect.** macOS
    rééchantillonne de son côté et on ne peut pas l'en empêcher — l'app doit le dire plutôt
    que de prétendre le contraire.
    **Échec** : silence, ou « Bit-perfect » affiché.

16. **Quitter l'AirPlay pour le DAC, puis y revenir, fonctionne.** C'est le piège de
    plateforme le plus coûteux de V1 : un AirPlay cesse d'exister pour macOS dès qu'il n'est
    plus la sortie par défaut.
    **Échec** : l'AirPlay disparaît de la liste, ou y revenir ne donne aucun son.
    *(C'est le comportement **V008** du contrat anti-régression, et il reste marqué « à
    porter » : je n'ai aucun moyen de le vérifier sans AirPlay. Ton verdict ici est la seule
    preuve qui existera.)*

## Les trois vérifications de machine, si tu veux les relancer toi-même

Elles ne produisent aucun son et ne changent aucun réglage : elles listent les
périphériques, lisent une fréquence, et vérifient que le HAL accepte le format de flux de
Hean. Lancées le 2026-11-26 sur ton Mac mini : les trois passent.

```bash
cd $HOME/Documents/Thomas/heanV2 && cargo test --manifest-path src-tauri/Cargo.toml --test sortie_coreaudio -- --ignored --nocapture
```

## Ce que ce protocole ne couvre pas, et pourquoi

| | |
|---|---|
| Les touches media | hors périmètre à ce jour (PLAT-3, comportement V007) |
| Le réglage fin de la courbe | les étapes 19 à 23 disent si l'égaliseur marche, pas si ses onze préréglages sonnent bien — ça, c'est du goût, et c'est le tien |
| Le délai de démarrage mesuré | il demande un marqueur dans l'app (MESURES-V1.md §3) |
