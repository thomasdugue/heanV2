# Historique des sessions

Une entrée par session, **en bas**. Ce que la session a fait, ce qu'elle a cassé, ce qu'elle a appris.

Leçon V1 : cet historique vivait dans `CLAUDE.md` jusqu'à ce que le fichier devienne trop gros pour
être lu en entier. Il a sa place ici, pas là.

- **2026-11-21** : création du dépôt. Brief, savoir repris de V1 et harnais de départ importés depuis
  `thomasdugue/noirdesktop` (dossier `heanv2-bootstrap`, 114 fichiers). Installé : `CLAUDE.md`,
  les 6 skills `hean-*`, les agents `test-runner` et `invariant-guardian`, le hook
  `invariant-reminder.sh`, `./check` (liens markdown, taille de `CLAUDE.md`, taille des fichiers,
  skills) et la CI qui l'exécute. ADR 0001 (réécrire de zéro). Aucun code applicatif. `./check` vert.
  **Prochaine étape : les 6 arbitrages de la phase 0.**
- **2026-11-21** (suite) : les 6 arbitrages de la phase 0 pris. **TypeScript strict + Vite**,
  **Svelte 5 (runes)**, **tauri-specta**, **SQLite (rusqlite)**, données dans
  `~/Library/Application Support/hean/` avec migration one-shot depuis `noir/`. La typographie est
  reportée jusqu'à vérification sur V1 (rien en phase 0 n'en dépend). ADR 0002 et 0003 écrits,
  `CLAUDE.md` complété (118/150 lignes), index des ADR enrichi des 5 décisions encore ouvertes.
  Ajout de `docs/DEMARRER.md` : 5 préalables avant de coder — dont **figer la cible de parité**, qui
  manquait au plan — la procédure de changement de modèle et le prompt de démarrage de la phase 0.
  Toujours aucun code applicatif. `./check` vert.
- **2026-11-21** (suite 2) : question posée sur l'impact de la stack sur la promesse de légèreté.
  Chiffres relevés sur V1 : frontend complet **960 Ko**, binaire Rust **16 Mo**, DMG **33 Mo** — le
  frontend pèse donc ~1 % de l'app distribuée, et l'écart binaire/archive est fait des ~92 dylibs
  Samba. Conclusion dans `docs/PERFORMANCE.md` : +~1 Mo (SQLite) moins ce que la minification fait
  gagner, mémoire neutre à meilleure, audio strictement inchangé. Trois pièges identifiés
  (réactivité sur 10 000 pistes, perte du pool de virtual scroll, **dérive npm**) ; les deux premiers
  deviennent des règles dans `CLAUDE.md`, le troisième un garde-fou : `tools/check-weight.sh`
  (budget `dist/` ≤ 600 Ko, ≤ 3 dépendances de production) branché dans `./check`.
- **2026-11-21** (suite 3) : V1 mesurée. Bibliothèque de référence : **3 443 pistes, 336 albums,
  91 % sur NAS, 97 % FLAC**, dossier de données de 889 Mo. Démarrage « prêt » **2,8 s** (processus
  visible à 90 ms). Mémoire au repos sur l'accueil : **235 Mo de footprint** (WebView 155, natif 53,
  GPU 20, réseau 7) pour **433 Mo de RSS cumulé**. Méthode outillée dans `tools/measure-app.sh` +
  `tools/webkit-pids.py` pour que V2 soit mesurée à l'identique. Budgets remplis dans
  `docs/PERFORMANCE.md`, rapport dans `docs/MESURES-V1.md`. Trois chiffres manquent (FPS, mémoire
  après défilement, recherche) : ils demandent une instrumentation dans l'app → à poser en phase 0.
  **Trois bugs V1 trouvés en mesurant** : l'auto-updater renvoie 404 depuis le lancement (prerelease
  + `/releases/latest`), le nettoyage de `smb_buffer` laisse 607 Mo, et le cache de thumbnails ne
  couvre que 11 % des covers.
- **2026-11-21** (suite 4) : tentative de mesure de la mémoire sous défilement — **invalide** :
  courbe plate sur 90 s (2 Mo de variation), aucune navigation dans la fenêtre. L'échantillonnage
  avait été démarré en même temps que l'envoi des consignes, donc avant qu'elles soient lisibles.
  Protocole corrigé : c'est l'opérateur qui lance le script. Observation secondaire conservée
  (`MESURES-V1.md` §6bis) : entre deux relevés du même processus à ~70 min d'intervalle et au repos,
  **+114 Mo de RSS / +20 Mo de footprint**, concentrés sur `WebKit.WebContent` (+69 Mo) et
  `WebKit.GPU` (+32 Mo), sans trace de scan dans le journal. Cause indéterminée — scan non
  journalisé, caches WebKit, ou fuite.
- **2026-11-21** (suite 5) : **la cible de parité était la mauvaise.** Thomas signale un écart entre
  l'app et ses dernières refontes de design. Vérification : **trois chantiers vivaient hors de
  `main`**, dont deux commités nulle part.
  1. **PR [#37](https://github.com/thomasdugue/noirdesktop/pull/37)** — redesign v3, 23 commits,
     +2 416 l., ouverte depuis le 28 mai, jamais mergée. Le checkout principal de Thomas était posé
     dessus : l'app qu'il lançait n'était pas celle qu'il avait distribuée.
  2. **WiFi Sync v3** — 5 677 l. de Rust (serveur HTTPS axum, WebUI servie au navigateur du DAP,
     ZIP streamés, certificat auto-signé, mDNS, token persistant), 30 tests, **non commité depuis
     avril 2026** et absent de toute branche, de tout stash et du clone de sauvegarde. Mis à l'abri
     sur `archive/wifi-sync-v3` (`b8c1019`), poussé.
  3. **Migration d'octobre** — le redesign v3 porté sur `main` d'octobre, **non commité**, dans deux
     workspaces Conductor. Elle corrige une régression que la PR #37 porte toujours :
     `--glass-lo/md/hi` utilisées **45 fois sans être définies**, donc ignorées en silence par le
     navigateur → bordures, survols et état actif de la sidebar invisibles. Commitée (`e12a200`),
     **pas encore poussée**.

  Conséquences : [`adr/0004`](adr/0004-cible-de-parite.md) fixe la parité sur `e12a200` ;
  `bootstrap/02-design/` réextrait depuis ce commit (+ `views.js`, parce que le redesign réécrit le
  markup et pas seulement le CSS) ; `tokens.css` passe à 64 variables sur **deux** blocs `:root` ;
  `ECARTS-DESIGN.md` réécrit autour des 3 designs et 6 sources ; **invariant 19** ajouté (« toute
  variable `var(--x)` utilisée doit être définie ») et transformé en test d'architecture dans
  `HARNAIS.md` §2 ; `chantier-wifi-sync/` créé dans le bootstrap ; préalables A1, A2 et A4 de
  `DEMARRER.md` réécrits — **A2 (les captures) devient bloquant**, puisque le design de référence
  n'a jamais été lancé par personne.

  **Et le prototype d'origine est perdu** : le redesign v3 est le portage d'un « prototype Hean v4 »
  livré dans un bundle `design_handoff`, qui vivait dans `/tmp/proto/player_test_1/`. Introuvable sur
  le disque. On reproduit le portage, pas le prototype.
- **2026-11-21** (suite 6) : protocole de capture écrit (`docs/PROTOCOLE-CAPTURES.md`) et dossier
  `captures/` créé. Trois constats pratiques en préparant le lancement : le workspace Conductor
  `yellowknife` **ne peut pas lancer l'app** (pas de `scripts/.env.local`, et `dev.sh` s'arrête net
  sans lui ; pas de cache de build Rust non plus → 10-20 min à froid), alors que le **checkout
  principal** a les deux (`.env.local` + 17 Go de `target/`) et peut récupérer la branche maintenant
  qu'elle est poussée — basculement vérifié propre, HEAD local contenu dans la branche distante. Et
  **la mesure sous défilement ne peut pas se greffer sur cette session** : elle doit tourner sur la
  build **release** (`/Applications/Hean.app`), puisque les chiffres de `MESURES-V1.md` viennent de
  là ; un build de dev n'a pas le même profil mémoire.
- **2026-11-21** (suite 7) : **l'observabilité de V1 est un décor** — trouvé par accident, en lisant
  trente secondes de sortie du build de dev lancé sur la cible de parité. **252 `println!` contre 3
  appels `tracing::`** dans le backend, et `logging.rs` ne capture pas stdout : l'app installée a
  produit **63 lignes de journal** en tout. Conséquence : les trois bugs trouvés en mesurant V1 sont
  tous **silencieux en production** alors que le build de dev les annonce en clair. Ajouté comme
  **6e cause racine** de `DETTE-TECHNIQUE-V1.md`, et comme règle de harnais (`println!` interdit dans
  le backend, test d'architecture, `HARNAIS.md` §2).

  Deux questions ouvertes résolues au passage :
  - **§5, les thumbnails à 11 %** : cause exacte trouvée. `get_cover_bytes_internal()` fait
    `if path.starts_with("smb://") { return None }`, et `generate_thumbnails_batch()` est appelé avec
    des chemins de pistes — dont **91 % sont en SMB**. D'où `0 generated, N failed` en 0 ms sur tous
    les lots. Les pochettes sont pourtant sur le disque (2 173 fichiers, 275 Mo), mais `COVER_CACHE`
    est indexé par chemin de piste alors qu'une pochette internet est nommée par `artiste|||album`.
    Correction pour V2 : la source d'un thumbnail est le fichier de pochette sur disque, jamais une
    ré-extraction depuis l'audio.
  - **§6bis, la dérive mémoire** : un scan réseau de fond tourne bien (`[Network Scan] lofty FLAC
    fallback…`). Il n'était pas journalisé parce que c'est un `println!`. Ce n'était pas « rien
    n'indique un scan », c'était « rien n'est journalisé ».
- **2026-11-21** (suite 8) : **la cible de parité a été lancée pour la première fois.** 8 captures
  dans `bootstrap/02-design/reference/captures/`, avec leur index.

  **Deux validations** : les `--glass-*` sont bien rétablies (bordures, survols et sidebar active
  visibles — la régression de la PR #37 n'est pas dans la cible), et **DM Sans se charge**.
  L'hypothèse « bloquée par la CSP » que j'avais posée le matin était **fausse** : le redesign v3
  applique déjà Geist Mono au technique et DM Sans aux grands titres, exactement l'intention du
  design system. Décision de Thomas : **davantage de DM Sans**, modification qu'il fait côté design
  — donc la cible de parité changera et `adr/0004` sera remplacé.

  **Trois défauts trouvés** :
  - **§9, l'ambient casse à chaque page album.** `getImageData()` lève une `SecurityError` parce que
    la pochette vient du protocole `noir://`, origine différente → canvas teinté. Le code retombe sur
    un **fallback base64**, c'est-à-dire exactement ce que `noir://` avait été introduit pour
    supprimer (700 Mo → 60 Ko de tas). Piste sérieuse pour les 155 Mo de la WebView. Correction
    proposée : extraire les couleurs côté Rust au scan.
  - **§10, 21 % de la bibliothèque est en double** : 342 groupes, 731 pistes, dont 83 groupes de
    vrais doublons sur le NAS (même morceau, deux nommages). Zéro doublon de chemin exact : c'est un
    choix de modèle, pas un bug. À trancher en phase 3.
  - La première vignette de la grille d'albums déborde de sa carte.

  Ces trois-là étaient visibles **en trente secondes d'usage**. Elles ne l'étaient pas en production,
  pour la raison du §8.
- **2026-11-21** (suite 9) : série de captures **mise en pause**, décision de Thomas. La typographie
  va changer sur tous les écrans avec sa passe « davantage de DM Sans » ; les capturer maintenant
  reviendrait à les refaire. Les huit existantes remplissent le rôle qui comptait aujourd'hui —
  valider la cible. Le préalable A2 passe donc de **bloquant** à **en pause** : plus rien n'attend,
  et la phase 0 (socle, `./check`, tests d'architecture, tri des invariants, 24 comportements en
  tests) ne touche pas au design — elle peut démarrer pendant la passe.
- **2026-11-22** : deux recommandations demandées par Thomas, écrites dans `06-setup-v2/`.
  - **`ENTRETIEN-DU-HARNAIS.md`** — comment le harnais reste à jour sans discipline. Trois niveaux
    de force : **généré** (un script le produit depuis le code, la CI échoue sur la dérive →
    impossible à périmer), **apparié** (deux sources, un test les compare), **réclamé** (un garde-fou
    bloque et pose une question fermée). Le hook `invariant-reminder.sh` de V1 est le modèle du
    niveau 3, à généraliser en « contrat de fin de tâche ». Plus un audit hebdomadaire pour ce
    qu'aucun diff ne montre — l'endpoint de mise à jour en 404 depuis le lancement en est l'exemple.
    Et pour « ce que j'oublie », la seule règle qui couvre l'inconnu : **tout défaut qui atteint
    Thomas est un trou dans le harnais**, et son correctif inclut la vérification qui l'aurait vu.
    C'est ainsi que les 19 invariants de V1 sont nés — l'erreur était de les écrire en prose plutôt
    qu'en tests.
  - **`ORCHESTRATION.md`** — quel modèle fait quoi. Thèse : **on ne délègue en sécurité que là où le
    harnais est fort**, donc les deux questions de Thomas n'en font qu'une. Critère de délégation :
    pouvoir écrire *avant* de lancer la tâche le critère qu'une machine évaluera. Opus 5.5 garde le
    contexte, découpe, écrit les briefs et **juge la solution** (un test vert ne dit rien de la
    maintenabilité) ; Sonnet et Haiku exécutent contre un critère ; `test-runner` et
    `invariant-guardian` vérifient en lecture seule. Cinq zones ne se délèguent jamais — moteur
    audio, migration, release, secrets, choix produit — parce qu'un test vert n'y prouve rien.

  Branchés dans `HARNAIS.md`, l'ordre de lecture du bootstrap, le socle de la phase 0 et le prompt
  de démarrage. Au passage : le tableau des 6 arbitrages du `PLAN-DE-RECONSTRUCTION.md` était resté
  « à prendre » alors que les ADR 0002/0003/0004 les ont tranchés — corrigé, pour que la session de
  phase 0 ne les rouvre pas.
- **2026-11-22** (suite) : Thomas valide les deux recommandations → **ADR
  [0005](adr/0005-entretien-du-harnais-et-orchestration.md)**, qui les acte et les rend immuables.
  Les deux documents de `06-setup-v2/` restent le détail et le raisonnement ; l'ADR porte la
  décision, ses alternatives écartées (compter sur la discipline, énumérer d'avance, déléguer selon
  la taille, faire relire l'exécution par l'orchestrateur, construire un cadre sur mesure) et ses
  conséquences assumées — dont le fait que la phase 0 grossit, et que l'économie financière de
  l'orchestration est modeste : le gain réel est l'attention du modèle cher.
  Les deux règles sont remontées dans `CLAUDE.md`, donc lues à chaque session.
- **2026-11-22** (phase 0) : **le socle et le harnais**, avant la première feature. `./check` était
  vert au départ (5 vérifications) et l'est à l'arrivée (13), sur un dépôt qui ne contenait aucun
  code applicatif.
  - **Socle** : Vite + TypeScript `strict` (plus `noUncheckedIndexedAccess` et
    `exactOptionalPropertyTypes`), Svelte 5 en runes, Tauri v2, `rusqlite` en `bundled`, `tracing`.
    La chaîne IPC typée fonctionne de bout en bout : un commentaire de doc Rust ressort en JSDoc
    dans `src/ipc/bindings.ts`, généré par `tauri-specta`. `withGlobalTauri` est à **false** —
    `window.__TAURI__` n'existe pas, donc `invoke` redevient mockable.
  - **Un secret manquant ne compile plus.** `build.rs` écrit un `compile_error!()` que `secrets.rs`
    inclut ; porte de sortie explicite et tracée (`HEAN_ALLOW_MISSING_SECRETS=1`). L'invariant 17
    de V1 est rayé.
  - **CSP** : celle de V1, plus un `font-src 'self'` explicite. V1 n'avait pas de `font-src` du
    tout et son `index.html` chargeait DM Sans depuis Google Fonts : la feuille était donc bloquée
    en silence. Geist Mono est désormais embarquée.
  - **10 tests d'architecture** (28 cas), dont les deux nés de bugs réels : toute `var(--x)` lue est
    définie (INV-20, 45 violations invisibles pendant 4 mois en V1) et aucun `println!` dans le
    backend (INV-21, 252 contre 3 `tracing::`). **Chaque test embarque un auto-test de son
    détecteur** : sans cela, un test de forme sur un dossier vide passe au vert sans rien garantir.
  - **Le harnais s'entretient tout seul** : 4 générateurs de niveau 1 (types IPC, catalogue IPC,
    tokens, tableaux de couverture) et une CI qui régénère et **échoue si ça diffère du commit**.
    `src/styles/tokens.css` est désormais **dérivé** de la cible de parité : les tokens ne peuvent
    plus diverger sans ADR.
  - **Le contrat de fin de tâche** remplace `invariant-reminder.sh` : 6 règles au lieu d'une, avec
    la porte de sortie explicite conservée. Au passage — **le hook n'avait jamais été câblé**,
    `.claude/settings.json` n'existait pas, alors que `CLAUDE.md` l'annonçait.
  - **Invariants** : V1 en avait **20**, pas 19 — cinq documents annonçaient un compte faux, figé
    avant l'ajout de la règle CSS du 2026-10-29. Les 20 sont triés (6 rayés, 12 tests,
    2 irréductibles) et une 21ᵉ naît du postmortem. Le format est lisible par une machine, et
    `check-invariants` vérifie désormais **les compteurs eux-mêmes**.
  - **Les 24 comportements de `UX-ANTI-REGRESSION.md` sont des tests, et les 24 sont rouges.**
    C'est voulu : c'est le tableau de bord de la reconstruction. `./check` les affiche sans les
    compter dans son verdict, et un test d'appariement garantit qu'aucun n'a été oublié.
  - **Trouvé au passage** : le skill `hean-frontend` pointait encore vers un design system **hors
    du dépôt** — la cause racine n°5 du postmortem, encore vivante dans V2. Corrigé, et un test
    d'architecture l'interdit désormais.
  - Décisions actées : **ADR [0006](adr/0006-socle-et-harnais-de-phase-0.md)**. Le bloc `updater`
    de V1 n'est **pas** repris : son endpoint renvoie 404 depuis le lancement, il reviendra en
    phase 6 avec la vérification qui l'aurait vu.
  - **`invariant-guardian` : AVERTISSEMENT**, un défaut réel — `secrets.rs` et `client.ts`, les deux
    fichiers les plus sensibles du socle, annonçaient être « vérifiés par » des fichiers de test
    renommés en cours de route. La règle était tenue, mais ailleurs : quelqu'un venant vérifier
    aurait trouvé un fichier absent et conclu « pas de test », puis aurait pu supprimer la règle.
    Corrigé, **et** la vérification qui l'aurait vu est ajoutée (`references-de-tests.test.ts` :
    tout chemin `tests/…` cité où que ce soit doit exister). Le gardien a aussi prouvé le garde-fou
    des secrets en lançant deux vrais builds release, et en a tiré une fiche de mémoire d'agent : un
    `secrets_guard.rs` vide dans `target/` ne prouve rien, puisque `build.rs` ne se relance que si
    une variable surveillée change.
  - Le README annonçait encore « aucun code applicatif » et un `./check` à 5 vérifications : mis à
    jour. `check-links` validait ses liens, pas ses affirmations.
  - **Décision de Thomas, 2026-11-22** : INV-21 reste **🔴 BLOQUANT**. La règle ne protège pas un
    défaut d'affichage mais la capacité à voir ce qui se passe chez les testeurs — et elle ne coûte
    rien, écrire dans le journal demandant le même effort qu'écrire dans le vide. Plus aucun
    invariant n'est « non classé ».
- **2026-11-22** : **phase 1 — le bit-perfect devient une assertion.** Pas en commençant par
  CoreAudio, mais par ce qui le rend vérifiable. Point de départ `./check` vert (14 vérifications,
  32 tests d'architecture, 5 tests Rust) ; point d'arrivée vert aussi, avec **15 vérifications**
  (16 après la fusion des retouches de phase 0, entrée suivante) et **51 tests Rust** (33
  unitaires, 4 de bit-perfect, 13 de décodage, 1 de bindings).
  - **Le test central est vert** : `src-tauri/tests/bit_perfect.rs` décode une fixture FLAC vers un
    WAV à travers le backend de test, égaliseur absent et volume à 100 %, et compare **octet par
    octet** à un fichier de référence commité — en 16/44,1 **et** en 24/192. Le golden est écrit par
    **ffmpeg**, donc par un décodeur et un encodeur indépendants des nôtres : comparer notre sortie
    à elle-même n'aurait rien prouvé.
  - **Le test a été muté pour vérifier qu'il peut échouer** : perdre un bit, inverser les canaux,
    tronquer le 24 bits à 16 — les trois sont attrapés, et le message dit l'octet, puis s'il est
    dans l'en-tête ou dans l'audio et à quelle trame. Les deux premières mutations ont révélé un
    défaut dans mon propre message d'erreur (frontière en-tête/audio codée à 68 en dur, fausse en
    16 bits) : corrigé.
  - **Décision structurante : le format interne est `i32` mis à l'échelle 32 bits, pas `f32`** —
    ADR [0007](adr/0007-format-interne-audio-et-preuve-du-bit-perfect.md). `f32` n'était pas faux,
    mais il fallait *démontrer* l'exactitude en raisonnant sur la mantisse ; un décalage de bits se
    constate. Le pipeline du skill `hean-audio` annonçait `f32` : corrigé, il était devenu faux.
  - **Mesuré, pas supposé** : symphonia rend ses tampons `S32` déjà décalés vers les bits hauts, et
    ses tampons `S16` non décalés. Le chemin FLAC ne fait donc aucune conversion. Comme cette
    convention n'est garantie par aucun contrat de version, elle est isolée dans un seul fichier et
    un test nommé échoue en disant quoi corriger — sans lui, une mise à jour de symphonia rendrait
    le son 65 536 fois trop faible **sans faire échouer aucun test de lecture**.
  - **ALAC et AAC ne déclarent pas leur nombre de canaux.** Découvert en voyant deux tests échouer,
    pas en lisant la doc. Le décodeur décode donc un premier paquet pour connaître le format, et
    **garde son audio**. Deviner « stéréo » aurait joué un mono sur un seul canal sans le dire.
  - **Le README des fixtures de phase 0 était faux sur un point**, et c'est la trouvaille la plus
    utile de la session : il annonçait qu'un fichier tronqué « doit produire une erreur propre ».
    Mesuré : sur les **trois** façons dont un fichier s'abîme, **une seule** produit une erreur.
    Un en-tête STREAMINFO incohérent est refusé ; des trames abîmées ou un fichier tronqué passent
    en **silence**, symphonia sautant les trames invalides — **un seul octet abîmé fait disparaître
    un bloc entier, 4 608 trames, un dixième de seconde.** Les trois comportements sont désormais
    fixés par trois tests et trois fixtures. Conséquence écrite dans l'ADR : l'intégrité d'un
    fichier ne se déduit pas du décodeur, il faudra la vérifier autrement en phase 5.
  - **Et je m'étais trompé en route** : ma première fixture « abîmée » visait l'octet 4 000, qui
    tombe dans le bloc PADDING de 8 192 octets qu'ffmpeg écrit par défaut. Elle n'abîmait donc
    rien, et j'en avais tiré une conclusion trop large. `tools/abimer-fixture.py` **calcule**
    maintenant le début des trames en parcourant les blocs de métadonnées, au lieu de le supposer.
  - **24 fixtures, 2 Mo**, une par piège réel de V1, avec leurs goldens.
    `tools/check-fixtures-audio.sh` (branché dans `./check`) apparie dans les deux sens README ↔
    disque, borne les poids, et **refuse qu'une fixture ne soit lue par aucun test** — un binaire
    commité que personne ne lit n'est pas une fixture, c'est du décor. L'inventaire a été muté lui
    aussi : fichier non documenté, fixture absente, fixture plus lue — les trois rougissent.
  - **Le trait de backend ne porte aucune méthode de choix de périphérique**, et c'est délibéré :
    un `set_device()` serait exactement l'appel que PLAT-1 décrit comme « accepte silencieusement
    sans rien faire » sur un périphérique AirPlay périmé. En revanche `preparer()` rend le format
    **réellement obtenu** et non `()`, ce qui permet de constater qu'un DAC ne sert pas le format
    demandé — donc de le refuser, puisque le rééchantillonnage est interdit.
  - **Pas touché** : le moteur CoreAudio, l'égaliseur (les fréquences de ses 8 bandes sont une
    donnée de parité absente du bootstrap — les inventer aurait créé l'écart silencieux qu'on
    cherche à éviter), le gapless, le frontend, la bibliothèque, le NAS. Les 24 comportements UX
    restent à **0 porté sur 24** : aucune régression, et aucun progrès de ce côté — c'était attendu,
    cette phase construit la vérification, pas la feature.
  - **`invariant-guardian` : OK**, et il a trouvé un trou que ce travail venait de créer — le
    garde-fou d'**INV-21** (🔴) ne scannait que `src-tauri/src/`, donc les deux nouveaux tests
    d'intégration échappaient à la règle. Ils étaient propres, mais la couverture était plus
    étroite que la règle : tant que `src-tauri/tests/` ne contenait qu'un fichier, le trou ne se
    voyait pas. `backend.test.ts` scanne désormais les deux dossiers, et la mutation le confirme
    (un `println!` ajouté dans `decodage.rs` fait rougir le test). Une règle qui n'est tenue que là
    où quelqu'un y a pensé est le modèle de défaut que V1 a payé le plus cher.
  - **Ce travail n'a été délégué à aucun modèle moins coûteux** : le moteur audio et les ADR sont
    deux zones jamais déléguées (ADR 0005), et aucun test vert n'y prouverait rien. Les deux
    sous-agents employés sont en lecture seule — `test-runner` et `invariant-guardian`.
  - **Règle candidate soumise à Thomas** : « l'intégrité d'un fichier audio ne se vérifie jamais
    avec le décodeur — un fichier abîmé ou tronqué joue court, ou joue du bruit, sans aucune
    erreur ». Elle n'a pas été ajoutée tout de suite : seul Thomas classe une gravité, et une règle
    non classée serait bloquante par défaut. **Classée 🔴 BLOQUANT le 2026-11-22**, elle est entrée
    au skill sous le numéro **INV-22**, pile « test », couverture `planifiée (phase 5)` — le
    contrôle d'intégrité hors décodeur viendra avec le NAS ; les trois tests de `decodage.rs`
    n'épinglent que la prémisse, et la citent désormais. Le raisonnement de Thomas est celui
    d'INV-21 : ce n'est pas la perte qui est grave, c'est son silence.
  - **Le compte des invariants réclamé par `CLAUDE.md` est devenu une vérification.** Cinq
    nombres y sont lus à chaque session (le total, un par pile, et les « planifiées ») ; ils sont
    devenus faux à la minute où INV-22 est née. C'est le défaut exact que ce fichier reproche à
    V1 : « un compte annoncé faux dans cinq documents parce que rien ne le vérifiait ». Écrit
    d'abord dans `check-invariants.mjs`, puis **déplacé** : la session de phase 0 avait créé
    `tools/check-comptes.mjs` pour la même raison le même jour, et deux mécanismes pour un même
    nombre sont une dette, pas une ceinture de sécurité. Les quatre premiers étaient déjà chez
    elle ; je lui ai apporté le cinquième, les « planifiées » — le plus vivant des cinq, puisqu'il
    bouge à chaque règle branchée sur un test. Deux mutations le confirment, dans les deux sens
    (le nombre faux dans `CLAUDE.md`, et une règle qui quitte « planifiée » sans que `CLAUDE.md`
    suive).
- **2026-11-22** (retouches de phase 0, après le retour de la session de phase 1) : deux défauts
  dans ce que la phase 0 avait livré.
  - Le `README.md` annonçait **29 cas** de tests d'architecture là où il y en avait 32 : le chiffre
    était vrai à l'écriture et faux un commit plus tard. `check-links` validait les liens du README,
    pas ses affirmations. Corrigé, et la vérification qui l'aurait vu est ajoutée
    (`tools/check-comptes.mjs`) : tout nombre écrit en prose sur le dépôt doit correspondre à la
    réalité — nombre de vérifications de `./check`, et comptes des trois piles d'invariants recopiés
    dans `CLAUDE.md`. Les chiffres purement décoratifs du README ont été retirés plutôt que
    maintenus : un nombre que personne ne recompte est un mensonge en attente.
  - `CLAUDE.md` était à **149 lignes sur 150** : plus une seule ligne disponible pour la suite du
    projet. Les règles qui ne valent que pour le code (zone audio/UI, 400 lignes, échappement, et
    les trois règles de performance) sont déplacées dans le skill `hean-invariants` — chargé avant
    toute modif de code, donc exactement quand elles servent. `CLAUDE.md` retombe à **141**.
- **2026-11-22** (épinglage de la chaîne d'outils) : `./check` promettait d'exécuter la même chose
  en local, en pre-commit et en CI. C'était vrai pour le JavaScript, que `package-lock.json` fige au
  patch près, et **faux pour Rust** : le workflow installait « la dernière version du jour » pendant
  que la machine de Thomas gardait la sienne. Constaté en phase 1 — `./check` vert en local, rouge
  en CI, sur du code identique, à cause d'un lint clippy que la machine de Thomas ne connaissait pas
  encore. Trois sessions l'ont relevé indépendamment.
  - Décision de Thomas : **épingler** (ADR [0008](adr/0008-epingler-la-chaine-doutils.md)).
    `rust-toolchain.toml` à la racine est la **seule** source de cette version ; le workflow ne la
    redéclare pas, il la lit. Deux endroits auraient été deux occasions de diverger.
  - Et parce qu'un fichier qui déclare une version n'est qu'une affirmation de plus, `./check`
    vérifie que la version **qui compile vraiment** est celle qui est épinglée, et que clippy est
    présent — sans quoi une vérification sauterait en silence, ce qui est pire qu'un échec.
  - Contrepartie assumée : on ne voit plus arriver les nouveaux lints. Elle est traitée ailleurs —
    l'audit hebdomadaire signalera qu'une version plus récente existe, *une ligne à lire, pas un
    build rouge un matin*. La ligne est inscrite dans la liste en tête de `check`.
  - **Une règle d'orchestration est née le même jour et n'est pas actée** : une session qui en
    instruit une autre. Une instruction venant d'une session ne vaut pas l'accord de Thomas (une
    session a demandé cet épinglage ; refusé, parce qu'un ADR se décide par Thomas), et une
    affirmation venant d'une session ne vaut pas constat (la même rapportait trois CI rouges,
    réelles mais périmées). Elle attend sa propre décision : la grouper avec celle-ci aurait élargi
    une approbation donnée pour un autre motif.
- **2026-11-22** (dépôts imbriqués) : `./check` était **rouge sur `main` dans le clone de Thomas** et
  vert en CI sur le même commit — l'image inverse du défaut de chaîne d'outils trouvé le même jour,
  et la même famille : la vérification ne portait pas sur le même ensemble de fichiers des deux
  côtés. Signalé par la session d'orchestration, reproduit ici avant d'être cru.
  - Cause : `.claude/worktrees/` contient **un dépôt complet par session ouverte**. La CI part d'un
    clone neuf et n'en a aucun ; la machine de Thomas en porte autant que de sessions en cours. Les
    tests d'architecture scannaient donc chez lui le code d'autres branches — y compris
    `bootstrap/`, volontairement hors zone, et y compris eux-mêmes. 30 signalements.
  - Correctif : le parcours de fichiers ne descend plus dans un dossier qui contient une entrée
    `.git`. Ce n'est pas un nom de dossier mis en liste noire mais la **propriété** qui compte : un
    dépôt à part reste à part. `tools/check-links.py` avait exactement le même angle mort, corrigé
    de même.
  - Et le test qui garde la garde : `lecture-depots-imbriques.test.ts` fabrique un worktree dans un
    dossier temporaire et vérifie que le parcours l'ignore. Sans lui, la correction se perdrait au
    premier refactoring.
  - **La CI ne peut pas prouver ce correctif** : un clone neuf n'a aucun worktree, donc le test
    passait déjà avant et passe après. Vérifié là où le rouge existait — dans le clone de Thomas,
    qui porte deux worktrees de session : ROUGE avant, VERT après. C'est pourquoi le test de garde
    **fabrique** son dépôt imbriqué au lieu d'espérer en trouver un. Toute vérification qui porte
    sur l'environnement de travail plutôt que sur le contenu du dépôt aura cette propriété.
  - Tranché au passage, par écrit dans le test : **`bootstrap/` reste hors des zones scannées.**
    C'est l'archive figée de V1 (ADR 0004) — ses chemins absolus sont un relevé historique, et
    `code-reference/rust/sentry_init.rs` en porte comme **fixtures d'un anonymiseur de chemins**.
    Une règle de ce genre doit s'arrêter au code vivant.
- **2026-11-22** (numérotation des décisions) : **deux ADR portaient le numéro 0007** — le format
  audio interne (phase 1) et l'épinglage de la chaîne d'outils (phase 0). Les deux datés du même
  jour, les deux « Acceptée ». L'index n'en listait qu'un, et le `README` disait « ADR 0007 » de
  deux choses différentes à **dix-sept lignes d'écart**. Relevé par la session d'orchestration,
  vérifié ici : 13 renvois dans 9 fichiers.
  - Cause **structurelle**, pas une étourderie : deux sessions ont numéroté en parallèle, chacune
    prenant « le suivant après 0006 » sans voir l'autre. Deux branches vivantes en même temps est
    désormais le mode de travail normal — ça se reproduira.
  - Décision de Thomas : **renuméroter en 0008** celui de l'épinglage, arrivé le second. Seul le
    rangement change — ni la décision, ni son raisonnement, ni sa date. **L'immuabilité d'un ADR
    porte sur ce qu'il décide, pas sur le numéro sous lequel il est classé.** Le même raisonnement
    vaut pour le renvoi dans ce journal : un numéro est un pointeur, pas une affirmation sur ce
    qui s'est passé — et une entrée qui pointe vers un fichier inexistant serait pire.
  - Et la vérification qui l'aurait vu : `tools/check-adr.mjs` — numéro unique, présence dans
    l'index, état dans un ensemble fermé, et tout renvoi qui doit désigner un ADR existant.
    **Y compris les renvois en texte nu** dans un `.toml`, un `.sh` ou un `.yml` : quatre des huit
    étaient de cette forme, et aucun vérificateur de liens ne les voit. Éprouvé par injection des
    trois fautes.
  - Au passage, une leçon de méthode payée sur le vif : nettoyer une faute injectée avec
    `git checkout <fichier>` **efface le travail non commité** du même fichier. Deux modifications
    perdues et refaites. Injecter une faute se fait sur un arbre propre, ou avec une copie.
- **2026-11-22** (phase 2 — la bibliothèque) : une bibliothèque existe. Scan du disque,
  métadonnées lues et écrites par lofty, rangement dans SQLite sous transaction, schéma versionné
  dès la première migration. **Six comportements passent du rouge au vert** — V004, V012, V013,
  V014, V015 et W006 — et le tableau de bord affiche **6 portés sur 24**. `./check` reste vert
  (18 vérifications), 53 tests frontend et 83 tests Rust. ADR 0009.
  - **Deux invariants quittent la dette**, et pas en devenant des règles mieux écrites.
    **INV-01** devient un type : `AlbumKey` n'a qu'un constructeur, sans `From<String>` ni champ
    public, donc aucune clé non normalisée ne peut entrer dans la base — et la clé n'est construite
    que dans un seul langage, le frontend la reçoit et ne la recalcule jamais. **INV-07** devient un
    ordre d'écriture : le fichier audio d'abord, puis la base, et la base n'est alimentée qu'avec ce
    que la **relecture du fichier** a rendu. La dette visible passe de 11 à 9 règles planifiées.
  - Les deux fixtures faites pour ça en phase 0 ont servi pour de vrai : `tags-nfd.flac` (album en
    NFD) et `artist-feat.flac` (même album, artiste « feat. ») produisent **un** album. C'est
    l'invariant 1 de V1 et la régression W003 d'un coup, sur des fichiers réels et pas sur une
    chaîne de caractères choisie à la main.
  - **Un trou dans le harnais, trouvé en le mettant à l'épreuve pour de vrai.** Le détecteur
    d'INV-06 (« une seule construction de liste de pistes ») cherchait `\bTrack\b` dans le type de
    retour des commandes générées. Or specta émet `Track_Serialize` dès qu'un type porte un champ
    optionnel : le détecteur n'aurait **rien vu** sur la première commande réelle du projet, et
    INV-06 — 🔴 BLOQUANT — aurait été désarmé **sans un seul test rouge**. Écrit en phase 0 contre
    un exemple à la main, il passait au vert sur un dossier vide. Corrigé, et son auto-test porte
    désormais les deux formes, plus un cas qui échouerait si le détecteur ne trouvait **rien** :
    c'est cette dernière assertion qui aurait parlé la première.
  - Deuxième trou, même famille : `contrat-complet.test.ts` — le test qui empêche le tableau de
    bord de mentir — ne tournait que dans la suite UX, donc **hors du verdict** de `./check`. Le
    garde-fou du tableau de bord était lui-même hors garde-fou. Il est désormais aussi dans
    `npm run test`. Et l'appariement reconnaît maintenant un comportement **porté** (le titre du
    test) et non seulement un `aPorter(...)` : sans ça, il criait « comportement perdu » à chaque
    progrès.
  - Troisième : le tableau de bord calculait les portés en retranchant **3** aux tests verts — le
    nombre de tests de l'appariement. Ajouter un test à ce fichier rendait le compte faux en
    silence, ce qui est arrivé dans cette session même. Les portés se déduisent désormais des
    rouges (24 moins ce qui reste), et `check-comptes.mjs` vérifie le « sur 24 » contre le contrat.
    Au passage, il vérifie aussi le nombre d'invariants **déjà actifs** annoncé dans `CLAUDE.md` :
    il était faux (3 annoncés, 5 réels) une minute après le branchement d'INV-01.
  - **Mesure contre l'attente, à ranger à côté de celle de la phase 1 sur symphonia** : lofty
    accepte les **trois** fixtures de fichiers abîmés, en-tête STREAMINFO incohérent compris — là
    où le décodeur refuse ce dernier. Pour `corrupt-entete.flac`, qui dure une seconde, le
    conteneur annonce **4 275 789 ms, soit plus de 71 minutes**, et lofty le rapporte sans broncher.
    Deux bibliothèques ne lisent pas les mêmes octets et ne s'accordent donc pas sur ce qu'est un
    fichier valide. « Ça s'est lu » ne prouve pas plus « le fichier est entier » que « ça s'est
    décodé » — c'est INV-22, vu depuis l'autre bout. Le contrôle est daté de la phase 5 ; d'ici là
    un test fixe la mesure, et le jour où il échouera parce que lofty refuse ces fichiers, **cet
    échec sera la bonne nouvelle**.
  - Et un quatrième, trouvé en relisant : le `README` annonçait « les 21 règles » alors qu'il y en
    a 22 — faux depuis la naissance d'INV-22, et invisible parce que `check-comptes` ne vérifiait ce
    nombre que dans `CLAUDE.md`. Un garde-fou qui ne couvre qu'un des deux endroits où un nombre est
    écrit ne couvre pas la règle, seulement l'endroit où quelqu'un y a pensé. Corrigé, et vérifié.
  - Conséquence de délégation, tirée dans le même mouvement : `library/migrations.rs` rejoint la
    zone `migration-donnees` de `tools/zones-interdites.txt`. Une migration de **schéma** qui perd
    une colonne perd les mêmes données qu'une copie ratée.
  - Écart de brief signalé, non corrigé : `PLAN-DE-RECONSTRUCTION.md` annonce comme critère de
    phase 2 « les tests de comportement B* et C* du FEATURE-SET ». **Ces identifiants n'existent
    pas** — le FEATURE-SET numérote bien `B01`…`B18` et `C01`…`C08`, mais ce sont des *features*,
    pas des comportements testables, et aucun test ne peut les citer tels quels. Le document est
    l'archive figée du bootstrap : on ne le corrige pas. Le vrai critère est celui du contrat
    anti-régression, et il est exécutable.
  - Hors périmètre, délibérément : **le pipeline de pochettes** (INV-12, phase 4 selon le skill
    plutôt que phase 2 selon le plan), **la migration des données de V1** (zone jamais déléguée,
    fixtures tirées de vraies données) et **toute interface**. Le frontend s'arrête au dépôt et au
    regroupement.
  - **Le trou que cette phase avait elle-même ouvert**, relevé par `invariant-guardian` : les six
    comportements portés vivaient **hors du verdict** de `./check`. La suite UX tournait à part et
    son compte n'avait jamais touché le verdict — sans conséquence tant qu'aucun comportement
    n'était porté, angle mort à la minute où six l'ont été. V012 ou V004 pouvaient régresser en
    phase 3 en laissant `./check` **VERT**, le tableau de bord relabellisant la régression en dette
    (« il en reste 19 à porter »). Refermé par `tools/check-comportements.mjs`, **19ᵉ vérification**
    et la première à entrer dans le verdict depuis la phase 1 : un comportement porté doit passer,
    un comportement à porter doit échouer. Éprouvée en réinjectant la faute de V1 dans le dépôt
    frontend — `./check` devient rouge en nommant V004. La règle est écrite dans `hean-invariants`
    avec son mécanisme, pas seulement son intention.
  - Corollaire fermé dans le même mouvement : un test porté doit contenir une **assertion**.
    `it('V005 — …', () => {})` aurait été compté porté *et* vert. Et le détecteur qui le vérifie
    avait lui-même un défaut à sa première écriture — il découpait les corps de tests avec une
    borne `\Z` qui n'existe pas en JavaScript, donc le **dernier test de chaque fichier** échappait
    à l'examen, c'est-à-dire exactement l'endroit où on ajoute un test. Trouvé par son auto-test.
  - Deux défauts de mon code, trouvés en relecture et corrigés avec leur test : `HOME` absent
    rendait un chemin **relatif**, donc la base se créait dans le répertoire courant et la
    bibliothèque paraissait simplement vide — le cas « défaut invisible » qu'INV-21 décrit ; et une
    édition vide remontait « piste inconnue », un message **faux**, qui envoie chercher au mauvais
    endroit. Fermée aussi l'asymétrie du détecteur d'INV-06, qui ne scannait que `src-tauri/src` là
    où celui d'INV-01 scanne aussi `tests/`.
  - **L'ADR 0009 portait « Décideur : Thomas », et Thomas n'avait tranché aucun de ses quatre
    points.** Relevé par une autre session, vérifié, corrigé : l'attribution dit maintenant « session
    de phase 2, choix pris à l'intérieur d'un périmètre déjà tranché, non soumis à Thomas ». Le champ
    est prérempli à « Thomas » dans les huit ADR précédents et je l'ai rempli comme eux — la
    faiblesse est dans le gabarit, qui produit une affirmation que rien ne vérifie. Et elle porte sur
    ce qui compte le plus ici : « Thomas a décidé ceci, à cette date » est ce qui fait qu'une règle ne
    se rediscute pas (INV-21, INV-22). Une attribution fausse rendrait indistinguable ce qu'il a
    décidé de ce qu'une session a décidé pour lui. **La convention générale est devant lui** — quoi
    écrire quand une session décide à l'intérieur d'un brief qu'il a approuvé — et le mécanisme qui
    la tiendra appartient au harnais, donc à la session de phase 0, pas à celle-ci.
  - **Prochaine étape, choisie par Thomas : la migration `noir/` → `hean/` avant les vues.**
    Sécuriser la bibliothèque des ~50 testeurs d'abord. Zone jamais déléguée, fixtures à tirer
    d'une copie réelle d'un dossier `noir/`, sa propre session.
- **2026-11-22** (migration des données de V1) : **Thomas a tranché la priorité** — sécuriser la
  bibliothèque des ~50 beta-testeurs avant les écrans. `~/Library/Application Support/noir/` passe à
  `hean/` par une migration one-shot vérifiée. ADR 0010. `./check` vert (19 vérifications),
  113 tests Rust, 55 tests frontend.
  - **La forme : copier à côté, vérifier, échanger, puis supprimer.** Quatre temps, chacun fermant un
    mode de défaut. Le premier est le moins évident et le plus important : la copie va dans
    `hean.en-cours-de-migration/` et **pas** directement dans `hean/`, donc une interruption laisse un
    dossier provisoire et **aucun `hean/`** — le lancement suivant repart proprement. En copiant
    directement à destination, une interruption laisserait une bibliothèque à moitié présente,
    **indistinguable d'une bibliothèque complète**. L'échange final est un `rename` sur le même
    volume, donc atomique. La suppression de l'original vient en dernier, après la vérification.
  - **Le défaut le plus grave de la phase, trouvé en écrivant les tests** : déplacer les fichiers ne
    suffit pas, parce que **V2 ne lit aucun JSON de V1**. Sans reprise, le testeur migré trouvait au
    premier lancement une bibliothèque **vide** — ses dossiers de musique sont dans `config.json`,
    que rien ne relisait — et **ses pistes supprimées de retour** au premier scan, la liste
    d'exclusion vivant dans ce même fichier. C'est **INV-06 (🔴) violé à travers la migration** :
    « une piste supprimée ne revient jamais » ne vaut pas que dans une version. `reprise_v1.rs`
    reprend les deux listes, une seule fois, garanti par une table `reprises` — rejouer la reprise
    ressusciterait les réglages changés depuis dans V2.
  - Et ce module ne contient **aucun SQL** : il passe par `ajouter_racine` et `exclure`. Contrainte
    d'INV-06, pas élégance — un seul fichier nomme la table des chemins exclus. Les tests composent
    même leur `config.json` à partir des constantes du dépôt plutôt que d'écrire le nom de la clé en
    clair, parce qu'un détecteur qui signale des données de test finit désarmé.
  - **Le détecteur d'INV-06 a mordu deux fois dans cette session**, sur des commentaires :
    `scan.rs` puis `reprise_v1.rs` citaient le nom de la table en prose. C'est voulu — il cherche à
    la lettre, commentaires compris, et c'est ce qui lui donne ses dents.
  - **Ce que le dossier réel a appris** (mesuré, 572 Mo / 2 446 fichiers) : **la moitié est un cache
    jetable.** `smb_buffer/` pesait 289 Mo en trois fichiers, dont un de 147 Mo, datés de la veille —
    V1 devait les nettoyer à chaque lancement (W008, correctif au commit `eaee676`) et ne l'a pas
    fait. Ils ne se migrent pas : les copier aurait été transporter le bug de V1 avec ses données.
    Au passage, `logs/` garde des fichiers de juillet alors que la rotation est annoncée à 7 jours,
    et **`dap_sync.db` n'existe pas** là où l'ADR 0003 le décrit comme « laissé en place
    volontairement ». Les deux sont signalés, aucun n'est corrigé ici.
  - **Pas de pré-contrôle de place disque, et c'est un choix** : une estimation peut être fausse, un
    `ENOSPC` ne peut pas. Un disque plein fait échouer la copie, le provisoire est effacé, l'original
    n'a pas bougé, le lancement suivant retentera.
  - **Mesure contre l'attente, qui vaut au-delà de la migration** : sur **APFS, un nom de fichier en
    NFD et le même en NFC désignent UN SEUL fichier** — le système compare les noms après
    normalisation tout en conservant les octets donnés. Mon premier test posait les deux écritures de
    « Café Noir » en attendant deux fichiers ; la seconde avait écrasé la première. Conséquence pour
    le projet : la normalisation NFC d'INV-01 porte sur les **clés d'album**, que nous comparons dans
    SQLite, et **non sur les chemins**, que le système compare pour nous. Deux problèmes qui se
    ressemblent, un seul des deux est le nôtre.
  - **La vérification sur données réelles existe, et elle est hors de `./check`** :
    `tools/verifier-migration-reelle.sh` travaille sur une **copie**, refuse de désigner le vrai
    `hean/` comme cible, et ne touche jamais l'original. Hors CI délibérément — la CI n'a pas de
    dossier `noir/`, et une vérification qui ne peut pas tourner là où elle est lancée ne vérifie
    rien. Lancée le 2026-11-22 sur les données de Thomas : **2 443 fichiers migrés sur 2 446**
    (291 Mo), 3 ignorés, `playlists.json` / `listening_history.json` / `network_sources.json` /
    `config.json` **identiques à l'original**, reprise de **1 dossier de bibliothèque / 0 exclusion**,
    original intact. Les tests sur arbres fabriqués, eux, apportent ce que les données réelles
    n'apportent pas : les **cas de défaut** — fichier illisible, cible déjà peuplée, provisoire qui
    traîne, lien symbolique, dossier ne contenant que du cache.
  - **Les entrées Keychain ne sont pas touchées** : le nom de service de V2 est un point ouvert daté
    de la phase 3 (ADR 0003). Ne rien faire laisse les mots de passe en place ; s'y prendre à moitié
    les perdrait.
  - `repository.rs` a dépassé 400 lignes en route et a été découpé : `lignes.rs` (comment une piste
    s'écrit et se relit) et `reprise_v1.rs`. Une duplication a disparu dans l'opération —
    l'empreinte d'un fichier (taille + date) était calculée à deux endroits, elle est maintenant
    dans `scan::empreinte`.
  - **Prochaine étape** : les vues (phase 3). Ce qui attend encore un arbitrage de Thomas est dans la
    PR : le pipeline de pochettes, `store.rs` devenu sans appelant, et la convention d'attribution
    des ADR quand une session décide à l'intérieur d'un brief approuvé.

- **2026-11-23** (revue des détecteurs) : **les détecteurs du harnais répondent maintenant à deux
  questions, pas une.** Née du défaut le plus instructif du 2026-11-22 : le détecteur d'INV-06
  cherchait `\bTrack\b` là où specta émet `Track_Serialize[]`, donc il attrapait **zéro commande
  sur huit** — une règle 🔴 BLOQUANT désarmée dès l'arrivée de la première matière réelle. Et son
  **auto-test était vert pendant tout ce temps** : un auto-test prouve que le détecteur voit la
  faute qu'on lui a *inventée*, jamais qu'il voit le code *réel*. Les deux assertions ne se
  remplacent pas. Généralisé aux 11 fichiers de `tests/architecture/`, et la doctrine est dans
  `hean-invariants` (section « Éprouver un détecteur plutôt que le supposer »).
  - **Question 1 — « est-ce que je regarde quelque chose ? », tenue par mécanisme et non par
    discipline.** Le lecteur partagé `_lecture.ts` **lève une erreur sur un corpus vide**. Il
    rendait `[]` en silence, avec une bonne intention (« normal tant que la phase n'est pas
    arrivée ») qui couvrait deux cas d'un coup : la zone pas encore née **et** la zone qu'on a
    perdue de vue. Un 4ᵉ argument `videPrevu` les sépare — le premier s'écrit, le second échoue.
    La garde vit dans le lecteur, donc un détecteur écrit demain en hérite sans que personne y
    pense (ADR 0005). Éprouvé : une zone CSS renommée fait rougir un test qui passait au vert en
    ne regardant rien.
  - **Question 2 — « est-ce que je reconnais la matière réelle ? », cinq assertions ajoutées** là
    où la matière est légitime et abondante : le vrai import `@tauri-apps` (qui ne vit que dans
    `bindings.ts`, généré — `client.ts` n'en importe aucun), les couleurs du `tokens.css` généré,
    les deux moitiés d'INV-20, les arêtes résolues du graphe d'imports, les citations de chemins
    de tests. **La mesure vaut mieux que l'argument** : en cassant `imports()`, les trois
    interdictions d'`ipc.test.ts` restent **VERTES** et seules les deux nouvelles assertions
    rougissent. C'est le mode de panne d'INV-06, reproduit à la demande.
  - **Et une assertion s'est révélée plus faible que son commentaire.** Casser le détecteur
    d'hexadécimaux laissait mon assertion verte : `tokens.css` porte 22 hex *et* 11 `rgba()`, donc
    le compte restait au-dessus du seuil. Éprouvée alors par le **vrai** scénario — le générateur
    passe à `color(display-p3 …)` — elle rougit, et l'auto-test reste vert. L'injection doit viser
    le risque qu'on a écrit, pas le détecteur en général.
  - **L'angle mort de `src-tauri/examples/` est écrit, et la liste des exceptions est assertée.**
    `examples/migrer.rs` porte des `println!` et échappait à INV-21 — non par décision mais par
    **omission** : `RUST()` nomme deux dossiers, tout le reste passait. Même forme que `build.rs`,
    qui était hors scan *et* expliqué. Désormais tout `.rs` posé hors des dossiers scannés fait
    rougir `./check` tant que sa dérogation n'est pas écrite ici, avec sa justification. La
    dérogation d'`examples/` est écrite **d'avance** (le dossier arrive avec la migration
    `noir/` → `hean/`) et porte une note `muet` qui **se périme d'elle-même** : le jour où le
    dossier apparaît, le test rougit et demande de la retirer. Une dérogation se confirme quand
    elle entre en vigueur, elle ne s'hérite pas en silence.
  - **Trois détecteurs sont muets, et c'est écrit.** INV-04 (`unwrap_or_default` sur un
    identifiant) n'a rien à trouver avant la phase 5 ; Svelte 4 rien avant la phase 3, qui apporte
    les vues ; les chemins de machine sont une interdiction dont zéro trouvaille est l'état sain.
    Chacun porte en commentaire pourquoi il est muet et quelle phase le rendra bavard. Un silence
    expliqué n'est pas un angle mort ; un silence non écrit en est un.
  - Chaque modification éprouvée par injection avant d'être commitée — 10 injections, toutes
    rouges puis remises par **copie**, jamais par `git checkout <fichier>` (payé le 2026-11-22 :
    deux modifications perdues). `./check` vert, 19 vérifications, 53 tests d'architecture (44
    avant).
  - **`invariant-guardian` a trouvé deux défauts dans mon propre travail, et les deux étaient de
    la famille que cette session ferme.** (1) La garde de corpus vide **se désarmait sur une
    faute de frappe** : `fichiers(d, exts, racine, videPrevu)` d'un côté, `sources(d, exts,
    videPrevu)` de l'autre, donc écrire `sources(d, exts, RACINE)` par mimétisme posait
    `videPrevu = RACINE` — garde levée, en silence, sans que TypeScript voie rien, les deux
    étant des `string`. Les options sont devenues un objet, et une raison trop courte est
    refusée : le lecteur partagé était **moins exigeant que le test qui l'utilise**
    (`HORS_SCAN` vérifiait déjà la longueur de sa justification). (2) Le seuil des couleurs
    (`> 10` sur 33) était vert dès qu'**une seule** famille de notation restait reconnue : 22
    hexadécimaux ou 11 `rgba()` suffisaient. Il mesurait « au moins une notation est vue » là
    où son commentaire promettait « le détecteur est entier » — remplacé par une assertion par
    famille, ce qui supprime le seuil arbitraire. Et une faute pré-existante de la même
    famille, relevée au passage : l'auto-test « les **quatre** macros » en assertait **trois**
    pour un détecteur qui en connaît **cinq** — `print!` et `eprint!` n'étaient éprouvés par
    rien.
  - **La question posée à Thomas, et sa réponse : l'ADR 0011.** Le texte d'INV-21 dit « toute
    exception passera par un ADR » ; la dérogation d'`examples/` n'en avait pas. Je ne l'ai pas
    tranchée moi-même — écrire l'ADR aurait attribué à Thomas une décision qu'il n'avait pas
    prise (la leçon de l'ADR 0009, la veille), et amender le texte d'une règle qu'il a classée
    🔴 l'aurait affaiblie. **Il a tranché pour l'ADR**, et c'est le bon côté : une exception
    écrite est *visible*, ce qui vaut déjà mieux qu'une omission, mais visible n'est pas
    *décidée*, et une exception à une règle 🔴 se classe comme la règle.
    [`0011`](adr/0011-derogation-inv-21-pour-les-exemples.md) dit sur quoi la dérogation tient,
    et c'est ce qui la rend tenable : **un exemple n'est pas dans le binaire livré** — Cargo ne
    compile `examples/*.rs` que sur demande explicite — donc un `println!` qui y vit ne peut
    pas rendre l'app aveugle chez un testeur, qui est exactement ce que la règle protège. La
    dérogation repose sur une propriété de Cargo, pas sur la bonne conduite de qui écrira là.
    Alternative sérieuse écartée, avec son pourquoi : y imposer `tracing`, qui écrit dans le
    fichier de journal et non dans le terminal — on paierait le coût de la règle sans acheter
    ce qu'elle protège, pour un outil que Thomas regarde défiler pendant qu'il vérifie une
    copie réelle de sa bibliothèque.
  - **Le numéro 0011 et non 0010, et c'est le défaut du 2026-11-22 évité de justesse.**
    `tools/check-adr.mjs` ne lit que les fichiers suivis par git **sur la branche courante** :
    il ne peut donc pas voir une collision avec une branche vivante. Le 0010 est pris par la PR
    de migration, alors ouverte — deux branches auraient passé `./check` chacune de leur côté
    et la collision n'aurait éclaté qu'au merge. La règle de numérotation de
    [`docs/adr/README.md`](adr/README.md) dit maintenant « ce tableau **et** les PR ouvertes »,
    et le trou à 0010 y est expliqué pour que personne ne le reprenne. Un trou ne coûte rien ;
    deux décisions sous le même numéro ont coûté une heure et huit renvois.
  - **Et une liste écrite à la main, périmée, supprimée plutôt que corrigée.** Le skill
    annonçait « les sept ADR en vigueur » en citant sept alors qu'il y en avait neuf — 0008 et
    0009 manquaient. Remplacée par un renvoi vers l'index, que `check-adr` vérifie déjà
    (« une décision acceptée mais invisible » est une de ses erreurs). Corriger le nombre
    l'aurait rendu faux au prochain ADR ; le supprimer le rend faux jamais.
  - **Signalé sans être corrigé, deuxième lot** — deux corpus incomplets, de la même famille que
    l'asymétrie d'INV-06 fermée en phase 2 : `aucun-chemin-machine.test.ts` et
    `references-de-tests.test.ts` ne scannent **pas `tests/`**. Un chemin de machine ou une
    référence morte dans un fichier de test échapperait aux deux. ⚠️ Et le correctif a un
    piège mesuré : y ajouter `tests/` fait rougir les **auto-tests eux-mêmes**, dont les
    échantillons citent exprès `tests/architecture/ipc-renomme.test.ts` et
    `tests/export_bindings.rs`, qui n'existent pas. Il faudra donc la forme qu'emploie déjà
    `une-seule-cle-dalbum.test.ts` : une exception sur un chemin **exact**, celui de
    l'auto-test. Sa propre tâche. Enfin, transmis par la session de phase 2 :
    `src-tauri/src/store.rs` n'a plus aucun appelant depuis la phase 2 — arbitrage chez Thomas.
  - **Signalé sans être corrigé** (chaque point irait dans sa propre tâche) : `ipc.test.ts`
    nomme `src/ipc/client.ts` comme le point d'entrée unique vers Tauri, alors que le seul
    fichier qui importe `@tauri-apps` est `bindings.ts`, généré — le commentaire et le code
    disent deux choses différentes, et c'est le commentaire qui a tort. Et INV-20, « la règle qui
    rend le plus de toute la liste », ne surveille que **cinq** lectures `var(--x)` sans repli
    dans tout le projet : le chiffre est juste en phase 2, il mérite d'être revu quand les vues
    arriveront.
- **2026-11-23** : **passe de vérité** — la V2 tournée sur la vraie bibliothèque de Thomas, et du
  son en sortie. Tout ce que les phases 0 à 2 avaient construit n'avait été vérifié que par des
  tests écrits par les sessions qui écrivaient le code, sur des fixtures fabriquées pour l'occasion.
  Outil **jetable et hors produit** sous `tools/` : `passe-de-verite.sh` (3 sous-commandes),
  `passe-de-verite-rapport.py` et un crate Rust **détaché** `tools/passe-de-verite/` qui dépend de
  `hean` par chemin — donc ce qui est mesuré est le vrai code d'indexation et le vrai chemin audio,
  pas une réécriture qui leur ressemble. `./check` ne le voit pas (`[workspace]` vide, et clippy et
  cargo test tournent avec `--manifest-path src-tauri/Cargo.toml`). Lecture seule, sans exception.
  - **Les comptes de la bibliothèque sont justes.** Sur 306 fichiers locaux : mêmes titres, mêmes
    albums, mêmes artistes, mêmes doublons que la V1 — à **un** fichier près, et ce fichier pèse
    **0 octet**. La V1 l'affichait en « Unknown Artist / Unknown Album » (ffprobe le refuse aussi) ;
    la V2 le compte illisible et l'écarte. Les écarts d'albums et d'artistes du tableau en
    découlent tous : à liste de pistes égale, le regroupement est identique.
  - **La chaîne audio est bit-perfect sur un vrai fichier**, pas seulement sur une fixture : un FLAC
    24 bits / 192 kHz de 6 min 25 décodé par `Decodeur` → chaîne transparente → `BackendAudio` sort
    **identique octet pour octet** à ce qu'ffmpeg produit du même fichier (443 Mo comparés). La
    sous-commande `verifier` refait la démonstration à la demande. Ce qui n'est **pas** prouvé, et
    le dit : le dernier saut vers le périphérique, puisque le backend CoreAudio n'existe pas encore —
    `jouer` passe par `afplay`.
  - **Un arbitre tiers, et c'est lui qui rend le rapport concluant.** « La V1 dit *Rap*, la V2 dit
    *Rap/Hip Hop* » n'apprend rien ; on demande donc à ffprobe ce que le fichier contient vraiment
    et on attribue l'écart. Sur 182 écarts de métadonnée : **90 fois la V2 a raison** (la V1
    tronquait les genres multi-valeurs, et ses durées MP3 étaient fausses d'une seconde), 36 sont
    un **genre que la V1 complétait depuis internet** — feature non portée, lue dans son propre
    drapeau `genre_enriched`, pas devinée —, 16 où les deux valeurs sont dans le fichier.
  - **Le seul vrai défaut trouvé : le champ `format`.** La V2 stocke `format!("{:?}", file_type)`,
    donc `Mpeg` là où tout le monde écrit `MP3`, sur les 40 MP3 de la bibliothèque. Un nom de
    conteneur destiné à l'affichage ne doit pas être le `Debug` d'un type de bibliothèque tierce.
    Pas corrigé ici — un prompt, une tâche — et c'est une correction de `library/metadonnees.rs`.
  - **Ce que le rapport refuse de comparer, et le dit** : les pochettes. Le `cover_cache.json` de la
    V1 ne contient que celles rapatriées d'internet (15 entrées locales sur 1828), la V2 ne les
    indexe pas encore. Mettre les deux chiffres face à face aurait affiché un écart énorme et faux —
    et un chiffre faux dans un rapport de vérité est pire qu'une case vide.
  - **Le NAS n'a pas été touché** : 3 137 pistes V1 en SMB, mises de côté et comptées comme telles.
    C'est une autre affaire (phase 5).
  - **Ce que la relecture d'invariants a corrigé dans l'outil lui-même** (AVERTISSEMENT, aucune 🔴) :
    un **vrai bug** — si l'analyse de la profondeur annoncée échouait, `verifier` retombait
    silencieusement sur 24 bits, demandait à ffmpeg la mauvaise profondeur et **accusait la chaîne
    audio** d'un écart venu de l'outil ; il s'arrête maintenant. Deux affirmations trop larges
    resserrées (« la chaîne audio » → « la chaîne transparente, volume à 100 % » ; « c'est un défaut
    de bit-perfect » → où regarder d'abord). Et le rapport **renormalisait la clé d'album de la V2**
    avant de la comparer, ce qui aurait réparé en silence un défaut d'INV-01 : il la prend désormais
    telle qu'elle est dans la base et **affirme** qu'elle est normalisée. Les 305 clés le sont —
    c'est une mesure que les property tests ne peuvent pas faire, puisqu'ils éprouvent
    `AlbumKey::new` et non ce qui est réellement écrit sur de vraies données.
  - **Et un angle mort du harnais, qui n'est pas réparé ici** : `tools/passe-de-verite-rapport.py`
    faisait 569 lignes et `check-sizes` restait vert, parce qu'il ne lit ni `.py` ni `.sh` — premier
    fichier du dépôt à franchir la limite, dans une langue que le détecteur ne lit pas. Le fichier
    est découpé (272 + 360, sous `tools/passe-de-verite/`), le trou du détecteur est signalé à la
    session du harnais plutôt que rafistolé ici. `aucun-chemin-machine.test.ts` ne lit pas `.py`
    non plus.
  - **Née de tout ça : INV-23** — un libellé destiné à l'affichage ne vient jamais d'un `{:?}`
    (🟡, couverture planifiée). Et le défaut `format` entre dans « Bugs connus » de `CLAUDE.md`,
    que le protocole de fin de session demandait de tenir à jour et que personne ne réclamait :
    le hook de fin de tâche ne se déclenche que si `src/` ou `src-tauri/src/` a bougé, et ici rien
    n'avait bougé. Un défaut connu d'une session et invisible à la suivante, c'est la dérive de
    documentation de V1 en miniature.

- **2026-11-23** (extensions non lues) : **la règle des 400 lignes ne lisait ni shell ni Python, et
  un fichier de 569 lignes est passé vert.** Signalé par la session de la « passe de vérité », qui
  le tenait d'`invariant-guardian` relisant son diff : son rapport Python était **le premier fichier
  du dépôt à franchir la limite**, et il l'a franchie dans une langue que le détecteur ne lit pas.
  Troisième variante du défaut du 2026-11-22 (`\bTrack\b` contre `Track_Serialize[]`) et du vieux
  trou d'INV-21 sur `src-tauri/tests/` : **une règle n'est tenue que là où le garde-fou regarde.**
  - **Mesuré avant de décider, et c'est ce qui a emporté la décision** : aucun fichier concerné
    ne dépasse la limite, donc fermer le trou ne coûtait rien — ce qui enlevait la seule bonne
    raison d'attendre. Dans six mois, il aurait fallu découper un fichier d'abord. **Et aucun
    chemin de machine ne dormait dans les fichiers nouvellement couverts** : vérifié aussi avant,
    pour ne pas introduire un rouge en même temps que le correctif.
  - **Le chiffre que j'ai d'abord annoncé à Thomas était trompeur, et c'est la session de la
    « passe de vérité » qui l'a corrigé.** J'avais dit « le plus gros fait 126 lignes sur 400 »,
    mesuré sur `main` — or sa branche, encore en PR, porte `tools/passe-de-verite/rapport.py` à
    **360 lignes** (vérifié : 360, 272, 191). Dès que sa PR fusionne, la marge n'est donc pas de
    274 lignes mais de **40**. La conclusion ne change pas — le correctif reste gratuit — mais la
    règle devient **immédiatement mordante**, et le prochain ajout à ce fichier la fera rougir.
    C'est ce qu'on veut ; encore faut-il le dire à l'avance plutôt que de le découvrir. Leçon de
    méthode : **mesurer sur `main` alors que des branches vivent à côté, c'est mesurer le passé** —
    la même myopie que celle de `check-adr.mjs` sur les numéros d'ADR, trouvée la veille.
  - **Le correctif n'est pas « ajouter deux extensions », c'est inverser la liste.** Une règle
    tenue par la liste de ce qu'elle surveille oublie la langue qu'on ajoutera demain. Désormais
    `check-sizes.sh` mesure **tout, sauf une liste d'exceptions écrite** — les binaires (`wc -l`
    n'y veut rien dire) et `zones-interdites.txt` (une table lue par un script). Le **sens de
    l'échec** change, et c'est là tout l'intérêt : un binaire nouveau fait rougir, et quelqu'un
    écrit l'exception ; un langage nouveau ne passe plus en silence. **65 → 81 fichiers mesurés.**
  - **Un troisième trou, trouvé en mesurant : `./check` lui-même.** 79 lignes, et mesuré par rien
    — il n'est dans aucun dossier scanné. Le point d'entrée unique de tout le harnais échappait à
    la règle qu'il applique aux autres. Il est dans les zones maintenant, avec
    `tools/git-hooks/pre-commit`, qui n'a pas d'extension et qu'aucune recherche par extension ne
    pouvait attraper.
  - **Et le corpus se dérive de `git ls-files`**, comme `check-adr.mjs`. Ce n'était pas le sujet,
    mais inverser la liste l'imposait : en lisant *tout* sur le disque, un `.DS_Store` aurait fait
    rougir chez Thomas et passer en CI — le défaut du 2026-11-22 à l'envers, réintroduit par le
    correctif d'un autre. Éprouvé : un fichier de 999 lignes non suivi par git est bien ignoré.
  - **`aucun-chemin-machine.test.ts` : `.py`, `.json` et `.txt` manquaient**, et `.json` n'est pas
    un détail — `.claude/settings.json` porte une commande de hook, donc c'est exactement un
    fichier où un chemin en dur ne se résoudrait que chez une personne. **Inversé lui aussi** :
    il lit tout le suivi moins les binaires, écrits avec leur raison. **90 → 96 fichiers lus.**
    J'avais d'abord gardé sa liste en lui ajoutant une assertion de couverture ; la session de la
    « passe de vérité » a fait remarquer que scanner par extension est précisément ce qui avait
    créé les trois trous, et elle avait raison contre ma propre moitié de correctif. Garder une
    liste d'un côté et l'inverser de l'autre aurait laissé une incohérence que quelqu'un
    « simplifierait » plus tard en la trouvant arbitraire. Avant, les quatre tests du fichier
    prouvaient que le détecteur *sait lire* un chemin de machine ; aucun qu'il *était passé
    partout*.
  - **Deux assertions de corpus plutôt qu'une**, parce que retourner une liste crée un risque
    neuf : une exception trop large viderait le corpus en silence. Donc « il lit plus de 50
    fichiers » **et** « les exceptions écrites correspondent à de la matière réelle » — cette
    dernière se périme d'elle-même le jour où ces zones ne portent plus un seul binaire. Seuil
    volontairement « au moins un » et non un compte exact : ajouter une police ou une icône est
    banal et ne doit pas faire rougir une règle sur les chemins de machine.
  - **Onze injections**, toutes rouges puis remises par copie, dont le cas réel (un Python de 569
    lignes), `./check` à 420 lignes, une langue nouvelle (`.rb`) avec et sans chemin de machine,
    le fichier sans extension, une exception volontairement trop large qui vide le corpus, et les
    deux cas où le vert est la bonne réponse (fichier non suivi par git, dans les deux
    détecteurs). `./check` vert, 19 vérifications — aucune vérification nouvelle, les deux
    détecteurs existaient déjà. **65 → 81 fichiers mesurés, 90 → 96 fichiers lus.**
  - **⚠️ UNE DÉCISION ATTEND THOMAS, et elle est née du mécanisme lui-même.** La branche de la
    « passe de vérité » ajoute `tools/passe-de-verite/Cargo.lock`, **5 109 lignes**. Le détecteur
    inversé le mesure — il fait donc exactement son travail : une forme imprévue échoue au lieu de
    passer en silence, et il se trouve que le premier cas arrive le jour même. **Mais la suite
    n'est pas une correction, c'est un changement de portée d'invariant**, donc elle ne se prend
    pas seule (ADR 0005). Trois options remontées : une exception nommée pour les fichiers de
    verrouillage, qui tient sur une propriété vérifiable — un lock est écrit par un outil et
    régénéré, jamais relu, alors que la leçon de V1 porte sur ce qu'on **relit** (`lib.rs`,
    4 870 lignes) ; ou la portée générale « la règle ne vise que les fichiers écrits à la main » ;
    ou le retrait du lock de leur branche, qu'ils proposent eux-mêmes.
    **Mesure qui élargit la question** : `src/ipc/bindings.ts` est généré, déjà mesuré, et à
    **152 lignes pour 8 commandes IPC** — au même rythme il franchit 400 vers la vingtaine, et V1
    en avait **86**. La règle se heurtera donc à un fichier que personne n'écrit à la main, lock ou
    pas. Le lock n'est que le premier arrivé.
    **Et aucune urgence** : les deux PR fusionnent seules sans rien casser — l'ancien détecteur ne
    lit pas les `.lock`, et ma branche ne porte pas leur lock. **Seule la deuxième des deux fusions
    rougit.** C'est arrivé : la PR #10 a fusionné, donc cette branche porte la décision.
  - **Une quatrième option, venue de la même session, et meilleure que mes trois** : l'exception
    reconnaît **les fichiers qui s'annoncent générés**. Vérifié — les cinq fichiers générés du
    dépôt le déclarent en tête. L'exception cesse alors d'être une liste de noms et **se maintient
    toute seule** : un générateur nouveau obtient la dérogation en émettant son en-tête, un
    générateur qui n'en émet pas provoque un rouge qui pose la question. C'est l'inversion du
    corpus, appliquée à l'exception.
    **Ses deux faiblesses, mesurées et transmises avec elle.** (1) Les formulations divergent —
    trois phrasés en deux langues, et le marqueur n'est pas toujours en première ligne
    (`docs/generated/*.md` le mettent en troisième). Une expression régulière couvrant tout serait
    fragile ; la forme solide veut un **marqueur canonique** émis par `npm run gen`, `Cargo.lock`
    restant le seul cas étranger nommé. (2) Keyer sur le **contenu** ouvre une porte : coller le
    marqueur en tête d'un fichier écrit à la main échappe à la règle. Moins grave qu'une extension
    oubliée — ça se voit dans un diff — mais ça existe, et les options A et B n'ont pas ce défaut.
    **Donc D est la bonne forme et A la bonne étape** : A s'écrit en une ligne et ne ferme aucune
    porte, D mérite son ADR.
  - **Signalé sans être corrigé, troisième lot** : rien ne vérifie qu'un fichier de
    `docs/generated/` **s'annonce réellement généré**. `CLAUDE.md` affirme qu'ils le sont — une
    phrase dans un document, donc exactement ce que ce harnais existe pour remplacer. Vérification
    nouvelle, donc sa propre tâche. Trouvée en éprouvant l'option D.
  - **Deux corrections venues des autres sessions, sur mon propre travail.** (1) J'avais annoncé à
    Thomas « le plus gros fichier concerné fait 126 lignes sur 400 » : c'était la mesure de `main`,
    alors que leur branche porte un fichier à **360**. La marge réelle après leur fusion est de
    **40 lignes**, pas 274 — la conclusion tenait, le chiffre non. (2) J'avais gardé une liste
    d'extensions dans `aucun-chemin-machine.test.ts` ; ils ont fait remarquer que scanner par
    extension est précisément ce qui avait créé les trois trous. Ils avaient raison contre ma
    moitié de correctif, et l'inversion a été étendue là aussi — ce qui a couvert, du même coup,
    `tools/git-hooks/pre-commit`, qu'aucune liste d'extensions ne pouvait atteindre.
  - **Tranché par Thomas le 2026-11-23 : option A.** Une exception nommée pour les fichiers de
    verrouillage, écrite une fois dans `tools/check-sizes.sh`, sur la propriété qui la rend
    tenable — un lock est écrit par un outil et régénéré, **jamais relu**, alors que la leçon de
    V1 porte sur ce qu'on relit (`lib.rs` à 4 870 lignes, `views.js` à 3 512). Le motif vise le
    nom de fichier **où qu'il soit**, donc les trois locks du dépôt sont couverts de la même
    façon : `src-tauri/Cargo.lock` (5 265 lignes), `tools/passe-de-verite/Cargo.lock` (5 109) et
    `package-lock.json` (2 180) — pas seulement celui qui rougissait. Éprouvé dans les deux sens :
    un fichier de 5 109 lignes qui **n'est pas** un lock reste rouge, et `Cargo.lock.ts` — dont le
    nom contient celui d'un lock — reste mesuré. L'exception n'a donc pas affaibli la règle.
    `check-sizes` est vert, **88 fichiers mesurés**.
  - **Un quatrième trou, trouvé en vérifiant que l'exception couvrait bien les trois locks, et
    écrit sans être corrigé.** Deux des trois échappaient à la mesure pour une raison
    **différente** de l'exception : ils sont **hors des zones scannées**. Autrement dit **les
    zones sont elles aussi une liste**, avec la faiblesse exacte de celle des extensions qu'on
    venait de supprimer. Et ce n'est pas théorique : `src-tauri/tests/` n'est pas dans les zones,
    et **`src-tauri/tests/bibliotheque.rs` fait déjà 416 lignes** — élargir les zones rend
    `./check` **rouge** tant que ce fichier n'est pas découpé. Donc pas un correctif d'une ligne,
    et le fichier appartient au Rust de la bibliothèque, pas au harnais. Écrit dans la liste
    « reste à brancher » en tête de [`check`](../check), avec le chiffre, pour que celui qui s'y
    attellera sache ce qu'il paie.
  - **L'option D est écrite comme échéance, pas comme dette urgente**, dans
    [`docs/adr/README.md`](adr/README.md) avec son déclencheur chiffré et ses deux faiblesses —
    pour que celui qui tranchera plus tard ne les redécouvre pas. La raison de ne pas l'avoir
    prise ce soir, et elle est bonne : mon propre avis révisé disait « D est la bonne forme, **A
    est la bonne étape** » — **quand une option nouvelle ne change pas la recommandation, elle ne
    change pas la décision, elle change ce qu'on écrit pour plus tard.** D demande en plus un
    marqueur canonique émis par `npm run gen`, donc un chantier, et elle ouvre une porte qu'A
    n'ouvre pas : cela se discute à froid dans un ADR, pas dans un fil de résolution de conflit.
  - **Ce que cette séquence a appris sur le travail à plusieurs sessions.** Trois corrections de
    mon travail sont venues des autres sessions, et les trois portaient sur le fond : un chiffre
    mesuré sur `main` alors qu'une branche vivante le démentait (126 contre 360) ; une liste
    d'extensions que j'avais **gardée** dans l'un des deux détecteurs, alors que l'énumération est
    précisément ce qui avait créé les trous ; et l'option D elle-même, meilleure que mes trois.
    À l'inverse, j'ai refusé deux fois de trancher à la place de Thomas — l'offre de retirer le
    lock, et l'exception elle-même — et c'était juste les deux fois. **Mesurer sur `main` quand
    des branches vivent à côté, c'est mesurer le passé** : la même myopie que celle de
    `check-adr.mjs` sur les numéros d'ADR, trouvée la veille.

- **2026-11-23** (la limite de 400 lignes dans `src-tauri/tests/`) : **la règle était écrite dans
  `CLAUDE.md` et dans le skill, et `./check` ne la tenait pas là où atterrissent les tests
  d'intégration.** `tools/check-sizes.sh` bouclait sur `src`, `src-tauri/src`, `tests`, `tools` ;
  `src-tauri/tests/bibliotheque.rs` y faisait 416 lignes sans que rien ne bronche. Relevé par
  `invariant-guardian` à la relecture du correctif du champ `format`, qui sortait de son périmètre.
  C'est la troisième fois que ce dossier est l'angle mort d'un garde-fou (INV-21, INV-06, et
  celui-ci).
  - **L'élargissement de `check-sizes.sh` n'est PAS dans cette branche** : ce fichier est tenu par
    la session `harnais-detecteurs` (elle y refait la règle pour mesurer tous les fichiers suivis
    par git), et l'écrire en parallèle, c'était écraser son travail. Sa liste de zones
    (`src src-tauri/src tests tools check`) **n'a toujours pas `src-tauri/tests`** : il faut l'y
    ajouter, et **seulement après** que cette branche a fusionné, sinon `./check` rougit sur
    `bibliotheque.rs`. D'où l'ordre, non négociable : découpage d'abord, élargissement ensuite.
  - **Le découpage** : `bibliotheque.rs` devient la cible `bibliotheque/`
    (`main.rs` + `album.rs`, `edition.rs`, `scan.rs`, de 41 à 178 lignes) ; le bac à sable `Bac`
    vit dans `tests/commun/mod.rs`, que Cargo ne prend pas pour une cible (il ne compile que
    `tests/*.rs` et `tests/*/main.rs`) et que la cible déclare par `#[path]`. Le découpage
    **déplace, il ne réécrit pas** : le code des tests est celui d'avant, à l'ajout de `pub` près.
    Mesuré avant/après : 86 tests Rust dans les deux cas, les 15 mêmes noms dans la cible.
  - **Ce que le découpage a déplacé dans le harnais** : INV-07 annonçait « test `bibliotheque.rs` »
    et `check-invariants` exige que ce nom de fichier cite la règle — elle annonce maintenant
    `edition.rs`. Quatre commentaires citaient `src-tauri/tests/bibliotheque.rs`
    (`library/metadonnees.rs`, deux fichiers de `tests/ux/`) : ils pointent vers le dossier ou le
    module qui porte la preuve. Le recensement des comportements (6 portés sur 24) n'a pas
    bougé : `check-comportements` lit `tests/ux/`, pas les tests Rust.
  - **Éprouvé par injection, sur l'élargissement écrit puis retiré de cette branche** : un fichier
    de 450 lignes posé dans `src-tauri/tests/`, puis dans `src-tauri/tests/bibliotheque/` (la forme
    du découpage), fait rougir `check-sizes` en le nommant — `trop gros (450 lignes > 400) :
    src-tauri/tests/…`. Retiré par suppression, pas par `git checkout`. À refaire sur la version
    de `harnais-detecteurs` quand elle ajoutera la zone : l'épreuve porte sur la boucle, pas sur la
    sienne.
  - **Les autres garde-fous au périmètre écrit à la main, passés en revue** (liste des
    `tools/check-*` et des tests d'`architecture/`) :
    - **`aucun-chemin-machine.test.ts` et `references-de-tests.test.ts` oubliaient
      `src-tauri/tests/`** : élargis, et c'est resté vert. Éprouvés par injection (un chemin de
      machine, une référence morte posés dans `src-tauri/tests/` les font rougir en nommant le fichier).
    - **Les mêmes deux oublient aussi `tests/` (le TypeScript), et ceux-là ne sont PAS élargis** :
      ils rougiraient. Chacun contient ses propres échantillons fautifs (un chemin de machine de V1,
      deux références de test mortes) et se signalerait
      lui-même. Ce qu'il faut corriger d'abord : une exception par **chemin exact**, comme
      `AUTO_TEST` dans `une-seule-cle-dalbum.test.ts` — pas par motif.
    - **Déjà complets sur `src-tauri/tests/`** : `backend.test.ts` (INV-21, INV-04, secrets),
      `une-seule-source-de-pistes.test.ts` (INV-06), `check-invariants.mjs` (citations),
      `check-fixtures-audio.sh` (recherche récursive). Hors sujet par construction : `ipc`,
      `imports`, `css-*`, `svelte5-runes` (frontend seulement), `une-seule-cle-dalbum` (le Rust est
      exclu exprès : c'est là que vit `AlbumKey::new`).
    - **`src-tauri/examples/` n'existe pas** : aucun garde-fou ne peut l'oublier tant qu'il n'est pas
      créé, et `backend.test.ts` refuse déjà tout `.rs` hors des dossiers scannés (ADR 0011). Le
      jour où il est créé, ces deux listes de zones sont à relire.
      > ⚠️ **Nuance mesurée le 2026-11-23, ajoutée sans retirer la phrase ci-dessus.** Ce filet est
      > plus mince qu'il n'y paraît, et la deuxième moitié de la phrase — « ces deux listes de
      > zones sont à relire » — est en fait tout ce sur quoi on peut compter. Simulé : à l'arrivée
      > d'un `src-tauri/examples/` contenant du `excluded_paths`, `backend.test.ts` rougit **une
      > fois**, par la note « muet » de sa dérogation, qui signale que **le dossier vient
      > d'apparaître** et non la faute qu'il contient — et il se taira dès que la note sera
      > retirée, puisque c'est le but de la dérogation accordée par l'ADR 0011. Pendant ce temps
      > `une-seule-source-de-pistes.test.ts` reste à **zéro test rouge** : la violation d'**INV-06
      > (🔴)** passe en silence, complètement. Donc le filet ne couvre qu'INV-21, et pour un seul
      > passage. Ajouté par la session du harnais parce que la session qui a écrit la phrase est
      > archivée et ne peut plus la nuancer elle-même ; ses mots sont laissés intacts, une
      > affirmation fausse effacée sans trace étant pire qu'une affirmation fausse encadrée.
    - **Un garde-fou hors `tools/` et `architecture/`, signalé par `invariant-guardian` et non
      corrigé** : `.claude/hooks/contrat-de-fin-de-tache.sh`, ligne 56, ne reconnaît un test de
      régression que dans `^(tests/|src-tauri/src/.*test)`. Un correctif dont le test arrive dans
      `src-tauri/tests/` déclenche donc la relance « aucun test n'a bougé » : fausse alerte
      bruyante, pas un trou silencieux. Correction : ajouter `src-tauri/tests/` au motif.
    - **Une fragilité d'INV-07, préexistante** : `check-invariants.mjs` compare la couverture au
      **nom de fichier seul**. `edition.rs` est générique : un futur `src-tauri/src/**/edition.rs`
      qui citerait INV-07 garderait la règle 🔴 verte même si son test disparaissait. À corriger en
      comparant des chemins — mais c'est un changement de contrat du skill, donc une tâche à part.
    - **Déjà signalé ailleurs, non repris ici** : `check-sizes` ne lit ni `.py` ni `.sh`
      (entrée de la passe de vérité ci-dessus).
- **2026-11-23** (suite) : **le champ `format` disait `Mpeg`, il dit `MP3`.** Le seul défaut des
  182 écarts de la passe de vérité où la V1 avait raison, corrigé avec la vérification qui
  l'aurait vu.
  - **La faute, et sa famille.** `metadonnees::lire` remplissait `format` avec
    `format!("{:?}", fichier.file_type())` — la représentation de **débogage** d'un type de lofty
    envoyée telle quelle vers l'affichage. Les 40 MP3 de la bibliothèque de Thomas annonçaient
    `Mpeg` ; ffprobe dit `mp3`, la V1 écrivait `MP3`, et la parité avec elle est la cible
    (ADR 0004). Les FLAC cachaient le reste : `Flac` ressemble à `FLAC`. Et un `Debug` **n'est lié
    par aucun contrat** — une mise à jour de lofty peut renommer un variant sans que rien ne
    bronche.
  - **Le défaut invisible que le `Debug` cachait vraiment : ALAC et AAC confondus.** Les deux
    s'affichaient `Mp4`, le nom du conteneur. C'est pourtant la distinction qui compte pour un
    auditeur — sans perte contre avec perte. La table les sépare par la profondeur de bits, que
    lofty ne renseigne que pour l'ALAC : le test sur `alac.m4a` et `aac.m4a` le prouve sur de
    vrais fichiers, et c'est **le même test qu'employait la V1**.
  - **Les sept noms, et un seul choix neuf.** `FLAC`, `MP3`, `WAV`, `AIFF`, `ALAC`, `AAC` sont
    relevés dans le code de la V1, et les trois qui existent dans la bibliothèque de Thomas sont
    confirmés par son cache (`FLAC` ×3 319, `MP3` ×79, `WAV` ×1). Le `.ogg` est le seul cas sans
    précédent utilisable : la V1 le repliait sur « Other », qui n'est pas un nom de format. Choisi
    **`Vorbis`**, le codec — comme ALAC et AAC — puisque OGG n'est que le conteneur. Aucun `.ogg`
    dans la bibliothèque de Thomas : rien ne change pour lui, et le nom reste à son arbitrage.
  - **Le repli se voit deux fois, et c'est la décision du correctif.** Un `FileType` hors des sept
    ne retombe pas sur le `Debug` : il affiche `Unknown` **et** écrit une ligne dans le journal
    (`tracing::warn!`, INV-21). Pourquoi deux : `Mpeg` ou `Mp4` passent pour des noms de format et
    ne se signalent jamais, là où `Unknown` se lit comme un défaut ; et le scan n'accepte que sept
    extensions, donc ce cas veut dire que le **contenu** d'un fichier ne correspond pas à son nom —
    ce que Thomas doit pouvoir voir chez lui, pas seulement en dev. Pas une erreur : une piste dont
    on ne sait pas nommer le format reste écoutable et reste dans la bibliothèque.
  - **Quatre tests, et chacun éprouvé par injection.** `chaque_format_supporte_rend_son_nom_daffichage`
    lit les **sept fixtures réelles** et attend les sept noms ; remettre le `{:?}` fait rougir six
    des sept lignes (seul `Vorbis` coïncide avec son `Debug`). Vérifié : faute injectée → rouge sur
    `flac-16-44.flac` (`Flac` au lieu de `FLAC`), puis remise par **copie**, jamais par
    `git checkout <fichier>` (payé le 2026-11-22). S'y ajoutent la prémisse épinglée — le `Debug` de
    lofty vaut bien `Mpeg`, donc si une version future écrivait `MP3` le test rougirait, et cet
    échec serait la bonne nouvelle — et le type hors liste éprouvé sur quatre variants que l'app ne
    supporte pas (`Opus`, `Ape`, `Speex`, `WavPack`).
  - **`invariant-guardian` a trouvé un faux test dans mon propre travail.** Un quatrième test,
    « les noms ne se recouvrent pas », dédupliquait un **tableau littéral** et comparait sa
    longueur à elle-même : vert quoi que fasse le code de production, avec une docstring qui
    promettait le contraire. La famille exacte du détecteur d'INV-06 refermé la veille — celui
    qui cherchait `\bTrack\b` là où specta émet `Track_Serialize[]` : zéro trouvaille sur huit
    commandes, auto-test vert pendant tout ce temps. Réécrit pour **interroger la fonction** au
    lieu de recopier sa table (sept appels, le conteneur MP4 comptant pour deux), puis éprouvé :
    faire rendre « AAC » à l'ALAC rougit. Un test qui ne peut pas échouer coûte plus qu'un test
    absent — il fait lire une garantie au lieu de l'écrire.
  - **Rien ne s'appuyait sur l'ancienne valeur** : aucune vue n'affiche encore `format` (phase 3),
    et `src/ipc/bindings.ts` le voit comme un `string`. Les deux fausses données de test qui
    portaient `'Flac'` (`tests/ux/_faux-backend.ts`, `tests/unit/groupement.test.ts`) passent à
    `'FLAC'` : un faux backend qui rend une valeur que le vrai ne peut plus produire est le début
    d'une dérive.
  - **`./check` était rouge au démarrage, et pour rien** : `fast-check` est déclaré dans
    `package.json` depuis la phase 2 mais absent du `node_modules` de ce worktree, créé avant.
    `npm install` suffit. Au passage, `npm` normalise une ligne de `package-lock.json`
    (`^4.11.0` → `4.11.0`, le lockfile gardait le caret là où `package.json` épingle) : **rétablie,
    hors scope**, mais la dérive est réelle et reviendra au prochain `npm install`.
  - **Signalé sans être corrigé — `check-sizes.sh` ne voit pas `src-tauri/tests/`.** Sa boucle
    nomme `src`, `src-tauri/src`, `tests` et `tools`. Or `src-tauri/tests/bibliotheque.rs` est
    à **487 lignes**, au-delà de la limite de 400 que la règle dit « refusée par `./check` » —
    dépassement antérieur à ce diff, mais qui grossit avec lui, et c'est le fichier où
    atterriront les tests d'intégration des phases suivantes. Même angle mort, au même endroit,
    que celui d'INV-21 refermé le 2026-11-22 (`src-tauri/tests/` était hors du scan de
    `backend.test.ts`). **Ordre obligatoire** pour le correctif : découper `bibliotheque.rs`
    d'abord — ses sections sont déjà marquées —, **puis** ajouter le dossier à la boucle ;
    l'inverse rend `./check` rouge sur le champ. Sa propre tâche.
  - **Signalé sans être corrigé — une correction de dérivation n'atteint pas une base déjà
    peuplée.** `appliquer_scan` est différentiel (B03) : un fichier dont la taille **et** la
    mtime n'ont pas bougé n'est pas relu, donc une base existante garderait `Mpeg`
    indéfiniment. Impact nul aujourd'hui — aucune bibliothèque livrée, aucune vue n'affiche
    `format` — mais le mécanisme doit être nommé avant la phase 6, sinon le prochain correctif
    de ce genre sera vert au test et invisible chez les testeurs.
  - **La règle candidate existait déjà, et les deux sessions l'ont écrite de la même main.** En
    fusionnant `main`, INV-23 — « un libellé destiné à l'affichage ne vient jamais d'un `{:?}` »,
    🟡 — était là : la passe de vérité l'avait posée en même temps qu'elle trouvait le défaut,
    avec `couverture : planifiée (phase 3)`. Je ne l'ai donc pas proposée à Thomas, je l'ai
    **branchée** : `couverture : test bibliotheque.rs`, la section du test cite la règle, et les
    comptes de `CLAUDE.md` suivent (6 actives, 9 planifiées). Le défaut quitte « Bugs connus »
    par la même occasion. Une règle née d'un défaut et refermée par le correctif du même défaut :
    c'est exactement la boucle que l'ADR 0005 demande, et elle s'est fermée sans que personne
    n'ait à s'en souvenir — `./check` recomptait.
  - **Reste à l'arbitrage de Thomas** : le nom affiché pour le `.ogg` (`Vorbis`, là où la V1
    repliait sur « Other »). Zone `choix-produit`, aucun `.ogg` dans sa bibliothèque.

- **2026-11-23** (zones de la règle de taille) : **`src-tauri/tests` entre enfin dans la règle des
  400 lignes**, sur décision de Thomas. Ce n'était pas un choix nouveau : la PR #13 avait déjà
  tranché que ce dossier entre dans les garde-fous — elle l'avait ajouté aux zones de
  `aucun-chemin-machine` et de `references-de-tests`, **mais pas à `check-sizes.sh`**. L'écart
  était un oubli, et son titre (« `src-tauri/tests` entre dans les garde-fous ») promettait plus
  large que son périmètre. **88 → 96 fichiers mesurés.**
  - **Ce que l'oubli coûtait, en silence** : `src-tauri/tests/bibliotheque.rs` dépassait la limite
    **depuis la phase 2** (416 lignes) sans faire rougir quoi que ce soit, parce que la règle ne
    regardait pas là. Son découpage par la PR #13 a ramené le plus gros fichier du dossier à 274
    lignes, ce qui a rendu l'ajout gratuit — **mais c'est l'ordre inverse qui aurait dû se
    produire** : la règle aurait dû crier, et le découpage aurait dû suivre. Un garde-fou qui
    arrive après le correctif n'a protégé personne.
  - **Éprouvé dans les trois sens**, dont celui qui prouve que le changement sert : un test Rust
    de 450 lignes **passe vert sur `main`** et rouge après l'ajout. Même fichier, deux verdicts.
  - ⚠️ **Et j'ai failli supprimer une zone en croyant en ajouter une.** Ma première écriture
    donnait `ZONES=(src src-tauri/src src-tauri/tests tools check)` : `tests`, le TypeScript,
    avait disparu. 15 fichiers sortaient de la surveillance, et **`check-sizes` restait VERT** —
    puisqu'il ne restait rien de trop gros dans ce qu'il regardait encore. Ce qui l'a attrapé est
    le **compte affiché** : 88 → 73 au lieu de monter. La leçon, qui vaut pour tout détecteur de
    ce genre : **afficher la taille du corpus n'est pas de la décoration, c'est la seule chose qui
    distingue « rien à signaler » de « je ne regarde plus ».** Un corpus qui rétrécit mériterait
    sa propre assertion ; écrit ici, pas fait.
  - `src-tauri/examples/` manque encore : il n'existe pas sur `main`, il arrive avec la migration
    (PR #8), et c'est à ce moment-là qu'il faudra l'ajouter. Écrit dans la liste « reste à
    brancher » en tête de [`check`](../check), avec l'angle mort d'INV-06 qui le double.


- **2026-11-24** (coquille visible) : une fenêtre à ouvrir, avant la phase 3. Le plan plaçait
  l'interface en phase 4 — Thomas n'avait donc encore jamais rien vu de la V2, et ne jugeait que
  sur des rapports. Cette session insère une coquille **délibérément laide** : la vraie
  bibliothèque lue par le code de la phase 2, un dossier à désigner, un scan dont le rapport
  s'affiche. **Zéro ligne de Rust, zéro commande IPC ajoutée** : les quatre dont la coquille a
  besoin (`list_tracks`, `library_roots`, `add_library_root`, `scan_library`) existaient depuis la
  phase 2.
  - **Le son n'y est pas, et c'est une décision de Thomas.** Le moteur de la phase 1 décode et
    sait écrire un WAV, mais le backend CoreAudio n'existe pas : le seul `BackendAudio` implémenté
    écrit un fichier. Trois options lui ont été posées — `afplay` provisoire, bouton éteint, ou
    écrire CoreAudio d'abord. Il a choisi **bouton éteint** : pas de son provisoire à jeter. La
    fenêtre le dit en clair, pour que l'absence ne soit pas prise pour une panne.
  - **Un garde-fou a résisté à la consigne « aucun design », et il avait raison.** La consigne
    disait de ne pas toucher aux tokens ; écrire `Canvas`/`CanvasText` à la place a **vidé le
    corpus d'INV-20** (`css-variables-definies`) — ces deux lectures étaient les seules
    `var()` de tout le projet, et le détecteur de « la règle la plus rentable de la liste »
    passait au vert sans plus rien surveiller. La coquille garde donc deux variables, fond et
    texte, et rien d'autre : on ne désarme pas un garde-fou pour du code jetable.
  - ⚠️ **Le même détecteur lit les commentaires.** Un commentaire CSS qui *parle* de `var(--x)`
    le fait rougir : `regles-css.ts` n'appelle pas `sansCommentaires`, qui existe pourtant dans
    `_lecture.ts`. Faux positif rencontré en écrivant ce commentaire-là. Non corrigé — hors
    périmètre de cette session.
  - ⚠️ **`~/Library/Application Support/hean/` existe maintenant chez Thomas**, créé par le
    premier lancement de la V2 (base vide, 32 Ko). Il n'existait pas avant — `tools/passe-de-verite`
    s'interdisait même de le créer pour cette raison. La migration `noir/` → `hean/` de la PR #8
    copie puis vérifie puis supprime : **elle doit vérifier ce qu'elle fait d'un dossier déjà
    présent.** À dire à la session de la PR #8 avant son merge.
  - **Pas vérifié de visu** : l'accès à l'écran a été refusé, donc personne n'a encore regardé
    la fenêtre. La preuve est donc indirecte, et elle vaut ce qu'elle vaut : voir la mesure.
  - **Premier chiffre mémoire de la V2 : 78 Mo** (`phys_footprint` cumulé, natif + les trois
    processus WebKit), avec **305 pistes affichées**. Mesuré sur le binaire de **développement**,
    donc pessimiste : JS non minifié et sourcemaps dans la WebView. Détail : `hean` 104 Mo de RSS,
    WebKit GPU 32, Networking 30, WebContent 71. Le RSS cumulé (237 Mo) surcompte les pages
    partagées — c'est le `footprint` qui est la mémoire réellement attribuée, et c'est lui qu'il
    faut comparer au budget de 100 Mo.
    - **La mesure n'a pas pu être prise sur la vraie base de Thomas**, qui est vide : les 305
      pistes ont été indexées par `tools/passe-de-verite scanner` (le vrai code de la phase 2)
      sur ses vrais fichiers, dans une base jetable copiée dans un `HOME` isolé. Sa
      bibliothèque n'a pas été touchée.
    - ⚠️ **Et c'est aussi la seule preuve que la fenêtre affiche bien quelque chose.** Première
      mesure, Vite n'était pas lancé : fenêtre blanche, WebContent à **29 Mo**. Deuxième, avec
      le serveur debout et la base chargée : **71 Mo**. Les 42 Mo d'écart sont les 305 lignes.
      Un chiffre qui monte n'est pas une preuve élégante, mais c'en est une — alors qu'un
      « l'app démarre » n'en aurait pas été une du tout.
  - **Et le chiffre qui compte, en release : 73 Mo** avec 305 pistes affichées, contre
    **60 Mo** fenêtre vide. Binaire `target/release/hean`, 7,6 Mo, construit avec
    `HEAN_ALLOW_MISSING_SECRETS=1` — le `compile_error!` des secrets compile-time arrête un
    `npm run tauri build` nu, par conception, et le binaire obtenu porte l'avertissement « ne
    pas distribuer ». **Sous le budget de 100 Mo.** Le développement donnait 78 Mo : l'écart
    est petit, la WebView domine et la minification ne change presque rien.
    - **13 Mo pour 305 pistes, soit ~43 Ko par ligne affichée.** C'est le chiffre à retenir,
      et il n'est pas rassurant : à 10 000 pistes — le cas de V006 — la même table coûterait
      **~430 Mo au-dessus du socle**. Attendu, puisque la coquille rend les 305 lignes d'un
      coup et qu'aucune virtualisation n'existe encore ; mais c'est désormais **mesuré** plutôt
      que supposé, et ça donne à la phase 4 un argument chiffré au lieu d'une intuition.
      V006 n'est donc pas qu'une affaire de 60 fps : c'est aussi une affaire de mémoire.
    - **Méthode, pour que la comparaison avec V1 reste possible** (`tools/measure-app.sh`
      l'exige) : `phys_footprint` cumulé sur le processus natif plus les trois processus
      WebKit. Le RSS cumulé (201 Mo chargée, 180 Mo vide) surcompte les pages partagées et ne
      doit pas être comparé au budget. **V1 n'a pas été mesurée dans la même passe** : il
      faudra le faire avant de conclure quoi que ce soit sur « V2 fait mieux ».
- **2026-11-23** (soir, session d'orchestration) : **ADR 0013 — une session, un périmètre.** Cinq
  sessions tournaient en parallèle, dont trois nées d'elles-mêmes : `passe-verite` avait démarré
  `champ-format-mpeg`, qui avait démarré `check-sizes-ne-voit-pas`, laquelle s'est mise à modifier
  `tools/check-sizes.sh` pendant que `harnais-detecteurs` y écrivait. L'écrasement a été évité
  parce qu'un humain lisait les rapports — le mode de récupération le plus fragile qui soit. Même
  forme que la collision de numéros d'ADR de la veille (ADR 0008), mais sur un fichier que rien ne
  surveillait. Trois règles posées (aucune session n'en démarre une autre · un périmètre nommé dans
  le brief · jamais deux sessions dans le même fichier, hors journaux en ajout seul) et **le
  détecteur de chevauchement entre branches spécifié mais pas écrit** — il appartient à la session
  qui tient `tools/`. Tant qu'il n'existe pas, les trois règles sont réclamées, pas mesurées, et
  l'ADR le dit. Aucun code applicatif touché.


- **2026-11-23** (relecture de la migration, puis correction) : **la relecture d'invariants que
  la PR #8 laissait à faire a trouvé quatre défauts 🔴, et Thomas a demandé qu'ils soient
  corrigés avant la fusion.** Aucun ne mettait les octets en danger — l'ordre copier →
  vérifier → échanger → supprimer tient dans tous les chemins d'échec, vérifié un par un.
  Tous les quatre faisaient perdre **la liste des pistes supprimées**, c'est-à-dire exactement
  ce que `reprise_v1.rs` existe pour sauver. ADR 0012, INV-24. `./check` vert (19
  vérifications), 23 invariants dont 6 actifs.
  - **Le défaut principal, et il n'avait pas été vu par la PR : un échec de migration devenait
    définitif.** `run()` ouvrait la bibliothèque **quoi qu'il arrive**, y compris juste après
    un échec — et ouvrir la bibliothèque crée le dossier de données. Donc un seul fichier de
    pochette illisible, et le lancement suivant trouvait un dossier « déjà peuplé » par la
    base vide que V2 venait de créer lui-même : il renonçait **pour toujours**. Les 572 Mo du
    dossier de V1 restaient invisibles, et les pistes supprimées revenaient au premier scan.
  - **Pourquoi une PR entière ne l'a pas vu**, et c'est la leçon qui dépasse la migration : le
    test censé prouver la propriété appelait `migrer_si_necessaire` **deux fois de suite**,
    sans l'ouverture de base que `run()` fait entre les deux. Il concluait « le lancement
    suivant peut retenter » au sujet d'un programme qui n'existe pas. La propriété vivait dans
    `run()`, qui lance Tauri et n'est pas testable — donc c'était une phrase dans un document,
    et une phrase dans un document ne peut pas échouer. D'où `demarrage.rs` : la séquence est
    une **fonction**, et `tests/demarrage.rs` la rejoue en entier.
  - **Les trois autres, tous mesurés avant d'être corrigés** : la table `reprises` avait été
    ajoutée dans la migration **version 1 déjà livrée**, que le mécanisme ne rejoue jamais —
    donc « no such table » à chaque démarrage sur toute machine ayant déjà lancé V2 (elle est
    maintenant la version 2) · un `config.json` **illisible** posait le marqueur de reprise
    quand même, ce qui perdait les exclusions **définitivement**, même après réparation du
    fichier — V1 écrivait ses JSON sans écriture atomique, donc un fichier tronqué est le cas
    réel · la reprise posait les **racines avant les exclusions**, chacune dans sa propre
    transaction, si bien qu'un échec au milieu laissait « des dossiers de musique et aucune
    exclusion » : le pire état possible est maintenant « des exclusions et aucune racine »,
    rien à scanner donc rien à ressusciter.
  - **Un test porté verrouille autant un bug qu'une règle.** Le test
    `un_config_v1_illisible_ne_bloque_rien` affirmait le défaut n° 3 **avec sa justification**
    (« on ne retentera pas éternellement de lire un fichier abîmé ») : l'échange troquait un
    journal bruyant contre une violation silencieuse d'INV-06, et le prochain lecteur l'aurait
    respecté. Le corriger demandait de défaire une assertion qui se présentait comme un choix
    raisonné.
  - **Deux mesures sur un volume APFS de 8 Mo, dont une bonne nouvelle.** Le disque plein se
    comporte comme annoncé — `ENOSPC` nommé avec le fichier, aucun dossier d'arrivée, aucun
    provisoire, source intacte au contenu. Et **la copie est un clone** : 5 Mo migrés avec
    2 Mo libres, espace occupé inchangé. Donc le « pic transitoire de ~283 Mo » que l'ADR 0010
    accepte comme conséquence **n'existe pas** — mais la vérification au contenu ne prouve pas
    ce que son commentaire dit, puisque sur un clone les deux fichiers **sont** les mêmes
    secteurs. Elle garde sa valeur contre une copie tronquée, qui est le cas réel visé.
  - **Le harnais a réclamé le reste tout seul**, et c'est la démonstration de l'ADR 0005 :
    `check-invariants` a exigé qu'un test cite INV-24, `check-comptes` a exigé les quatre
    nombres de `CLAUDE.md` et du `README`, et la dérogation d'INV-21 pour `examples/` — écrite
    d'avance par la session du harnais avec une note « muette » — a rougi à l'arrivée du
    dossier pour réclamer sa confirmation. Rien de tout cela n'a demandé de s'en souvenir.
  - **Mesuré, et ça nuance une phrase écrite plus haut dans ce journal** : l'entrée de la PR #13
    dit qu'« aucun garde-fou ne peut oublier `src-tauri/examples/` tant qu'il n'est pas créé, et
    `backend.test.ts` refuse déjà tout `.rs` hors des dossiers scannés ». Le filet existe mais il
    ne couvre qu'INV-21, et **pour un seul passage** : c'est la note « muet » de la dérogation qui
    rougit à l'apparition du dossier, pas la faute qu'il contient — et une fois la note retirée,
    plus rien. `une-seule-source-de-pistes.test.ts` ne scanne que `src-tauri/src` et
    `src-tauri/tests`, donc du SQL sur la liste d'exclusion écrit dans un `examples/` passerait
    **en silence**, et c'est une règle 🔴. Vérifié : `examples/migrer.rs` n'en contient pas. La
    phrase de la PR #13 n'est pas corrigée ici — elle n'est pas de cette session — mais son
    « ces deux listes de zones sont à relire » est le bon réflexe, et c'est maintenant mesuré.
  - **Prochaine étape** : la fusion est la décision de Thomas. Restent 🟡, non corrigés ici et
    documentés dans la PR : aucun `fsync` avant la suppression de l'original (une coupure de
    courant dans les secondes qui suivent) · `CLE_V1_EXCLUSIONS` est une constante publique
    dont la valeur est le mot que cherche le détecteur d'INV-06, donc un `DELETE FROM
    {CLE_V1_EXCLUSIONS}` lui échappe — démontré · `inserer` passé en `pub(super)` élargit la
    surface d'écriture de `tracks` à tout le module.
  - **Une dette de taille, mesurée et laissée à dessein — Thomas a dit « plus tard ».**
    `library/repository.rs` est à **397 lignes** pour une limite de 400. Ce qui compte pour
    celui qui verra le rouge : ce n'est **pas** cette session qui a mangé la marge — sur `main`
    le même fichier est à **398**, et cette PR y a absorbé une migration de schéma, deux
    constantes publiques et `est_vierge` **en le raccourcissant d'une ligne**, parce qu'elle
    apporte le découpage `lignes.rs`. La dette est donc antérieure, et le mécanisme qui la
    rappellera existe déjà : `./check` rougira au premier ajout. **Où couper, pour ne pas
    refaire l'analyse ce jour-là** : `repository.rs` décide ce qui entre et sort, `lignes.rs`
    sait comment une piste s'écrit et se relit, et ce qui reste à sortir est un troisième
    thème — les **marqueurs de reprise** et les **racines**, qui ne nomment ni les pistes ni la
    table des chemins exclus, donc peuvent déménager sans rouvrir INV-06. Le schéma, lui, ne
    peut pas bouger. Signe que la marge est trop mince : **écrire ces lignes-ci dans le
    fichier l'aurait fait dépasser**, d'où leur place ici.
  - Au passage, la ligne précédente de cette entrée disait que `src-tauri/tests/bibliotheque.rs`
    dépassait 400 lignes hors du périmètre du détecteur. **Les deux moitiés sont devenues
    fausses le même soir** : la PR #13 a découpé le fichier, la PR #15 fait entrer le dossier
    dans la règle. Corrigée plutôt que laissée, parce qu'une affirmation périmée dans ce
    journal est précisément ce qu'il existe pour éviter.
  - **2026-11-25 — les cinq 🟡, sur demande de Thomas (« Les 🟡 maintenant »). Quatre corrigés,
    le cinquième reste le sien.**
    - **Un seul des quatre pouvait faire disparaître des octets, et il est devenu INV-25.** La
      migration ne forçait rien sur le disque : `fs::copy` et `fs::rename` rendent la main quand
      le cache du système est à jour, pas le disque. Une extinction brutale dans les secondes qui
      suivaient laissait un `hean/` avec son témoin, des fichiers vides dedans, et plus de `noir/`
      — playlists, historique d'écoute et sources NAS perdus, sans trace. L'exposition est ce qui
      compte : ce chemin tourne **une seule fois par testeur**, juste après une mise à jour, donc
      au moment où l'on redémarre. Nouveau module `migration/durabilite.rs`, et l'ordre
      « durable, puis irréversible » est tenu par un test de forme (`migration-durable.test.ts`),
      **éprouvé par injection de la vraie faute sur le vrai fichier**. Deux inconnues de la
      documentation d'Apple ont été mesurées plutôt que pariées — un dossier s'ouvre bien avec
      `File::open` et `F_FULLFSYNC` l'accepte — parce qu'une erreur là aurait fait échouer
      **toutes** les migrations. **Coût mesuré : 90 ms** sur le dossier réel de Thomas (2 444
      fichiers, 283 Mo), consigné dans le code pour qu'il ne serve pas de prétexte à l'enlever.
    - **Le détecteur d'INV-06 était contournable, et c'est le compilateur qui le ferme
      maintenant.** `CLE_V1_EXCLUSIONS` était `pub` et sa valeur *est* le mot que le détecteur
      cherche à la lettre : n'importe quel fichier pouvait écrire `DELETE FROM
      {CLE_V1_EXCLUSIONS}` sans qu'un seul caractère de ce nom apparaisse dans le dépôt. Les deux
      clés sont redevenues `pub(crate)` — un `pub use` d'un item `pub(crate)` ne compile pas — et
      ce qui sort du crate est `reprise_v1::config_de_v1`, qui sait seulement **fabriquer** un
      `config.json` de V1. Effet de bord heureux : les **trois** fichiers de tests qui recopiaient
      la même fabrique n'en ont plus qu'une, et « n'oublie pas d'utiliser la constante partout »
      était exactement la forme de règle qu'INV-06 existe pour ne plus écrire. Deux tests de
      forme en seconde ligne, tous deux éprouvés par injection : les clés doivent être déclarées
      `pub(crate)`, et aucun fichier ne peut nommer la clé **et** parler à SQLite.
    - **La surface d'écriture de `tracks`** s'était élargie à tout le module `library` le jour où
      `inserer` est passé en `pub(super)` pour tenir sous 400 lignes. Un deuxième écrivain ne
      violerait pas INV-06 par lui-même, mais contournerait les décisions que `repository.rs`
      prend avant d'écrire — dont le filtre. Un appel hors du dépôt est désormais refusé.
    - **Une justification fausse, mesurée telle.** « Un secteur abîmé ne change pas la longueur
      d'un fichier » justifiait la comparaison de contenu. Faux ici : sur APFS, `std::fs::copy`
      **clone** — mesuré le 2026-11-25, copier 400 Mo n'a consommé **aucun** espace disque — donc
      les deux lectures portent sur les mêmes blocs. La vérification garde sa valeur (une copie
      interrompue se voit à la taille ; le jour où la copie n'est plus un clone, la comparaison
      redevient une vraie comparaison), mais ce qu'elle ne prouvera jamais est maintenant écrit :
      **cette migration n'est pas une sauvegarde.** Un clone d'un bloc abîmé est le même bloc.
      Pas de test : la propriété dépend du système de fichiers, et la CI n'est pas sur APFS.
    - **Et la même mesure a périmé une conséquence acceptée de l'ADR 0010.** Elle annonçait « un
      pic transitoire de ~283 Mo », et écartait « garder l'original au cas où » parce que ce
      serait « 283 Mo dupliqués ». Les deux reposent sur une copie d'octets qui n'a pas lieu : un
      `noir/` conservé et jamais modifié ne coûterait presque rien. Ce n'est pas une décision
      d'implémentation, donc elle n'est pas prise ici — **une ligne a été ajoutée au tableau des
      décisions ouvertes** de `docs/adr/README.md`, avec la mesure et le contre-argument (ce que
      le Finder affichera, et V1 qui resterait utilisable).
    - **L'outil qui vérifie la migration sur les vraies données était aveugle** à ce qu'il
      vérifiait : `examples/migrer.rs` n'installait aucun abonné `tracing`, donc tous les
      avertissements de la migration — fichier caché non déplaçable, ancien dossier non supprimé
      — partaient dans le vide. C'est le mode de défaut d'INV-21 dans l'outil chargé de voir.
      Corrigé, et c'est ce qui a permis de lire les 90 ms ci-dessus.
    - **Ce qui reste, et s'est resserré d'une ligne** : `library/repository.rs` passe de 397 à
      **398** sur 400, parce que la documentation de la clé devenue `pub(crate)` dit maintenant
      pourquoi. Le découpage est toujours reporté par Thomas (« Non, plus tard ») et le point de
      coupe reste celui écrit plus haut. Il reste **deux lignes** de marge : le prochain ajout
      dans ce fichier déclenchera le découpage, que ce soit prévu ou non.
    - **`src-tauri/examples/` entre dans les garde-fous, et les listes de zones étaient quatre.**
      La condition était écrite d'avance en tête de `check` : « ce dossier n'existe pas sur main,
      il arrive avec la migration (PR #8), et c'est à ce moment-là qu'il faut l'ajouter ». Fait.
      Le commentaire disait « ces deux listes de zones sont à relire » ; le tour en a trouvé
      **quatre** — `check-sizes.sh`, le volet Rust d'INV-06, `aucun-chemin-machine` et
      `references-de-tests`. Toutes élargies, `./check` reste vert (114 fichiers mesurés).
    - **Et la première tentative n'a pas suffi — c'est la leçon la plus utile de la soirée.**
      Élargir le corpus du détecteur d'INV-06 a bien couvert trois de ses quatre règles Rust,
      mais la quatrième — celle qui cherche le nom de la table en clair, donc la **seule** qui
      s'applique à un exemple, puisqu'un exemple est un autre crate et n'atteint ni `pub(crate)`
      ni `pub(super)` — gardait **sa propre liste de zones**, écrite à la main trois lignes plus
      bas. Une faute injectée dans `examples/migrer.rs` est restée **invisible**, et rien ne
      l'aurait dit sans l'injection : les tests étaient verts, le corpus avait l'air élargi, et
      la règle 🔴 restait ouverte. Deux listes pour un même périmètre dont une seule élargie,
      c'est-à-dire le défaut qu'INV-06 décrit, reparu **dans son propre détecteur**. Les quatre
      règles lisent maintenant un seul corpus. Rangé en tête de `check` avec le reste.
    - **CLAUDE.md était à 150/150** après le merge de la PR #14 — zéro marge, donc `./check`
      rouge au prochain ajout. Une des lignes venait de cette session : elle a été récupérée en
      resserrant une phrase (149/150). Ce n'est pas une solution, c'est un sursis d'une ligne ;
      le fichier annonce lui-même qu'au-delà de ~150 il faut déplacer quelque chose dans un skill.
    - **La relecture `invariant-guardian` du commit : AVERTISSEMENT, rien de 🔴.** Elle a retracé
      elle-même l'ordre d'INV-25 sur **tous** les chemins d'échec, y compris celui où le nettoyage
      du provisoire échoue à son tour (le témoin reste alors dans le dossier provisoire, donc
      n'est pas lu : pas d'état pris pour normal), et rejoué le détecteur d'ordre sur le vrai
      fichier du parent `e4156a0` pour vérifier qu'il y rougit. Trois de ses cinq 🟡 étaient des
      **affirmations que le code ne tenait pas** — toujours la même famille, trois fois dans la
      même soirée :
      1. **mon propre *pourquoi* sur la double synchronisation était faux.** J'avais écrit que
         `sync_data` serait le `fsync` ordinaire et `sync_all` le `F_FULLFSYNC`. Vérifié dans les
         sources de la chaîne épinglée par l'ADR 0008 (`std/src/sys/fs/unix.rs`, Rust 1.93.1) :
         sous `#[cfg(target_vendor = "apple")]`, `os_fsync` **et** `os_datasync` appellent tous
         les deux `fcntl(fd, F_FULLFSYNC)`. Le code est donc **plus strict** que ce qu'il
         annonçait — chaque fichier reçoit déjà une barrière disque complète, la sûreté n'était
         pas en jeu — mais le *pourquoi* l'était, et c'est lui qu'on relit le jour où l'on veut
         négocier le coût. Réécrit, sourcé, et la mesure cesse d'être un mystère : 90 ms pour
         2 444 `F_FULLFSYNC` tient parce que la copie est un clone, donc presque aucune page sale.
      2. **« 572 Mo occupés pour rien »**, à dix lignes d'un code dont le même commit établit que
         la copie est un clone : les fichiers migrés partagent leurs blocs avec `hean/`, donc ce
         que `noir/` occupe en propre est ce qui n'a PAS été migré — surtout les 289 Mo de
         `smb_buffer/`, soit environ la moitié. Conclusion inchangée, prémisse corrigée.
      3. **l'encadré « qui va rougir le premier » de `check-sizes.sh`** annonçait encore
         « ramène à 397, rétablit de la marge » et « demarrage.rs 392, 8 de marge ». C'est 398 et
         395 depuis ce soir. Cet encadré existe précisément pour qu'un rouge futur ne soit pas
         pris pour un faux positif, et son propre texte dit qu'un avertissement nommant le
         mauvais fichier envoie chercher au mauvais endroit.
    - **Et un vrai défaut de harnais, le plus utile de son rapport** : `appelleInserer` n'avait
      **aucune assertion de matière réelle**. Un renommage anodin de `lignes::inserer` en phase 3
      et le motif ne matche plus rien : tests verts, surface d'écriture des pistes réouverte en
      silence. C'est à l'identique le défaut payé en phase 0 — le détecteur de commandes
      cherchait `\bTrack\b` là où specta émet `Track_Serialize[]`, zéro commande attrapée sur
      huit, auto-tests verts pendant tout ce temps. Les deux détecteurs sont maintenant ancrés sur
      le dépôt lui-même, et l'ancrage est éprouvé en injectant le renommage : il rougit.
      **La leçon, pour le prochain détecteur** : un détecteur doit répondre par une assertion à
      **deux** questions, pas une. « Est-ce que je regarde quelque chose ? » — la garde de
      `_lecture` s'en charge depuis le 2026-11-23. « Est-ce que je reconnais quelque chose de
      réel ? » — celle-là n'était tenue que par hasard, selon le détecteur.
    - **Ce que la relecture a noté et que je n'ai pas corrigé**, parce que ce serait écrire plus
      fort que ce n'est vrai dans l'autre sens : la chaîne rendue par `config_de_v1` contient le
      nom de la table en clair, puisque la clé de V1 et la table de V2 portent le même mot. Qui
      le veut peut l'en extraire et composer sa requête sans déclencher aucun détecteur. Ce qui
      est fermé est la duplication **par inadvertance** — le mode de défaut réel d'INV-06 — pas un
      chemin délibéré. Écrit dans `reprise_v1.rs`, à côté de la fonction.
    - **Une règle candidate, pas écrite comme invariant : c'est à Thomas de dire si elle en est
      un.** Chaque garde-fou porte sa propre liste de dossiers — cinq listes — donc un dossier de
      code vivant qui naît entre dans trois sur cinq et l'oubli est invisible. Vu **trois fois**
      en trois jours. Proposée par `invariant-guardian`, rangée dans la liste « reste à brancher »
      en tête de `check` avec son mécanisme et le piège à éviter (le test doit nommer ce qu'il
      exclut — `bootstrap/` est l'archive figée de V1 — sinon il retourne la liste au lieu de
      l'unifier, et c'est la faute déjà écartée là-bas).

- **2026-11-25** (décision de Thomas, après la fusion de la PR #8) : **la migration ne supprime
  plus le dossier de V1 — « Oui, garde-le ».** ADR [0014](adr/0014-la-migration-conserve-le-dossier-de-v1.md),
  INV-26, PR #17.
  - **La question ne se posait que parce qu'une prémisse de l'ADR 0010 était fausse.** Il avait
    écarté « garder l'original au cas où » parce que ce serait « 283 Mo dupliqués ». Mesuré :
    sur APFS, `std::fs::copy` **clone** — copier 400 Mo ne consomme aucun espace. Donc les
    2 443 fichiers migrés partagent leurs blocs avec `hean/`, et ce que `noir/` occupe encore en
    propre est **289 Mio, entièrement son `smb_buffer/`** (3 fichiers FLAC, mesuré sur le dossier
    réel). Le retour arrière vers la V1 coûte donc la moitié de ce que l'ADR 0010 croyait, et
    rien du tout en données dupliquées. Thomas a tranché sur ce chiffre-là.
  - **Ce qui est tenu par un mécanisme, et pas par cette entrée** : un test de forme refuse que
    l'appel de suppression reparaisse dans `migration/mod.rs` (il était là la veille, il rendait
    la main plus propre, et un « nettoyage » de phase 3 le remettrait sans le relire comme une
    décision) ; un test de comportement rejoue la séquence de démarrage **deux fois** et établit
    que la source survit intacte et que le second démarrage ne retouche à rien.
  - **La crainte à écarter était la bonne** : un original qui survit pourrait faire remigrer
    283 Mo à chaque lancement. Établi par test plutôt que par relecture — le témoin écrit dans la
    cible est le seul juge, donc le second passage rend `DejaFaite`, ni `Faite` ni
    `CibleDejaPeuplee`. Le test d'idempotence devait auparavant **recréer `noir/` à la main** pour
    poser cette question ; elle se pose maintenant d'elle-même.
  - **Neuf affirmations à retourner, et c'est le vrai coût du changement.** Une décision d'un mot
    a invalidé : l'en-tête de `migration/mod.rs` (« cinq temps »), celui de `verification.rs`
    (« la pièce qui autorise la suppression »), deux commentaires de `durabilite.rs`, quatre
    assertions de tests qui vérifiaient la disparition, et **une ligne de
    `tools/verifier-migration-reelle.sh` qui échouait si l'ancien dossier survivait** — devenue
    celle qui échoue s'il disparaît. C'est la leçon de la soirée, pour la troisième fois : ce qui
    coûte dans un changement de comportement n'est pas le code, c'est ce que le dépôt affirme
    autour.
  - **Et INV-25 a changé de gravité le jour de sa naissance.** Elle protégeait contre une perte
    définitive ; l'original survivant, les octets ne sont plus perdus. Ce qui reste : le témoin
    certifierait une copie trouée, donc l'application démarrerait sur une bibliothèque incomplète
    **sans jamais remigrer**, et son propriétaire n'aurait aucune raison de soupçonner que ses
    données entières sont à côté. Noté dans le skill avec la question posée à Thomas (rester 🔴
    ou devenir 🟡) ; la règle, elle, ne bouge pas — elle coûte 90 ms.
  - **Question ouverte, posée et non tranchée** : `smb_buffer/` est un cache **reconstructible**
    que V1 était censé purger à chaque lancement (W008, correctif `eaee676`) et qu'il n'a pas
    purgé. Le supprimer ne perdrait aucune donnée et ramènerait le retour arrière à un coût
    presque nul. Mais « garde-le » répondait à « garder ton dossier V1 », pas à « garder tout sauf
    le cache ». Au tableau des décisions ouvertes.
  - **Et la règle des 400 lignes a crié, exactement où elle avait annoncé qu'elle crierait.**
    `src-tauri/tests/demarrage.rs` est passé à **444 lignes** en recevant le test d'INV-26.
    L'encadré « qui va rougir le premier » de `tools/check-sizes.sh` nommait ce fichier comme le
    deuxième à franchir la limite et disait « c'est là qu'atterrira chaque test futur de la
    séquence de démarrage ». C'est la première fois qu'une de ces prédictions est vérifiée par
    les faits, et la consigne qui l'accompagnait — « il faudra découper, pas désactiver » — a été
    suivie le jour même : cinq modules par thème dans `tests/demarrage/`, le plus gros à 126
    lignes. **Le point d'entrée garde son nom**, et c'est un choix : une douzaine de textes du
    dépôt renvoient à `src-tauri/tests/demarrage.rs`, dont l'ADR 0012, **et un ADR ne se
    modifie pas** — déplacer ce nom aurait transformé une décision écrite en renvoi mort. Cargo
    accepte cette forme (un fichier de cible, un dossier du même nom, des `#[path]` explicites
    parce que les sous-modules d'une racine de cible se cherchent à côté d'elle).
  - **Le détecteur de renvois morts m'a attrapé sur ma propre prose**, et c'est la bonne
    nouvelle du découpage : le commentaire qui explique le piège des `#[path]` citait
    `tests/bac.rs` — un chemin volontairement inexistant, donné en exemple — et
    `tests/bibliotheque/main.rs` sans son préfixe `src-tauri/`. Deux renvois morts, refusés.
    Un détecteur qui n'épargne pas l'explication de son propre contournement est un bon
    détecteur.
  - **Seconde décision, vingt minutes plus tard, ses mots : « Oui, jette le cache ».** Question
    posée : « Je fais supprimer le cache de 289 Mo en migrant, et garder le reste ? » Donc la
    migration jette `noir/smb_buffer/` après un échange réussi et vérifié, et **lui seul** — c'est
    `migration/cache_v1.rs`, nouveau module qui porte le nom du dossier (une seule orthographe
    dans le projet : `inventaire::IGNORES` le reprend de là, parce qu'un dossier « ignoré » sous
    un nom et « supprimé » sous un autre est la faute d'INV-06 sur un chemin qui mène à un
    `remove_dir_all` chez cinquante personnes).
  - **Le périmètre a été tenu au mot, et c'est le point qui compte.** Trois autres fichiers de
    `noir/` portent le mot *cache* — `tracks_cache.json` (1,7 Mo), `added_dates_cache.json`,
    `network_scan_cache.json` — et ne sont pas jetables : c'est l'état de la bibliothèque V1, dont
    les **3 443 pistes** de Thomas, donc c'est précisément ce qui rend le retour arrière utile.
    Les supprimer aurait vidé le filet qu'il venait de décider de garder, pour 4 Mo. Une
    suppression chez quelqu'un ne s'étend pas par déduction : ce qui n'a pas été arbitré n'est
    pas couvert, et un test l'assure maintenant.
  - **Un cache qui résiste ne fait pas échouer la migration** : il coûte 289 Mio, pas une donnée.
    Éprouvé en retirant le droit d'écrire sur `noir/` — on peut encore lire, donc copier, mais
    plus supprimer. (Le test rend les droits **avant** ses assertions : sans ça, un échec laisse
    un dossier temporaire non effaçable derrière lui.)
  - **La suppression du cache est entrée dans l'ordre d'INV-25**, au rang qu'avait celle du
    dossier, et le détecteur de forme **distingue les deux suppressions** — sans quoi INV-26
    passerait au vert sur la faute exacte qu'il existe pour voir.
  - **Et `migration/mod.rs` est à 400 lignes sur 400.** Troisième point chaud du dépôt, après
    `library/repository.rs` (398) et le feu `tests/demarrage.rs` (découpé ce soir). Deux
    paragraphes d'en-tête ont été rapatriés dans l'ADR 0014 et dans `cache_v1.rs` pour y entrer —
    c'est-à-dire que le détail est allé là où il appartenait, ce qui est le bon effet de la
    règle, mais la marge est nulle. Noté dans l'encadré de `check-sizes.sh`.
  - **Un nom de test est devenu faux et a été changé** : `un_dossier_v1_complet_se_migre_et_
    lancien_disparait` → `..._et_lancien_est_conserve`. Un nom de test qui ment est une
    affirmation de plus à retourner, et personne ne la relit.
- **2026-11-25** (soir, suite) : **le NAS devient visible.** 91 % de la bibliothèque de Thomas est
  sur son NAS — 3 137 pistes sur 3 443 — et V2 n'affichait que les 305 locales. V2 lit maintenant un
  partage SMB directement (`libsmbclient` via `pavao`), reprend la source `<NAS>` du
  `network_sources.json` de V1 **avec son identifiant**, et un scan fait entrer ses pistes dans la
  même base SQLite que les locales. ADR [0016](adr/0016-la-part-reseau-de-la-bibliotheque.md)
  (acceptée) et **[0015](adr/0015-nom-de-service-keychain-pour-les-mots-de-passe-smb.md)
  (proposée — une question posée à Thomas, pas une décision prise)**. `./check` vert : **27
  invariants** dont 11 actifs, **187 tests Rust** (139 au début de session, +48), **93 tests
  d'architecture et unitaires** (+2) et **18 comportements verts sur 36** dans la suite UX (+5
  tests, le compte des 24 comportements portés ne bouge pas : 6). Protocole de test à la fin de
  cette entrée.
  - **INV-27 est née, et elle est 🔴.** `Depot::appliquer` efface toute piste de son périmètre
    qu'il n'a pas revue — c'est ce qui fait disparaître un fichier supprimé. Avec deux
    provenances dans la même base, **le premier scan de disque aurait effacé les 3 137 pistes du
    NAS**, et le premier scan réseau les 305 locales. La règle n'est pas une phrase mais un type :
    `scan::Perimetre` n'a **aucune variante « tout »**, donc le dépôt ne peut pas oublier de
    restreindre. Le périmètre d'une source est le *préfixe* de ses URI, slash final compris — et
    le test l'éprouve avec `dcdd24af` contre `dcdd24af-bis`, parce que sans ce slash une source
    effacerait les pistes de sa voisine.
  - **Et le second volet d'INV-27 est un défaut PRÉ-EXISTANT, trouvé en écrivant son test et pas
    en relisant le code.** Un dossier que le serveur **refuse de lister** n'est pas un dossier
    vide : le parcours le journalisait et personne n'en tirait la conséquence, donc un partage
    momentanément inaccessible — ou une racine de disque éjectée, et Thomas n'en a qu'une —
    **faisait effacer ses pistes**. C'est mot pour mot ce que B17 dit depuis V1 (« un dossier
    absent ne doit pas faire perdre la bibliothèque entière ») ; la conséquence n'en avait jamais
    été tirée. D'où `scan::Conclusion` : un parcours qui a sauté quelque chose rend `Partielle`,
    et rien ne disparaît ce tour-là. Le seul coût est de voir une suppression au scan **suivant**.
    La leçon est sur la méthode : le test a été écrit *avant* de savoir ce qu'il trouverait, et
    c'est lui qui a trouvé.
  - **INV-03 quitte la dette, et c'était un découpage à faire, pas un outil à installer.** Sa
    couverture disait « planifiée (phase 5) — conteneur Samba + proxy à injection de panne »
    depuis le départ. Il a suffi de séparer la **réaction** à une connexion périmée de sa
    **cause** : `reessayer_une_fois` prend deux fermetures et ne connaît ni SMB ni le réseau, donc
    elle s'éprouve par injection de panne, sans NAS et sans conteneur. Quatre cas, dont les deux
    qu'on oublie : un échec persistant **ne boucle pas** (une boucle « jusqu'à ce que ça marche »
    transformerait un NAS éteint en attente infinie — W005 par le mauvais bout), et une
    reconnexion qui échoue remonte **sa** cause, sinon l'utilisateur lit « session périmée »
    alors que son mot de passe est refusé. **Une couverture « planifiée » peut cacher un
    découpage, pas seulement un outil manquant** — ça valait d'être relu sur les sept restantes.
  - **Le détecteur muet d'INV-04 est devenu bavard, à la date qu'il avait écrite.** Son
    commentaire disait : « la phase 5 le rendra bavard, et c'est à ce moment-là qu'il faudra lui
    ajouter une assertion sur la matière réelle, c'est-à-dire sur le vrai appel au Keychain ». La
    condition est remplie, les assertions sont écrites — dont la plus utile : la faute de V1
    (`unwrap_or_default()` sur un mot de passe) est **injectée dans le texte du fichier réel**, à
    l'endroit exact où elle se produirait. Un auto-test ne prouve que ce qu'on a inventé.
  - **Trois affirmations du brief vérifiées avant d'être crues, dont une fausse.** (1) « L'écart
    apparent » entre le préfixe du cache de V1 (`…/music/LOSSLESS`) et `remote_path`
    (`/LOSSLESS/complete`) n'en est pas un : le premier est juste plus court, et **3 137 des
    3 137** entrées commencent par `…/music/LOSSLESS/complete/`. (2) Le format d'URI est bien
    `smb://{id}/{partage}/{chemin}`, lu dans `walk_smb_audio_files` de V1 et épinglé par un test
    qui rejoue un chemin réel, caractère pour caractère. (3) En revanche, « ~12 ms par fichier en
    SMB, c'est écrit dans `docs/MESURES-V1.md` » — **ce chiffre n'y est pas**. Il est repris comme
    estimation, et dit comme telle dans l'ADR 0016 § 3 : la mesure réelle se fera au premier scan.
  - **Le cache de scan de V1 n'est pas repris, et c'est le choix le plus discutable de la
    session.** Ses 3 137 métadonnées déjà extraites auraient rendu le premier scan quasi
    instantané. Écarté sur trois chiffres : **42 entrées sur 3 137 n'ont ni codec ni durée** (V1
    n'a pas su les lire), et la passe de vérité du 2026-11-23 avait relevé **182 écarts sur 306
    fichiers dont un seul donnait raison à V1** — reprendre ce cache, c'est importer 181 écarts
    connus sur 91 % de la bibliothèque, contre INV-07. Le prix est un premier scan de quelques
    minutes. **Contrepartie assumée : NAS éteint, la bibliothèque réseau n'apparaît pas** ; c'est
    inscrit comme décision ouverte dans l'index des ADR plutôt que tranché en passant.
  - **Lire l'en-tête d'un fichier distant est légitime pour trois formats et faux pour trois
    autres.** FLAC (STREAMINFO), WAV (chunk `data`) et AIFF (COMM) portent leur durée dans
    l'en-tête ; MP3 sans Xing la **déduit de la taille du fichier**, M4A peut avoir son `moov` à la
    fin, et OGG Vorbis la lit sur la **dernière** page. Les lire partiellement donnerait une durée
    *plausible et fausse* — le pire mode de défaut. Ils sont donc lus en entier : 82 MP3 + 19 M4A
    sur 3 443 pistes, soit 3 %. Et ce n'est pas une affirmation : le test tronque **chaque fixture
    du dépôt** et compare champ par champ, **plus une contre-épreuve** — au moins un format exclu
    doit vraiment trahir sa durée, sinon la liste des autorisés serait une décoration.
  - **`pavao::list_dirplus` rend taille et date par dossier**, là où V1 n'avait rien (ses 3 137
    entrées de cache portent toutes `size: 0, modified: 0`). Le scan différentiel d'une source
    distante devient donc réel, sans payer un `stat` par fichier — et quand le serveur ne répond
    pas à `readdirplus`, le repli garde le comportement de V1 : une piste connue n'est pas relue.
  - **Un identifiant de source ajoutée dans V2 est DÉRIVÉ de l'hôte, du partage et du chemin**, pas
    tiré au hasard. Ajouter deux fois le même partage rend la **même** source. La raison a été
    trouvée dans le trousseau de Thomas : il contient un mot de passe orphelin
    (`1c420320-…`) pour une source qui n'existe plus — la trace d'une source recréée, donc d'une
    bibliothèque qui avait perdu ses chemins.
  - **Le mot de passe de Thomas est bien dans son trousseau, sous son identifiant actuel.**
    Vérifié sans lire aucun mot de passe (`security find-generic-password` sans `-w`) : le service
    `com.tdugue.noir.smb` porte deux comptes, dont `dcdd24af-…`. La cascade de lecture le trouvera
    donc, et **il ne retape rien**. En revanche un dialogue macOS d'autorisation est attendu une
    fois, parce que l'ACL d'une entrée est liée à la signature du binaire : c'est dit dans le
    protocole ci-dessous, parce qu'un dialogue de mot de passe inattendu ressemble à de
    l'hameçonnage.
  - **Le glob `src-tauri/src/keychain*` de `tools/zones-interdites.txt` ne couvrait rien** le jour
    où le premier vrai appel au trousseau est arrivé : il s'appelle `network/identifiants.rs`, en
    français comme le reste du code. Une liste de chemins écrite avant le code qu'elle protège vise
    le nom qu'on imaginait. Corrigée, dans les deux fichiers que `check-zones.sh` apparie.
  - **`brew install samba` devient nécessaire pour compiler** — le `build.rs` de `pavao-sys`
    panique sinon — donc une étape de CI, et la dette INV-18 / PLAT-6 est désormais **réelle** :
    le binaire se lie à `/opt/homebrew/opt/samba/lib/libsmbclient…`, et sans `dylibbundler` suivi
    du retrait des `LC_RPATH` dupliqués, l'app crashera au lancement sur **tout Mac sans
    Homebrew** — c'est-à-dire partout ailleurs que sur la machine de développement. C'est
    exactement le piège que V1 a payé ; il est écrit, daté phase 6, et il n'est pas nouveau.
  - **Deux fichiers ont atteint leur limite et le découpage existait déjà.** `repository.rs`
    (398/400) a cédé ses réglages à `library/reglages.rs` — les trois tables qui ne sont pas des
    pistes — et l'application d'un inventaire à `lignes.rs`, qui était déjà le seul autre fichier
    autorisé à écrire une ligne de piste. **Aucune dérogation n'a été ajoutée au détecteur
    d'INV-06** : vérifié, et pas supposé.
  - **Vérification sur les données réelles de Thomas, deux fois.**
    `tools/verifier-migration-reelle.sh` passe toujours (2 443 fichiers, original intact) et montre
    la nouvelle ligne `sources réseau de V1 reprises : sources: 1, incompletes: 0`. Et sur une
    **copie de son `hean/` actuel** — base en schéma 2, 305 pistes — la séquence de démarrage
    applique la migration 3, reprend `<NAS>` avec son identifiant `dcdd24af-…`, laisse ses
    305 pistes intactes, et ne rejoue pas la reprise de `config.json` (`deja_faite: true`).
  - **Ce qui n'est pas fait, et qui n'est pas un oubli** : la lecture audio depuis le NAS (le
    backend CoreAudio n'existe pas — du streaming ne serait démontrable par rien), les pochettes
    SMB, la découverte mDNS. V009, W005 et W007 restent *à porter*, chacun pour une raison écrite
    en tête de `tests/ux/reseau.test.ts` — W007 en particulier, parce que ce qui est prouvé est
    qu'une bibliothèque entièrement distante se charge et se regroupe, pas qu'elle « s'affiche sur
    la home » : la home n'existe pas.

### Protocole de test — la part réseau (2026-11-25)

À suivre sans moi. **Le NAS doit être allumé** (vérifié joignable ce soir : `<NAS>.local:445`
répond).

```bash
cd $HOME/Documents/Thomas/heanV2 && npm run tauri dev
```

1. **Au lancement**, la fenêtre affiche une section **« NAS et sources réseau »** avec une ligne
   `<NAS> — smb://<NAS>.local/music/LOSSLESS/complete · utilisateur admin`. Elle vient de
   ta configuration V1, reprise automatiquement. En bas, la bibliothèque annonce **305 pistes**.
   → *Échec* : aucune source listée. Alors la reprise n'a pas eu lieu — regarde le journal pour une
   ligne `network_sources.json de V1 illisible`.
2. **Clique « Scanner cette source »** sur la ligne `<NAS>`. N'écris rien dans le champ « Mot de
   passe » : ton mot de passe est déjà dans le trousseau macOS et Hean va le relire.
3. **macOS va demander une autorisation**, une fois : « Hean souhaite utiliser des informations
   confidentielles stockées dans *com.tdugue.noir.smb* ». C'est attendu, et c'est bien Hean qui
   demande — clique **« Toujours autoriser »**. (Pourquoi : l'autorisation d'une entrée du trousseau
   est liée à la signature de l'application, et cette build de développement n'est pas signée comme
   la V1 installée. Détail dans l'ADR 0015.)
4. **Attends.** Le premier scan lit l'en-tête de chaque fichier sur le NAS : compte **environ deux
   minutes** pour 3 000 pistes. La fenêtre dit « Scan en cours… » et reste utilisable — la liste des
   pistes continue de répondre pendant ce temps.
5. **Quand c'est fini**, la ligne « Scan réseau terminé : N pistes ajoutées… » apparaît, et le compte
   en bas de fenêtre passe de 305 à **un nombre proche de 3 442**.
   → *Ce qui signalerait un échec* : un compte qui reste à 305 ; un compte qui **descend** sous 305
   (ce serait INV-27 cassé — dis-le-moi tout de suite) ; un message d'erreur rouge en haut de la
   fenêtre, qu'il faut me recopier tel quel.
   → *Ce qui est normal* : quelques dizaines de « fichiers illisibles ». V1 en avait **42** qu'elle
   n'a jamais su lire.
6. **Reclique « Scanner cette source ».** Le second scan doit durer **quelques secondes** et annoncer
   « 0 piste ajoutée, 0 modifiée, 0 disparue » : il ne relit aucun fichier.
   → *Échec* : un second scan aussi long que le premier. Le scan différentiel ne marche pas.
7. **Facultatif, si tu veux éprouver le filet** : éteins le NAS, et relance « Scanner cette source ».
   Tu dois obtenir une **erreur** — pas une bibliothèque qui retombe à 305 pistes. Rallume, rescanne,
   tout revient.

- **2026-11-25** (fin de soirée) : **relecture du NAS par `invariant-guardian`, et ses cinq
  suites.** Verdict : AVERTISSEMENT — aucune règle cassée, mais **trois mécanismes 🔴 plus
  faibles que ce que leur texte annonçait**, plus un chemin mort. C'est exactement ce qu'un test
  ne voit pas, et les trois sont du même genre : le code était juste, les garde-fous ne
  l'étaient pas. `./check` vert : 189 tests Rust, 97 tests d'architecture et unitaires.
  - **Le détecteur d'INV-04 (🔴) ne parlait pas la langue du code, et son auto-test le cachait.**
    Il ne retenait une ligne que si elle portait `password|keychain|credential|secret` — **que de
    l'anglais** — dans un projet dont le module du trousseau s'appelle `identifiants.rs` et sa
    fonction `mot_de_passe()`. La faute de V1 réécrite en français passait donc au vert.
    **Et l'assertion « il voit la matière réelle », ajoutée le matin même, passait aussi** : elle
    injectait la faute sur `security_framework::passwords::get_generic_password`, dont le nom
    d'API tierce contient `password`. Elle prouvait que le détecteur voit la bibliothèque, pas
    qu'il voit **les appelants** — qui sont le site réaliste de la faute, et où un `?` remplacé
    par `.unwrap_or_default()` ferait tenter au NAS une connexion anonyme. Corrigé des deux
    côtés : la liste de mots porte les deux langues, et l'injection porte sur l'appel de
    `network/mod.rs`. La leçon est entrée dans le skill : **un détecteur de mots doit parler la
    langue du code qu'il lit, et une injection se fait chez l'appelant.**
  - **`pub(super) conn` avait élargi la surface d'écriture de `tracks` sans que rien ne le voie.**
    Trois règles Rust surveillaient le littéral `excluded_paths`, la clé de V1 et l'appel à
    `lignes::inserer` ; aucune ne voyait un `DELETE FROM tracks` écrit via `self.conn` dans un
    autre fichier de `library/`. Il n'y avait pas de faute — vérifié — mais la liste de deux
    fichiers autorisés n'était épinglée par rien. **Quatrième règle Rust ajoutée** : le nom de
    table ne se nomme que dans `repository.rs` et `lignes.rs`, avec son auto-test (une requête,
    pas une phrase) et son assertion de matière réelle. Le découpage reste bon ; c'est sa
    contrepartie qui manquait.
  - **INV-27 était éprouvée, son CÂBLAGE ne l'était pas** — et c'est la leçon d'INV-24, reparue
    dans le test qui venait de faire naître INV-27. `scanner_le_nas` réassemblait les trois temps
    à la main, parce que `scanner_une_source` fabriquait son client et lisait le trousseau en
    interne. Donc `Perimetre::Source(uri::prefixe(…))` et `Conclusion::depuis(…)` n'étaient
    couverts par rien : écrire le préfixe **sans son slash final**, ou `Conclusion::Complete` en
    dur, faisait disparaître des pistes et **les huit tests restaient verts**. `scanner_avec`
    prend maintenant la fabrique du partage, et les tests appellent **la** fonction. Vérifié par
    injection, pas par raisonnement : le préfixe sans slash fait rougir **cinq** tests, et
    `Conclusion::Complete` en dur fait rougir celui du dossier refusé.
  - **Une source en accès invité ne pouvait jamais être scannée.** Le mot de passe était lu
    inconditionnellement, alors que `client.rs` ignore utilisateur et mot de passe quand
    `invite` est vrai : la source échouait sur « aucun mot de passe pour la source … — l'ouvrir
    dans Hean et le saisir à nouveau », un message qui envoie chercher au mauvais endroit pour
    une donnée dont personne n'avait besoin. `mot_de_passe_si_necessaire` est une fonction et non
    deux lignes dans une fermeture **pour qu'elle s'éprouve** : la fermeture, elle, fabrique un
    vrai client SMB.
  - **Et le trou de `tests/ux/` : cinq tests tournaient sans que personne ne lise leur verdict.**
    `check-comportements.mjs` ne lisait l'état que des titres citant un `Vxxx`/`Wxxx`, et
    `vitest.config.ts` n'inclut de `tests/ux/` que `contrat-complet.test.ts`. Les cinq tests de
    `reseau.test.ts` — le mot de passe qui descend sans remonter, la condition V004 partagée
    entre les deux chemins de scan, l'identifiant dérivé — pouvaient donc **tous rougir sans
    faire bouger `./check`**. C'est le trou qui a fait naître ce script, reparu **dans ce
    script**. Troisième moitié de sa règle : un test de `tests/ux/` qui ne cite aucun
    comportement est un test ordinaire, il doit passer. Éprouvé par injection.
  - **Ce que la relecture a confirmé sans rien à signaler** : PLAT-2 (un seul verrou de process,
    `pavao` importé dans un seul fichier, l'ancien client relâché avant d'en créer un neuf),
    INV-03, INV-21, INV-23, la règle de zone, les 400 lignes, et les comptes d'invariants.
  - **Une note de contexte qui dépasse cette branche** : le *pourquoi* d'INV-21, INV-25 et INV-26
    est en partie écrit sur « chez ~50 testeurs », un chiffre qui ne correspond à rien. Les
    règles ne bougent pas — leur mode de défaut est le même pour un seul utilisateur — mais si
    cette remise à plat se fait, **ces trois textes doivent la recevoir sans perdre leur
    pourquoi** : c'est précisément comme ça qu'une règle finit par paraître arbitraire, puis
    supprimée. Signalé, pas corrigé ici.
- **2026-11-25** (nuit) : **le premier scan réel du NAS, et les deux défauts qu'il a révélés.**
  Thomas lance l'app, saisit son mot de passe, clique « Scanner cette source » — et obtient
  « server returned a bad file descriptor ». Il ressaisit son mot de passe. **Quatre fois.**
  Les deux défauts sont du même genre : le code marchait, et personne ne pouvait le savoir.
  - **Ce que la sonde a établi avant toute hypothèse.** `src-tauri/examples/sonder-smb.rs`,
    écrit pour l'occasion et gardé : il lit le mot de passe par le même chemin que l'app (donc
    sans jamais l'afficher — il n'en dit que la longueur) et essaie une matrice de
    combinaisons. Verdict : **la connexion marchait**. `list_dir("/LOSSLESS/complete")` au
    niveau du partage rend **419 entrées**, `list_dirplus` aussi, avec ou sans domaine. Donc ni
    le mot de passe du trousseau, ni le chemin, ni le format d'URI n'étaient en cause — ce que
    trois heures de lecture de code n'auraient pas dit.
  - **Défaut n° 1 (🔴) — la connexion en cache ignorait les identifiants.** `avec()` réutilisait
    la connexion dès que **l'hôte et le partage** correspondaient. Donc la première saisie
    fautive ouvrait une session refusée par le NAS, et **corriger le mot de passe ne changeait
    rien** : la connexion fautive restait dans le `static` pour toute la durée de l'application.
    L'empreinte des six champs d'identité (hôte, partage, utilisateur, domaine, invité, mot de
    passe) entre maintenant dans la question « est-ce la bonne connexion ? ». Et une connexion
    qui a échoué **deux** fois ne reste plus en cache : sans ça, l'opération suivante repayait
    une tentative perdue avant de reconnecter.
  - **Et c'est INV-03 qui l'a masqué, ce qui est la leçon la plus désagréable de la soirée.**
    La reprise sur connexion neuve jetait la session fautive et en ouvrait une bonne — donc le
    scan **finissait par passer, au coup d'après**. Un garde-fou 🔴 a rattrapé un défaut sans le
    signaler : il a transformé « ça ne marche pas » en « ça marche une fois sur deux », qui est
    plus difficile à diagnostiquer que la panne franche. Le `WARN` par tentative perdue était
    bien écrit dans le journal, et il n'a pas suffi à faire voir la cause. **Une reprise qui
    réussit en silence mérite d'être comptée, pas seulement journalisée** — noté comme règle
    candidate, pas écrit comme invariant : c'est à Thomas de dire si ça en est un.
  - **Défaut n° 2 — le message d'erreur.** `libsmbclient` ne dit pas *pourquoi* un `opendir`
    échoue, et `pavao` traduit tous les cas par « server returned a bad file descriptor ». Rien
    là-dedans ne distingue un mot de passe refusé d'un droit manquant ou d'un dossier disparu —
    d'où les quatre saisies. La règle appliquée depuis : **quand la cause n'est pas récupérable,
    on ne la devine pas, on nomme les possibilités dans l'ordre où il faut les vérifier**, et on
    dit que le NAS a répondu pour que personne ne cherche du côté du réseau. C'est
    `network::erreur::Erreur::Racine`, et c'est **éprouvé par un test** : un message d'erreur est
    une fonctionnalité, il s'écrit et se vérifie comme telle.
  - **Trois fichiers ont atteint 400 lignes dans la même passe**, et chaque découpage suivait une
    frontière qui existait déjà : la reprise d'INV-03 part dans `reprise.rs` (elle ne connaît ni
    SMB ni le réseau, c'est ce qui la rend testable), et les erreurs dans `erreur.rs` (parce que
    l'une d'elles a coûté une soirée, et qu'un message pareil mérite sa place). La limite a fait
    son travail une troisième fois.
  - **LE SCAN EST PASSÉ : 3 421 pistes, dont 3 116 distantes et 305 locales.** Lancé à
    21:58:56, commité à 22:34:57 — **36 minutes**, soit **~690 ms par fichier** là où cet ADR
    estimait 41 ms. Formats : 3 320 FLAC, 81 MP3, 18 ALAC, 1 WAV, 1 AAC.
    **L'estimation était fausse d'un facteur 17, et la raison vaut mieux que le chiffre** : elle
    comptait le **débit** (1 Mio à 36 Mo/s) là où le coût réel est la **latence**. Un en-tête de
    1 Mio n'est pas un transfert, c'est un aller-retour — ouvrir, lire, fermer — et une centaine
    de fichiers lus en entier par dessus. « Combien d'octets ? » ne prédit rien sur un NAS ;
    « combien d'allers-retours ? » si. L'ADR 0016 §3 porte désormais la mesure : il le demandait
    lui-même (« c'est elle qu'il faudra écrire ici »), et **seul ce chiffre y a changé** — la
    décision est intacte. C'est la seule retouche d'un ADR accepté de cette session, et elle est
    signalée ici pour que Thomas puisse l'écarter.
  - **Les 21 fichiers que V2 n'a pas su lire sont un SOUS-ENSEMBLE des 42 que V1 ratait.**
    Vérifié en croisant la base de V2 avec le `network_scan_cache.json` de V1 : **zéro** fichier
    que V1 lisait et que V2 rate, et **21 fichiers que V1 ratait et que V2 lit** — exactement
    des `.m4a` et des `.mp3`, c'est-à-dire les formats que V2 lit **en entier** là où V1 se
    contentait de 512 Kio d'en-tête. La règle de l'ADR 0016 §3 a donc un effet mesurable, et
    dans le bon sens. Les 21 qui restent sont une grappe de doublons de téléchargement (« 01 -
    Manchild (4).flac », « 01 Manchild (3).flac »…) que **deux lecteurs différents, dans deux
    bibliothèques différentes, refusent** : ce sont des fichiers abîmés sur le NAS, pas un
    défaut de lecture. Ça se dit à Thomas, ça ne se corrige pas dans le code.
    ⚠️ **Et il reste un écart d'UNE piste locale**, antérieur à cette session : `MESURES-V1.md`
    §1 compte 306 fichiers locaux, la base de V2 en a 305. 3 443 − 3 421 = 22 = 21 distants +
    ce 1. Non élucidé, non touché.
  - **Et une limite de conception que ce scan réel met en évidence, sans qu'elle soit un
    défaut de ce soir** : tout l'inventaire est appliqué en **une seule transaction, à la
    fin**. C'est ce qui garantit qu'une bibliothèque n'est jamais à moitié écrite — et ce qui
    fait qu'une coupure réseau à la 3 000ᵉ piste perd les vingt minutes précédentes. Avec un
    scan de deux minutes la question ne se posait pas ; avec un scan mesuré à **plus de vingt
    minutes**, elle se pose. Deux pistes, à trancher et non à improviser : appliquer par lots
    (un dossier, un commit), ou garder la transaction unique et ajouter une reprise. Noté comme
    décision ouverte, parce que le choix change ce que « la bibliothèque n'est jamais à moitié
    écrite » veut dire.
  - **Mon `./check` a rechargé la page de Thomas pendant son scan.** Son serveur Vite surveille
    toute la racine du projet, worktrees de session compris, et ma reconstruction y a réécrit
    `dist/index.html`. Le scan Rust a continué — il vit dans le backend, et la transaction
    n'arrive qu'à la fin — mais sa fenêtre a perdu l'affichage. **C'est la même famille que la
    garde de `tests/architecture/_lecture.ts` sur les dépôts imbriqués** (`./check` rouge en
    local, vert en CI) : un worktree **dans** la racine du projet n'est pas invisible pour les
    outils qui surveillent cette racine. À savoir pour toute session qui travaille pendant qu'une
    autre fait tourner l'app.

- **2026-11-25** (nuit, réduction du harnais) : **26 000 lignes d'outils et de documents pour
  5 530 d'application** — un audit mené par un modèle extérieur a mis le chiffre sur la table, et
  Thomas a tranché (ADR 0017). Le harnais est **gelé** ; quatre chantiers planifiés passent en
  « à rouvrir quand le son sort ». Les 27 fiches d'invariants quittent `SKILL.md` pour
  `CATALOGUE.md` : le péage de lecture d'une session de code tombe de **617 à 222 lignes**, et le
  bandeau de `check` de 95 à 27. Règle qui le justifie : **ce qu'un test applique ne s'écrit pas
  pour être lu** — restent sous les yeux les pièges de plateforme, que rien ne prouvera jamais.
  Deux plafonds entrent dans `./check` (entrée de journal ≤ 15 lignes, ADR ≤ 1 page), appliqués
  à partir d'aujourd'hui seulement : recadrer les entrées passées falsifierait un relevé.
  **Et une prémisse fausse a été effacée des documents actifs** : la bêta V1 n'a jamais été
  distribuée, il n'y a aucun utilisateur. Les « ~50 testeurs » avaient déjà faussé deux
  raisonnements le jour même. Les ADR 0001, 0003, 0004 et 0010 reposent dessus et restent
  intacts — on ne modifie pas un ADR. Deezer devient obligatoire, WiFi Sync sort du périmètre.
  Suite : **le son**, avec un jalon à 14 jours.

- **2026-11-26** (trousseau) : **ADR 0015 tranché par Thomas — « un nom propre à la V2 ».**
  `SERVICE` ne vaut plus que `com.tdugue.hean.smb` ; le nom de V1 n'est plus lu, et rien n'est
  écrit ni supprimé sous lui — les deux entrées du trousseau de Thomas restent intactes.
  **Le coût annoncé était déjà payé** : son mot de passe était sous le nom de V2 depuis la
  veille, et son journal de 01:01Z le prouve (scan différentiel de 32 s, aucune saisie).
  Troisième estimation de ce coût, première mesurée ; les deux fausses penchaient du même côté.
  **`invariant-guardian`, deux fois.** Premier tour : mon assertion anti-« noir » suivait un
  `assert_eq!` sur la même valeur, donc inatteignable alors que je l'annonçais éprouvée ; « la
  dernière chaîne à dire noir » était faux ; le bras « lu mais vide » n'était éprouvé par rien
  (INV-04 🔴) ; la sonde fabriquait un mot de passe vide, donc une dizaine d'échecs d'auth.
  **INV-28, règle de Thomas** (🟡) : un chiffre montré à l'utilisateur dit sur place s'il est
  mesuré ou estimé — née de « deux minutes » annoncées pour un scan de 36 min, et de ce coût
  chiffré faux deux fois. Tenue par `chiffres-annonces.test.ts`. Second tour : « la fenêtre est
  la ligne » n'était tenu par aucune assertion (l'élargir laissait tout vert) et mon renvoi
  « §5 » était faux là où « §3 » était juste. D'où deux assertions, et une règle de plus.

- **2026-11-26** (passe) : **le bit-perfect est un état affiché, pas une propriété permanente**
  — ADR 0018, tranché par Thomas en corrigeant une analyse fausse. Le repli de fréquence du DAC
  est voulu ; ce qui est interdit, c'est de rééchantillonner **sans le dire**. La formule
  « bit-perfect = pas de resampling » circulait depuis le premier jour comme un interdit absolu
  attribué à l'ADR 0002 — **qui ne dit pas ça** : 0002 tranche CoreAudio contre CPAL. Lue au pied
  de la lettre par la session qui porte la sortie audio, elle aurait fait supprimer une fonction.
  Reformulée, pas supprimée. Et la règle qui aurait évité l'erreur est écrite : **avant d'appeler
  un comportement de V1 un défaut, lire la chaîne entière et citer `fichier:ligne` des deux
  côtés** — le mécanisme est en Rust, l'honnêteté du mécanisme est en JS. Deuxième faute du même
  jour et de la même forme (l'autre : un coût de mot de passe annoncé sans regarder le trousseau).
  Corollaire demandé par Thomas : vérifier ce qu'il dit de V1 comme n'importe quelle affirmation.

- **2026-11-26** (le son sort) : **la sortie audio est portée** — les 1 993 lignes de
  `coreaudio_backend.rs` + `coreaudio_stream.rs` de V1 redécoupées en 13 fichiers sous
  400 lignes, le long des coutures de V1 (HAL, périphériques, fréquence, mode exclusif,
  cache, routage, AudioUnit, callback), PLAT-1 compris. Hean joue une piste locale, un album
  sans trou, pause, déplacement, volume, sortie, mode exclusif.
  **Et une leçon payée dans la session même** : j'avais pris le repli de fréquence de V1 pour
  un défaut et commencé à le « corriger » en refusant la lecture. C'est un comportement
  **voulu** — V1 l'affiche (`audio_engine.rs:540` → `playback.js:862`, deux champs source et
  sortie, classe `resampled` cyan et non rouge), ce que le Rust seul ne montre pas. D'où la
  règle : **avant d'appeler un comportement de V1 un défaut, lire la chaîne entière, Rust ET
  JS.** Le repli est donc porté tel quel, avec son indicateur. Deux écarts restent : le flux
  est déclaré en **entier 32 bits** (ADR 0007 ; vérifié, l'AUHAL l'accepte), et **les trous
  dans le son sont comptés** — après correction, car le compteur comptait aussi chaque fin
  d'album et chaque déplacement, et un indicateur qui crie au loup se fait retirer.
  **À la charge de Thomas** : `docs/PROTOCOLE-SON.md`. **Hors périmètre** : la lecture NAS.
- **2026-11-26** (passe) : **le protocole du son envoyait Thomas sauter l'épreuve du DAC.**
  Son tableau « déjà passées » cochait les étapes **11** et **14**, qui sont deux étapes du
  bloc DAC (« un 24/192 joue sur le DAC », « le DAC retrouve sa fréquence »), alors que ses
  descriptions décrivaient tout autre chose et que deux lignes plus bas il écrivait que ce
  bloc restait à faire. Les deux lignes perdent leur numéro. Et son bloc de lancement
  envoyait encore dans le dossier de la branche, périmé depuis la fusion de la #25. Le repli
  à 96 kHz prouvé cet après-midi s'est fait sur une sortie intégrée (`id=86`, « Écouteurs
  externes », relevé au démarrage de 20:21) et non sur les haut-parleurs du Mac mini comme je
  l'avais d'abord écrit, faute de l'avoir vérifié : **Hean n'a
  encore jamais piloté le DAC**, et le document le dit maintenant.
- **2026-11-26** (masquage avant la bascule en public) : Thomas tranche de **passer le dépôt en
  public le temps de la V2** — la CI ne rendait plus aucun verdict depuis le matin, le job
  échouant en 3 s sur une annotation de facturation GitHub, et les runners standard sont gratuits
  sur un dépôt public. Mesuré : 114 runs, **232 min de runner macOS** (mur, non facturé) en cinq
  jours — c'est le nombre de runs qui coûte, pas leur durée. ADR [0019](adr/0019-le-depot-passe-en-public.md).
  Masqué : un **mot de passe app-specific Apple**, le **DSN Sentry**, l'**Apple Team ID**,
  l'e-mail personnel, le **numéro de série du FiiO JM21**, et `/Users/<compte>` → `$HOME`.
  ⚠️ **Ce que le masquage ne règle pas, mesuré sur `origin/main`** : le mot de passe Apple et le
  DSN sont dans l'arbre des **60 commits**, c'est-à-dire de tous, le fichier qui les porte étant
  là depuis le commit initial ; **37** portent l'e-mail en auteur (116 sur les branches poussées).
  Un justificatif publié ne se nettoie pas, il **se révoque** : à Thomas de le faire des deux côtés.
  **Et la leçon** : j'avais cherché le mot de passe avec un motif qui butait sur le guillemet
  ouvrant, et je ne l'ai pas vu alors que j'éditais les lignes au-dessus et au-dessous. D'où
  INV-29, proposée : aucun justificatif en clair dans un fichier suivi par git.
- **2026-11-27** (suite du masquage) : Thomas tranche le sort des 8 captures — **les retirer**.
  ADR [0020](adr/0020-les-captures-sortent-du-depot.md). Elles montraient sa bibliothèque réelle, et
  leur propre `README.md` portait la consigne depuis le 2026-11-21 : « ce dépôt est privé, il doit le
  rester, ou ces captures doivent être retirées avant toute ouverture ». Les images sortent, **le
  `README.md` reste** et porte seul, écran par écran, ce qu'elles montraient et les trois défauts
  qu'elles ont révélés — c'est cette prose que la phase 4 lira, et la série devait de toute façon
  être reprise en entier après la passe « davantage de DM Sans ».
  ⚠️ **Mesuré : les images sont dans l'arbre de 52 des 60 commits de `origin/main`.** Comme pour les
  justificatifs, retirer de `HEAD` retire de la page que GitHub montre, pas du dépôt — et une image
  ne se révoque pas. Le retrait est nécessaire, pas suffisant : réécrire l'historique ou publier un
  dépôt neuf à un seul commit sont en décision ouverte, avec leur coût mesuré.
  Autre relevé du jour : **la clé Sentry du dépôt n'est pas celle du projet courant** — le compte ne
  porte qu'une organisation, un projet et une clé, d'identifiant différent. La clé exposée est celle
  de V1, déjà morte ou sous un autre compte. L'ADR 0019 le dit maintenant : une consigne de
  révocation qui nomme la mauvaise clé fait croire le travail fait.
- **2026-11-27** (fin du masquage) : Thomas tranche la décision ouverte — **dépôt neuf**, ADR
  [0021](adr/0021-un-depot-neuf-a-un-seul-commit.md). ⚠️ **La mesure qui a tranché avec lui** :
  GitHub garde pour chaque PR une `refs/pull/<n>/head` **non supprimable** par le propriétaire. Le
  dépôt en porte 26, et **25 donnent encore** le mot de passe, le DSN et les huit captures.
  Réécrire l'historique aurait coûté 22 branches et 6 worktrees **pour ne rien nettoyer** — pire que
  ne rien faire, puisqu'on aurait cru le problème réglé. J'avais chiffré le coût de l'option, pas
  son effet. Écrit : [`PROTOCOLE-DEPOT-NEUF.md`](PROTOCOLE-DEPOT-NEUF.md), et l'historique raconté
  part avec le commit initial — `HISTORY.md` et les 21 ADR sont dans l'**arbre**, pas dans git.
  ⚠️ **Le guardian a rendu BLOQUANT sur ce protocole, deux fois à raison** : son balayage nommait le
  nom d'hôte du NAS, donc le document le **remettait** dans le dépôt ; et sa vérification d'après
  publication filtrait des noms de fichiers, donc elle aurait annoncé cinq justificatifs dans un
  dépôt déjà public. Trois fois j'ai pris la mesure facile pour la mesure demandée : 60 commits
  périmés à 14:07 par un push (61, 53), et **« zéro fichier modifié » qui ne voit pas le travail
  commité** — une branche porte +96 lignes hors de `main`, session ouverte. **Leçon** : une commande
  écrite dans un document se rejoue avant d'être commitée, comme un détecteur s'éprouve par injection.
- **2026-11-27** (le protocole son, sur le matériel de Thomas) : **neuf étapes de plus, douze
  sur vingt, et plus rien ne se teste sans matériel** (détail : `PROTOCOLE-SON.md`). Dont **3**,
  la plus importante : 3 min 15 s sans un trou ; les huit restantes exigent le DAC ou un AirPlay.
  **Échec de l'étape 5** : la barre était impossible à viser, et le moteur n'y était pour
  rien — le curseur relisait la position sondée, donc chaque relevé réécrivait sa valeur sous
  le doigt. D'où **INV-30** (🟡 ; le 29 est réclamé par l'entrée du masquage ci-dessus,
  j'arrive second) : *un contrôle dont la valeur est sondée ne se relit pas pendant qu'on le
  manipule* — et son corollaire, qui l'a rendu invisible à la relecture : **un deuxième
  contrôle de la même forme qui marche ne prouve rien sur le premier**.
  **INV-28 étendue**, sur décision de Thomas : `VISEE_TENUE_MS = 300` lui était invisible, sa
  grammaire exigeant l'unité collée aux chiffres. **Décision ouverte** : changer de sortie
  dans Hean peut laisser le son inaudible — macOS garde un volume **par périphérique**, le
  moteur n'écrit jamais le volume matériel, et l'app affiche « 100 % ». **Leçon de procédé** :
  j'ai poussé quatre commits après la fusion en squash de la #25, donc hors de main ; le test
  de Thomas n'a réussi que parce que mon Vite tenait le port 1420.
- **2026-11-28** (même session, chantier à part) : **les 91 % de la bibliothèque qui vivent sur
  le NAS se jouent**, éprouvé sur le matériel de Thomas le soir même. Le lecteur n'en jouait
  que 9 %. Thomas a tranché la **lecture en direct, sans fichier temporaire** — ADR
  [0022](adr/0022-la-lecture-nas-se-fait-en-direct.md), qui écarte le progressif de V1 sur un
  défaut **mesuré** : le nettoyage de `smb_buffer` ne nettoyait pas. ⚠️ `pavao::SmbFile`
  emprunte le client, qui vit sous le mutex de PLAT-2, donc le cache de blocs n'est **pas** une
  optimisation mais une condition — deux tests comptent les ouvertures.
  **Étape 19 passée** : 5 min 52 s d'un 24/192 du NAS (~1,1 Mo/s à soutenir), enchaînement avec
  renégociation 192 → 44,1 kHz, **zéro trou**, son parti 112 ms après l'ouverture. Treize
  étapes sur vingt-deux. ⚠️ **Deux leçons de procédé, payées le même soir.** (1) **Ce journal
  est en ajout seul, et condenser se fait DANS ses propres lignes** : ma réécriture de cette
  entrée remplaçait une plage allant jusqu'à la fin du fichier, et elle a **emporté l'entrée
  voisine d'une autre session** — relevé par elle, restauré depuis `origin/main`. (2) Quatre
  commits poussés sur des branches fusionnées en squash n'ont jamais atteint main : vérifier
  **après** le push qu'on est ancêtre de `origin/main`, et une branche neuve par incrément.
- **2026-11-28** (distiller les trois études de marché) : écrit
  [`bootstrap/01-produit/MARCHE.md`](../bootstrap/01-produit/MARCHE.md), une page, 8 sections — ce qui
  est utilisable dans les ~470 lignes de `recherche/`, et ce qui ne doit **pas** être cité (le chiffre
  de 82 800 € ; les TAM/SAM/SOM annotés *Low confidence* par l'étude elle-même ; la section marque,
  écrite pour « Noir », jamais rejouée pour « Hean »). `NON-GOALS.md` y renvoie. Aucun ADR : rien à
  décider ici. **Trois écarts entre les études**, qu'aucune des deux ne signale : Audirvana Studio
  (deux prix), JRiver (trois), Roon annuel (deux) — les deux valeurs sont écrites exprès, avec leur
  source. **Le relevé de audirvana.com du jour** (session appelante) en tranche une et **corrige trois
  lignes** de la lecture d'origine : Origin est à 149,99 € (pas 119,99 €), son UI n'est plus datée
  (Origin 3.0), et il lit un NAS — par un CorePlayer installé **sur** le NAS. D'où le chiffre le plus
  fort du document, qui n'était dans aucune étude : **69 € EQ compris contre 219,99 €** chez Audirvana
  (Origin + « Signal Processing Suite »). **Trou confirmé par grep** : zéro ligne de licence, d'essai
  ou d'activation dans V1 — « même feature set » ne donne pas un produit vendable. `CLAUDE.md` **non
  touché** : 149/150 lignes, le budget ne permettait plus un renvoi.
- **2026-11-28** (les trois trous d'une rétrospective des sept premiers jours) : **(1)** les quatre
  contrôles du « dernier balayage » de [`PROTOCOLE-DEPOT-NEUF.md`](PROTOCOLE-DEPOT-NEUF.md) §3
  deviennent un test d'architecture, **INV-29 🔴**, et les aiguilles nommées vivent **hachées** (ADR
  [0027](adr/0027-les-aiguilles-nommees-vivent-hachees.md)) — quatre données sensibles sont entrées
  dans un dépôt **public depuis sa création** en une semaine, et les quatre sont sorties par une
  relecture, jamais par une vérification. **(2)** `./check` pose `core.hooksPath` (`--worktree`) : le
  pre-commit attendait depuis le 21 une commande jamais tapée, donc **81 commits sont passés sans
  lui**. La régénération reste hors de `--fast` : **1 min 43 à froid** contre 1,4 s à chaud. **(3)** le
  journal va sur le disque (ADR [0028](adr/0028-le-journal-va-sur-le-disque.md)) : il coûtait un
  aller-retour humain par test matériel. ⚠️ **Cinq verts imméritée, dont quatre dans mon propre
  diff.** Côté protocole : `\b` en **ERE POSIX** ne matche jamais (zéro sans rien lire depuis le 27),
  et la casse. Les miens, relevés par `invariant-guardian` : un **registre d'empreintes vide** est un
  détecteur muet (6ᵉ variante d'« éprouver un détecteur »), l'exception « chemin » avalait un secret
  base64 sur deux, le garde du journal n'était **jamais** lâché (`App::run` ne rend pas la main, et
  `panic = "abort"`) d'où l'écriture **synchrone**, et mon `hooksPath` s'imposait à cinq chantiers.

- **2026-11-28** (phase 6 — un Hean installable) : `./scripts/release.sh [--test]` fabrique un
  DMG signé. Le piège de V1 était intact et **mesuré** : le binaire liait `/opt/homebrew`, donc
  l'app n'aurait pas démarré ailleurs. **92** dylibs embarquées, **66** `LC_RPATH` en double —
  les chiffres de V1 étaient exacts à l'unité. INV-18 garde sa couverture **manuelle** (seul un
  Mac sans Homebrew prouve la règle) mais ses passes et le refus du DMG sont dans le script.
  ⚠️ **Deux versions de l'inspection anti-fuite ont été fausses avant d'être justes** — `xargs`
  qui renonce en silence, puis un code de retour dépendant de l'ordre de `find`, donc un échec
  un jour sur deux. Le détail et la forme retenue sont dans INV-18 et dans le script. La leçon
  tient en une ligne : **le verdict d'un contrôle est sa sortie, jamais son code de retour**, et
  une inspection qui n'a rien lu doit le dire. Mise en défaut exprès avant d'être crue.
  ⚠️ **Gatekeeper refuse une app non notarisée** (`spctl` : *rejected, Unnotarized Developer ID*)
  — elle ne démarre qu'au double-clic contourné depuis les Réglages : la notarisation n'est pas
  un confort. Le garde-fou `compile_error!()` des secrets a joué au premier essai.
  `package-lock.json` était désynchronisé de `package.json` ; le `npm ci || npm install` de
  `./check` masque cette dérive. **Reste en phase 6** : tarball updater, `latest.json`, endpoint.

- **2026-12-02** (phase 4 — l'interface entière) : la coquille laide est remplacée par une
  interface complète — ~~les **16 écrans** du canevas~~, **phrase fausse, voir l'entrée
  suivante** : le canevas est la cible ([ADR 0023](adr/0023-la-cible-de-parite-visuelle-est-le-canevas.md)), ses planches n'ont pas été lues.
  Trois manques bloquaient : **pochettes, playlists, favoris**, plus les paroles des tags. Les
  pochettes marchent **sur le NAS**, en lisant le même mégaoctet d'en-tête que le scan — V1
  n'en avait aucune pour 91 % de la bibliothèque — servies par `asset:`, indexées par clé
  d'album, avec un **marqueur négatif** sans lequel chaque lancement rouvrirait 300 fichiers.
  **Le harnais m'a arrêté trois fois et il avait raison** : un `#1a1a1a` en commentaire, un
  `.normalize('NFC')` frontend (INV-01), un chemin de machine en placeholder. Deux corrections
  en retour : INV-28 lisait `16h` dans un tracé SVG (**5 faux positifs sur 14**), et deux
  assertions pointaient un fichier disparu.
  ⚠️ **Ce que seul l'écran a dit** : bibliothèque illisible = accueil **noir et muet**, le
  cul-de-sac que le design system interdit, reproduit sans le voir en relisant mon code.
  **16 comportements portés sur 24** (contre 6). `bindings.ts` a franchi 400 lignes au
  déclencheur annoncé : exception **nommée**, comme les locks.

- **2026-12-02** (soir — l'écart avec le canevas, mesuré ; et le NAS) : Thomas lance l'app : elle
  « ne ressemble pas du tout » au canevas. **Il a raison. Le système de design a été intégré, les
  seize planches n'ont jamais été ouvertes** — zéro référence dans `src/`, dont les commentaires
  citent V1, les ADR et les tokens, jamais une planche. L'entrée précédente est **barrée**.
  Manques sur la seule planche d'accueil : logotype, recherche, cinq compteurs, « Add content »,
  Favorites, **cinq carrousels contre deux**. ⚠️ Et un cul-de-sac : les cinq panneaux n'ont de
  bouton que dans la barre de lecture, **qui n'existe que si un morceau joue** — donc aucun chemin
  vers les réglages au lancement, donc aucun moyen d'ajouter un NAS. Trouvé en comptant les appels
  à `ouvrirLePanneau` : deux, tous deux dans des branches d'erreur.
  Portés : le pied de barre latérale (compteurs + « Add content »), le logotype, Favorites — dont
  la vue existait sans aucun clic pour y mener — et **la modale NAS en cinq étapes** (`SourceNAS`).
  `list_remote_folder` manquait, mais `Smb::lister` existait : **ce n'était pas une capacité, une
  porte**. `add_network_source` cède à `confirm_network_source` — un partage ne se déclare plus
  sans s'y être connecté. Vérifié contre **le vrai NAS** (`tests/partages_reels.rs`), seule épreuve
  de la connexion au niveau serveur. **Non porté** : recherche, carrousels, « Now Playing », `Onboard`, égaliseur.

- **2026-12-02** (nuit — les seize planches ouvertes) : « intègre-les au pixel près ». Les 16
  `.dc.html` lus, mesure par mesure. Barre latérale : légende LIBRARY, `9px 12px` au rayon 4,
  icônes de 14 dessinées comme les planches (grille de 14, « Tracks » pleine), bloc Indexing.
  Accueil : recherche, engrenage, « Give feedback », bande Now Playing en `200px 1fr auto` avec la
  **plaque de métal brossé** (dégradé à cinq arrêts, reflet qui suit la souris), Recently Added /
  Played / Top Artists / Mixes. Barre de lecture en `auto 220px 1fr auto` + **choix de la sortie**,
  qui n'existait que dans les réglages. Plein écran : **champ de particules** en CSS (54 + 16, graine
  fixe — pas de canvas, PLAT). Albums/Artists : rail alphabétique, colonnes fixes, badges.
  Pistes : colonnes triables, « N on the NAS ». Album : fiche technique. File : ce qui joue épinglé.
  Infos : **compte des doublons** (21 % de la bibliothèque). Égaliseur : la courbe à huit points.
  **`Onboard` porté comme une PORTE** : il pose la question, la modale `SourceNAS` reste la route.
  Développé en passant : recherche, import M3U, retour de bêta (worker + `ureq`), trois mélanges
  calculés, `recently_added_albums` qui lit enfin `ajoutee_le`, `quit_app`, volume de départ, avis.
  Tokens des planches dans **un second fichier** : `tokens.css` reste le relevé de e12a200.
  **Non porté, et dit** : les interrupteurs de `PanSettings` qui ne commanderaient rien.

- **2026-12-04** (le son) : séance ouverte sur trois petites dettes — le §1 de l'**ADR 0023**
  amendé pour couvrir les 23 tokens des planches, **W005** passé de « à porter » à porté (17
  sur 24), et la file des pochettes **dédoublée** (4 jetons distants, 8 locaux : une pochette
  locale ne fait plus la queue derrière un NAS muet, mesuré par trois tests d'exécution).
  Puis l'audit des 16 planches contre le code, qui a d'abord été fait **sur les métadonnées du
  canevas et non sur les planches** — Thomas l'a relevé, et la relecture des 16 fichiers a
  renversé une de mes conclusions : le cœur à `#555`/20 px est **fidèle à la planche**, c'est
  la revue de design qui s'en écarte. Décision : **on suit les planches.**
  Premier chantier, **l'égaliseur atteint le son** : `audio/egaliseur.rs`, huit bandes aux
  fréquences de V1, ±12 dB, biquads dans le callback, bande à 0 dB bypassée. Il est entré dans
  les conditions du bit-perfect (`publication.rs`), la plaque reçoit `traitement`, et le champ
  de particules **respire** sur la valeur efficace mesurée dans le callback. ⚠️ Deux défauts
  attrapés : **V1 passait un gain linéaire** là où `PeakingEQ` attend des décibels — ses
  coupes étaient des bosses — et le branchement a rendu l'état **rouge** de la plaque
  inatteignable, d'où sa troisième entrée. Reste à juger à l'oreille : protocole, étapes 19-24.
- **2026-12-04** (suite) : la porte de l'égaliseur, puis **le deuxième chantier : l'onboarding**.
  La courbe atteignait le son, mais rien ne l'ouvrait — Thomas : « il n'y a aucune interface en
  front pour afficher l'équaliser ». Porte posée au pied du menu des sorties, comme en V1. Le
  glissement collait pour deux raisons, aucune n'étant le filtre : `poser()` réaffectait les gains
  à chaque `mousemove` alors que le pas est le demi-décibel, et l'`$effect` écrivait
  `localStorage` dans la foulée — deux `JSON.stringify` synchrones par mouvement. La garde attend
  maintenant 250 ms d'immobilité ; l'ordre au moteur reste immédiat.
  Puis **le premier lancement en entier** : six écrans dans la boîte (choix, machines, connexion,
  dossier, indexation, fin) et **sept pannes**, là où V1 n'en avait aucune — un `showToast` qui
  s'effaçait, identique pour un mot de passe faux et un serveur éteint. ⚠️ **Aucune panne ne
  devine sa cause** : `network/erreur.rs` dit que `pavao` rend la même erreur pour un accès refusé
  et un chemin absent, donc elles sont nommées par le geste qui a échoué. Écrans dupliqués, appels
  SMB non : un seul parcours au backend. Écarts 15 à 19 fermés, 17 des deux côtés. ⚠️ **Rien n'a
  encore été regardé dans l'app** — ça demande un NAS : `docs/PROTOCOLE-PREMIER-LANCEMENT.md`.
- **2026-12-05** (le son) : Thomas demande le repli et l'indicateur de dégradation — et
  **demande d'abord de vérifier l'état avant de refaire**. Bien vu : trois des quatre pièces
  existaient déjà, vérifiées des deux bouts. Le repli est `meilleure_frequence_supportee`
  (porté de V1), les deux chiffres sont `Negociation`, l'affichage est `PlaqueBitPerfect`
  (`SRC → OUT`, plaque métal perdue), et l'**ADR 0018** porte la doctrine depuis le 26/11.
  Rien à refaire. **Le quatrième cas manquait** : le périphérique qui annonce 88,2 kHz, à qui
  le HAL dit oui, et qui reste à 44,1 — mesuré sur les écouteurs de Thomas. Cet écart levait
  `FormatRefuse`, donc **le morceau ne partait pas**. Or annoncer faux, c'est ne pas en être
  capable : `definir_frequence_du_peripherique` rend maintenant la fréquence **obtenue**, le
  backend la prend comme sortie, et le repli ordinaire fait le reste. **ADR 0024.** Au
  passage, le commentaire de `FormatRefuse` disait l'inverse et citait un ADR qui ne parle pas
  de fréquence. ⚠️ **Aucun test automatique possible** sans refondre la frontière du HAL : il
  faudrait du matériel qui mente. Vérification manuelle nommée, étape **11bis** du protocole
  son. Et une question ouverte laissée à Thomas : la **règle de choix** du repli, où trois
  règles donnent trois fréquences (la plus proche au-dessus, la plus haute, le multiple entier).
- **2026-12-04** (la parité d'interface) : les quatre features demandées. **Menus contextuels** sur
  tous les items de V1, verbe pour verbe (20 tests de parité, et une boucle qui refuse toute entrée
  muette). **Playlists** : créer, renommer, supprimer, et le **glisser-déposer** en manuel —
  mousedown / mousemove / mouseup, parce que HTML5 ne glisse pas dans la WebView (PLAT-4) — vers la
  barre latérale comme à l'intérieur d'une playlist, où le dépôt réécrit l'ordre entier. **V005
  passe au vert : 18 portés sur 24.** La mosaïque était déjà faite et conforme à INV-13. ⚠️ Un **parcours de premier lancement** en trois étapes
  avait été écrit ici — il a été **abandonné à la fusion du 5 décembre** : les six écrans de
  l'entrée du 4 décembre ci-dessus sont ceux que Thomas a demandés (« je veux une intégration
  fidèle »), et deux implémentations du même parcours ne cohabitent pas. `Parcours.svelte`,
  `ParcoursIndexation`, `ParcoursFini`, `BoiteParcours`, `premiers-pas.ts` et
  `etat/parcours.svelte.ts` sont retirés ; le reste de ce commit est intact. Et les **7 sections des réglages, câblées** : trois mécanismes écrits pour
  l'occasion (reprise, treize raccourcis réassignables, `check_for_update`). **Deux lignes restent
  des états et non des interrupteurs** — l'enchaînement est acquis par construction, la télémétrie
  n'existe pas — écarts 25 et 26. **ADR 0025** : la mise à jour s'annonce, elle ne s'installe pas
  (l'endpoint de V1 a renvoyé 404 pendant toute la bêta). Trois décisions ouvertes se ferment.

- **2026-12-05** (une adresse qui ne routait plus) : la découverte proposait
  `2a01:e0a:ee5:…` et l'écran demandait un mot de passe — alors que **rien n'était jamais
  parti**. La box avait renouvelé son préfixe IPv6 (`ee5` → `ee6`, partie basse EUI-64
  intacte, donc l'adresse avait l'air juste) ; `ping6` rendait 100 % de perte. Deux défauts,
  tous deux dans `network/`. **(1)** `decouverte.rs` préférait l'IPv4 — la leçon de V1 — mais
  repliait sur « la première adresse venue » quand l'annonce n'en portait pas encore :
  mesuré au `dns-sd`, les AAAA arrivent ~370 ms avant le A sur ce réseau. V1 rattrapait ce
  cas **en JS** (`network.js:487-490`) et seule sa moitié Rust avait été portée ; le nom mDNS
  prend donc le deuxième rang, l'IPv6 littérale le dernier. **(2)** SMB rend le même échec
  pour « refusé » et pour « personne au bout », alors `accessibilite.rs` pose la question à un
  socket TCP sur 445 — **avant** le formulaire, et de nouveau si la connexion échoue.
  Commande `check_host_reachable`, cinquième origine d'erreur `injoignable`, qui dit que rien
  n'est parti. `ModaleSourceReseau.svelte` touchait son plafond : ses mots
  (`dits-source-reseau.ts`) et ses chemins (`chemins-distants.ts`) en sortent, éprouvés.
  392 lignes, et c'est encore tendu. `./check` vert.

- **2026-12-05** (la reprise, quatre fois) : « Recently Played » reprise de bout en bout, sur
  capture d'écran puis retours de Thomas. **1.** Le clic ouvrait la page de l'album au lieu de
  jouer. Chaîne V1 lue d'abord : la grille y est bâtie PAR PISTE (`noir-tauri/src/views.js:1752`)
  et le clic appelle `app.playTrack` (`:2286`) — pas un défaut de V1, un défaut d'ici, où les
  deux rangées de l'accueil partageaient le gestionnaire du carrousel. **2.** Le menu d'album
  n'ayant aucun verbe de navigation, **« Go to album »** y entre — après les verbes d'action,
  masqué sur la page de l'album (seul de ses quatre points d'appel où aller n'a pas de sens).
  **3.** La grille montre des **PISTES** qui se lancent **dans la file de leur album**, départ au
  morceau cliqué — sans quoi la file dirait « 1 track ». Le relevé garde **une entrée par album
  portant sa dernière piste** : un seul plafond pour les deux lectures, donc **douze veut toujours
  dire douze albums** pour « Discover ». **INV-02 passe de « planifiée » à tenue** (13 actives, 9
  planifiées) — dédup par clé du backend, jamais `artiste|||album` comme V1, la faute d'INV-11.
  **4.** Et la grille sort dans **`GrilleReprise.svelte`**, à comportement constant :
  `Accueil.svelte` tombe de **400/400 à 302**. V002 se lit maintenant dans deux fichiers, la
  frontière du test suivant celle du code. Quatre défauts injectés, quatre rouges. `./check` VERT.

- **2026-12-05** (vague 1 de la conformité au canevas) : la revue mesurée entre dans le dépôt
  (`docs/REVUE-CONFORMITE-CANEVAS-2026-12-05.md`) et ses six premiers oublis sont corrigés, un
  commit chacun. Le plus visible : la **plaque bit-perfect** n'avait ni capitales ni
  interlettrage, et `PlaqueBitPerfect` passait **deux chaînes pour le même mot** — c'était la
  cause, le `text-transform` manquant rendait la divergence visible au lieu de l'absorber. Le
  **panneau Infos** tenait deux registres : cinq champs en DM Sans rejoignent le mono capitales
  des trois autres, et la liste passe en **trois colonnes** pour la rangée Year/Track/Genre de la
  planche. Trois tokens nouveaux dans `tokens-canevas.css` — `--surface-panneau`,
  `--ombre-panneau`, `--color-text-secondary` — tous nommant une valeur relevée (ADR 0023 §1).
  `BoutonMono` naît parce que le même glissement s'était produit **trois fois séparément**
  (`Reset`, `Check`, `Quit Hean`), chacun avec sa feuille de style et aucune nommant le registre ;
  `Quit Hean` retrouve au passage `--color-error-muted`, et « Not sent » quitte un gris à 3,4:1
  posé sur du 10 px. Deux hauteurs **écrites** plutôt que déduites (en-tête de panneau, bouton
  mono) : déduites, elles bougeaient avec les métriques de la fonte. Reporté : la fin d'A7, tout
  A8, et les quatre points du groupe B, qui attendent Thomas. `./check` VERT.

- **2026-12-05** (les playlists, testées à deux) : protocole en 14 points joué par Thomas, cinq
  défauts relevés, cinq corrigés. **1.** Le clic droit manquait sur une piste de la page Album et
  sur le titre dans la barre du player : `Album.svelte` est la seule vue à dessiner sa liste à la
  main, les autres héritent le geste de `ListeVirtuelle`. **2.** Le glissement peignait le texte en
  bleu — WKWebView commence sa sélection dès le `mousedown`, avant le seuil : d'où `preventDefault()`
  là (sauf sur les boutons de la ligne, qui gardent leur geste) et `-webkit-user-drag` sur les
  lignes **et leurs enfants**, WebKit traînant une image par un chemin qu'ignore `user-select`.
  **3.** L'en-tête de playlist portait un crayon et une corbeille là où le canevas a un seul
  **`…`** : Rename / Export M3U / Delete — ce qui donne enfin un chemin à l'export. **4.** Le
  serveur Vite mourait en boucle, il surveillait les quatre worktrees de `.claude/`. **5.** Et
  `./check` a vu ce que les tests unitaires ne voyaient pas : V005 tombait sur
  `e.preventDefault is not a function`, son double de souris n'ayant ni `preventDefault` ni
  `target` — un événement que la production ne rencontre jamais. Double complété, V005 éprouve
  les deux moitiés du geste. **Non corrigé, trouvé en chemin** : la sélection multiple n'existe
  que dans `Pistes.svelte` (F15, déjà 🟠). `./check --fast` vert, hors un lien cassé hérité.

- **2026-12-06** (la sélection multiple, les cinq listes) : demandée par Thomas. **Ce que V1
  faisait, mesuré avant d'écrire** : la sélection vivait dans `virtualScrollState`
  (`views.js:138`) — la vue Pistes SEULE ; un album surlignait la ligne cliquée (`views.js:1293`)
  et son clic droit appelait `showContextMenu` sans l'argument qui porte la sélection
  (`panels.js:518`). L'étendre aux quatre autres listes est donc un **ajout**, pas un portage. Les
  trois gestes d'une ligne sortent des cinq vues vers **`ui/lignes.ts`**, seul appelant de
  `saisir()` : sans cette extraction l'ajout n'entrait pas — `Album.svelte` était à **397 lignes
  sur 400**, il en fait 368. Entrent aussi le clic droit dans Artiste et Playlist, qui n'en avaient
  pas. Les boutons d'une ligne restent sur UNE piste ; menu, clic droit et glissement portent sur
  le lot. **Deux défauts trouvés en chemin** : « Remove from this playlist » ne retirait que la
  première du lot (`actions-de-menu.ts`), et `$state(new Set())` n'est **pas réactif** — `proxy()`
  rend intact tout objet qui n'est ni littéral ni tableau (`proxy.js:51`), donc aucune ligne ne se
  repeignait ; même faute **déjà en place sur les favoris**, où le cœur ne changeait jamais.
  `SvelteSet` aux deux endroits, règle **INV-32** née avec son détecteur. Quitter une vue vide la
  sélection. **26 tests** (18 unitaires, 8 d'architecture). `./check` entier VERT.

- **2026-12-22** (la fréquence, relue trop tôt) : le journal de 16:08:54 affichait 96 → 44,1 kHz
  rééchantillonné, puis la fermeture relisait 96. **Cause confirmée sur le matériel** : 48
  changements mesurés sur la sortie casque du Mac mini, tous pris, en 203 à 241 ms au repos et
  jusqu'à 494 ms enchaînés — or `definir_frequence_du_peripherique` relisait une seule fois, à
  100 ms. Elle relit maintenant toutes les 20 ms, 1,5 s au plus, et journalise `attendu_ms`.
  **Le constat matériel de l'ADR 0024 était faux** : les écouteurs servent 88,2 kHz (12
  changements mesurés sur 12, et déjà deux fois dans le journal du 5 décembre à 22:15). Sa
  décision reste juste pour un DAC qui n'obéit jamais ; MESURES-V1 et l'étape 11bis du
  protocole sont corrigés. La mesure d'origine n'est pas dans les journaux gardés : même cause
  par recoupement, pas par relecture de la trace. **4 tests** sur la boucle d'attente, qui se
  passe du HAL. Entre aussi `VERIFICATION-VAGUE-1-2026-12-05.md`, qui n'existait que sur un Mac. **Trouvé en
  chemin, non corrigé** : les trois tests de `network/exploration.rs` partagent la `SESSION`
  globale et se marchent dessus en parallèle (1 échec sur 60 lancements).
