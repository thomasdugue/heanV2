# ADR 0024 — Le sélecteur de fichiers natif entre, et il reste côté Rust

- **Date** : 2026-12-04
- **État** : Acceptée
- **Tranchée par** : Thomas, le 2026-12-04, sur les trois gestes qui en dépendaient

## La question

Trois gestes de V1 demandent une boîte de dialogue du système, et aucun n'existait en V2 :

1. **« Local folder » du premier lancement.** V1 appelait `select_folder` et ouvrait le
   sélecteur de macOS. C'est le **premier geste** de quelqu'un qui installe Hean.
2. **« Add folder » des réglages.** V2 demandait de *coller un chemin* dans un champ — ce qui
   marche, et ne ressemble à rien de ce qu'on fait sur un Mac.
3. **« Export M3U » du menu d'une playlist.** Sans boîte d'enregistrement, il n'y a pas d'endroit
   où écrire que l'utilisateur ait choisi.

La décision était ouverte depuis le 2026-12-02 (« Un sélecteur de dossier natif ? », index des
ADR) et elle bloquait la parité de l'onboarding comme celle du menu contextuel.

## La décision

**`tauri-plugin-dialog` entre comme dépendance Rust**, et **l'interface ne l'appelle jamais.**

- Deux commandes typées, dans `commands/fichiers.rs` : `choisir_un_dossier` et
  `exporter_playlist_m3u`. Elles traversent `tauri-specta` comme les autres, donc les
  renommer casse la compilation du front.
- **Aucune permission `dialog:*` dans `capabilities/default.json`.** Les permissions d'un
  plugin Tauri gouvernent ce que la **WebView** peut invoquer ; employer le plugin depuis le
  Rust n'en demande aucune. La WebView ne peut donc pas ouvrir un sélecteur de fichiers de son
  propre chef, et elle ne peut pas non plus écrire un fichier à un chemin de son choix : tout
  ce que l'utilisateur désigne passe par un guichet unique, qui décide ce qu'il en fait.
- Le **texte** du M3U est construit dans la base (`library/m3u.rs` + le dépôt), pas dans
  l'interface : INV-06 veut un seul constructeur de liste de pistes, et le fichier a besoin de
  la durée, de l'artiste et du titre de chacune.

## Pourquoi, et ce que ça coûte

Le coût réel est **une dépendance de plus**, et il est petit : le plugin est maintenu par
l'équipe Tauri, V1 l'embarquait déjà pour ces deux mêmes gestes, et il n'ajoute aucune
bibliothèque système — les deux boîtes sont celles d'AppKit.

Le bénéfice n'est pas cosmétique. Un champ « colle un chemin » suppose que l'utilisateur sache
qu'un dossier a un chemin, sache l'obtenir (⌘⌥C dans le Finder), et ne se trompe pas en le
collant. Pour 91 % d'une bibliothèque qui vit sur un NAS, le chemin est une URI `smb://` que
personne ne tape à la main. C'est le premier écran de l'application : s'il demande un effort,
il n'y a pas de deuxième écran.

## Alternatives écartées

- **Rester sans plugin, champ texte partout.** Écartée par Thomas le 2026-12-04. Elle gardait
  le compte de dépendances à zéro et laissait le premier geste de l'application à l'état de
  bricolage.
- **Exporter dans le dossier de données de Hean et annoncer le chemin.** Aucune boîte à ouvrir,
  donc aucune dépendance — mais un export qu'on doit ensuite aller chercher dans
  `~/Library/Application Support` n'est pas un export, c'est un fichier caché quelque part.
- **Appeler le plugin depuis le TypeScript** (`@tauri-apps/plugin-dialog`). C'est la forme que
  la documentation du plugin montre en premier, et elle coûte deux choses : une permission
  `dialog:*` accordée à la WebView — donc la capacité d'ouvrir un sélecteur et d'écrire où elle
  veut, pour une app qui n'en a besoin qu'à deux endroits — et un deuxième chemin vers Tauri à
  côté de `src/ipc/`, que `tests/architecture/ipc.test.ts` refuse à juste titre.
- **Le glisser-déposer d'un dossier depuis le Finder**, sans aucune boîte. Joli, et il ne
  remplace pas un sélecteur : il suppose que la fenêtre de Hean et celle du Finder soient
  visibles en même temps. À ajouter **en plus**, un jour, pas à la place.

## Conséquences

- Les trois gestes ci-dessus deviennent possibles, et avec eux la parité du parcours de premier
  lancement (6 étapes de V1) et celle du menu contextuel d'une playlist (« Export M3U »).
- Trois lignes de « décisions encore ouvertes » se ferment dans l'index des ADR.
- Si une quatrième boîte de dialogue devient nécessaire (importer un M3U depuis un chemin
  connu, par exemple), elle s'ajoute **comme commande**, pas comme permission.
