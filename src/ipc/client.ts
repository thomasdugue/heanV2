// LE SEUL module du frontend autorisé à parler à Tauri.
//
// Tout le reste du frontend importe d'ici, jamais de `@tauri-apps/api` ni de
// `window.__TAURI__` (`withGlobalTauri` est à false). Deux raisons :
//   1. le client devient substituable, donc `invoke` est mockable — c'est ce qui manquait
//      à V1, où 3 suites de tests (Navigation, PlayerControls, AlbumView) étaient skippées ;
//   2. les signatures viennent de `bindings.ts`, GÉNÉRÉ depuis le Rust par tauri-specta :
//      renommer une commande côté Rust casse la compilation du front.
//
// Vérifié par tests/architecture/ipc.test.ts.
import { convertFileSrc } from '@tauri-apps/api/core';
import { commands } from './bindings';

// Les types voyagent dans UN sens, et les noms le disent. `Track_Serialize` est la forme
// qu'une piste prend en remontant du Rust, `Edition_Deserialize` celle qu'une édition prend
// en descendant — specta émet les deux versions de tout type portant un champ optionnel
// (voir src-tauri/src/library/types.rs). Le reste du frontend n'a pas à connaître ce
// détail : il lit `Track` et `Edition`.
export type { RapportDeScan } from './bindings';
export type { Track_Serialize as Track, Edition_Deserialize as Edition } from './bindings';
// Une source réseau remonte du Rust : c'est la forme `_Serialize` qu'on lit. Elle descend
// aussi, mais jamais telle quelle — `confirmNetworkSource` prend ses champs un par un, et ne
// prend NI utilisateur NI mot de passe : ils viennent de la session d'exploration ouverte côté
// backend (ADR 0015). L'interface ne peut donc fabriquer ni un identifiant de son choix, ni
// une source dont elle n'aurait pas vérifié qu'on peut s'y connecter.
export type { SourceReseau_Serialize as SourceReseau } from './bindings';
// Les deux types de l'exploration : une machine vue sur le réseau, une entrée d'un dossier
// distant. Ni l'un ni l'autre ne porte de mot de passe, et ce n'est pas un oubli (ADR 0015).
export type { Appareil, EntreeDistante } from './bindings';
// L'état de la lecture remonte du Rust, et il porte la liste des sorties avec lui — un seul
// aller-retour pour un sondage qui tourne dix fois par seconde. Il ne descend jamais :
// l'interface n'envoie que des ordres (jouer, se déplacer, régler), donc elle ne peut pas
// inventer une lecture qui n'a pas lieu. Ni `EtatLecture` ni `PeripheriqueAudio` n'ont de
// variante `_Serialize` : ils ne portent aucun champ optionnel, exprès (voir le Rust).
export type { EtatLecture, PeripheriqueAudio } from './bindings';

export function appVersion(): Promise<string> {
  return commands.appVersion();
}

/** Quitte l'application. La planche `PanSettings` pose ce bouton, et sur macOS fermer la
 *  fenêtre ne quitte pas le processus. */
export const { quitApp } = commands;

// Les commandes de la bibliothèque sont réexportées SOUS LEUR NOM GÉNÉRÉ, et c'est voulu.
// `tests/architecture/une-seule-source-de-pistes.test.ts` tient INV-06 en cherchant ces
// noms-là dans tout `src/` : les renommer ici (`listerPistes`…) rendrait le détecteur
// aveugle, puisqu'il ne verrait plus passer le nom qu'il surveille. Un seul fichier hors de
// `src/ipc/` a le droit de les employer : `src/lib/library/repository.ts`.
export const { listTracks, scanLibrary, writeMetadata, bulkEdit, excludeTrack, addLibraryRoot, libraryRoots } =
  commands;

// `recentlyAddedAlbums` rend des CLÉS d'album, pas des pistes : elle ne traverse donc pas
// INV-06, et l'interface retrouve les albums dans la liste qu'elle a déjà. Elle alimente
// « Recently Added » sur l'accueil, que la colonne `ajoutee_le` permettait depuis la
// migration 1 sans que rien ne la lise.
export const { recentlyAddedAlbums } = commands;

// Le retour de bêta (ADR : aucune — voir `commands/retour.rs` pour le raisonnement sur la
// dépendance HTTP). Il ne descend que : la commande rend `null`, parce qu'il n'y a rien à
// rapporter d'une issue créée côté serveur.
export const { sendFeedback } = commands;
export type { Retour_Deserialize as Retour } from './bindings';

// La vérification des mises à jour. Elle ne DEMANDE que : un GET anonyme vers l'API publique
// de GitHub, aucune donnée envoyée, et surtout **aucune installation** — voir
// `commands/mises_a_jour.rs` pour pourquoi il n'y a pas de bouton « Install ».
export const { checkForUpdate } = commands;
export type { Publication } from './bindings';

// Les commandes réseau (ADR 0016). Aucune ne rend de piste : un scan rend un rapport, et
// c'est le dépôt qui recharge la liste si ce rapport dit que quelque chose a bougé (V004).
export const { networkSources, confirmNetworkSource, saveNetworkPassword, scanNetworkSource } = commands;

// L'ajout d'une source, étape par étape : chercher les machines, se connecter à l'une d'elles,
// descendre dans son arborescence, puis refermer. Elles ne rendent **aucune piste** et ne
// touchent pas la bibliothèque : ce sont des opérations d'écran, qui vivent le temps d'une
// modale. C'est pourquoi elles n'ont pas à passer par le dépôt — seule la confirmation, qui
// change la liste des sources, y passe.
// `checkHostReachable` ne demande pas si on a le droit d'entrer, mais s'il y a quelqu'un :
// SMB confond les deux (toute cause sort en « bad file descriptor »), un socket TCP non.
export const { discoverNasDevices, checkHostReachable, connectToHost, listRemoteFolder, closeNetworkBrowser } =
  commands;

// Les commandes de la lecture. Aucune
// n'attend que le son sorte : elles postent un ordre au fil de lecture et rendent la main.
// `playbackState` est le SEUL chemin par lequel l'interface apprend où en est la lecture —
// il n'y a pas d'événement, donc pas d'état local à garder en phase (V013). `playbackSkip`
// prend un pas (`1`/`-1`) et `playbackSetPaused` un booléen : deux commandes au lieu de
// quatre, et des appels idempotents.
export const {
  playTracks,
  playbackSetPaused,
  playbackStop,
  playbackSeek,
  playbackSkip,
  setVolume,
  setEq,
  setAudioDevice,
  setExclusiveMode,
  refreshAudioDevices,
  playbackState,
} = commands;

// Les playlists et les favoris. Aucune ne rend de piste — elles rendent des CHEMINS, que le
// dépôt résout avec la liste qu'il a déjà. C'est ce qui garde INV-06 vrai sans effort : une
// piste exclue quitte les playlists parce qu'elle a quitté la liste, pas parce qu'un code
// s'en est occupé.
export type { Playlist } from './bindings';
export const {
  playlists,
  createPlaylist,
  renamePlaylist,
  deletePlaylist,
  addToPlaylist,
  removeFromPlaylist,
  reorderPlaylist,
  favorites,
  setFavorite,
} = commands;

// Les deux boîtes de dialogue du système (ADR 0024). Elles sont côté Rust, et l'interface ne
// voit que ces deux noms-là : aucune permission `dialog:*` n'est accordée à la WebView, qui
// ne peut donc pas ouvrir un sélecteur de fichiers de son propre chef. Les deux rendent
// `null` quand l'utilisateur annule — un cas ordinaire, pas une erreur.
export const { choisirUnDossier, exporterPlaylistM3u } = commands;

// Les pochettes. Elles rendent un CHEMIN DE FICHIER, celui de l'image extraite dans le
// dossier de données — pas des octets. Voir `src-tauri/src/library/pochettes.rs` pour le
// pourquoi.
export const { coverForAlbum, coverForTrack, forgetCover } = commands;

// Les paroles, lues dans les tags du fichier et nulle part ailleurs.
export const { lyricsForTrack } = commands;

/**
 * Une URI `smb://` est distante, un chemin ordinaire est local.
 *
 * Le marqueur vient du backend — `library::scan::est_distant` emploie exactement le même —
 * et il vit ici parce que c'est ce fichier qui porte la forme des chemins que l'IPC rend.
 * Il était recopié dans deux vues et une troisième fois dans la file des pochettes, ce qui
 * est la forme exacte du défaut que V1 répétait : un marqueur en quatre endroits se décide
 * un jour à trois.
 */
export function estDistant(chemin: string): boolean {
  return chemin.startsWith('smb://');
}

/**
 * Traduit un chemin de fichier en URL que la WebView sait charger (`asset://`).
 *
 * C'est le SEUL endroit du frontend qui a le droit d'appeler `convertFileSrc`, pour la même
 * raison que tout le reste de ce fichier : une fonction de Tauri appelée depuis une vue
 * rendrait cette vue intestable, et c'est ce qui a coûté à V1 trois suites de tests
 * désactivées. La portée est déclarée dans `tauri.conf.json` et limitée au sous-dossier des
 * pochettes : hors de lui, l'URL rendue ne charge rien.
 */
export function urlDeFichier(chemin: string): string {
  return convertFileSrc(chemin);
}
