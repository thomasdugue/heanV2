// Les playlists et les favoris : l'état réactif, et les seuls appels IPC qui les concernent.
//
// **Pourquoi un module séparé de `repository.ts`.** Le dépôt est le point d'entrée unique des
// commandes qui rendent des PISTES (INV-06), et un test d'architecture refuse qu'elles
// apparaissent ailleurs. Les playlists et les favoris ne rendent que des chemins : ils ne
// relèvent pas de cette règle, et les faire passer par le dépôt l'aurait alourdi sans rien
// garantir de plus. Ce qui compte est qu'il n'y ait qu'un endroit **par famille de donnée**,
// et c'est le cas.
//
// **Pourquoi réactif ici, alors que la bibliothèque ne l'est pas.** La liste de pistes fait
// dix mille entrées et se remplace en bloc : l'envelopper dans des signaux coûterait de la
// mémoire et du temps à chaque mutation (docs/PERFORMANCE.md). Les playlists se comptent sur
// les doigts d'une main et changent une par une, les favoris sont un ensemble de chemins
// qu'une ligne de liste interroge en temps constant. Ce sont des états d'interface, donc ils
// sont réactifs — c'est exactement la frontière que le projet a posée.
//
// **Les favoris sont un `SvelteSet`, et ce n'est pas du style.** `$state(new Set())` ne rend
// RIEN de réactif : `proxy()` laisse passer intact tout objet dont le prototype n'est ni
// `Object.prototype` ni `Array.prototype` (`svelte/src/internal/client/proxy.js:51`). Le Set
// marchait, `estFavorite()` disait vrai — et le cœur ne se repeignait pas, l'écran Favoris
// non plus, son `$derived` ne lisant aucune source. Le commentaire ci-dessus affirmait donc
// une réactivité que le code n'avait pas. Trouvé le 2026-12-06 par la règle née de la même
// faute sur la sélection de pistes ; tenu par `tests/architecture/etat-dui-reactif.test.ts`.

import { SvelteSet } from 'svelte/reactivity';
import {
  addToPlaylist,
  createPlaylist,
  deletePlaylist,
  favorites,
  playlists as listerLesPlaylists,
  removeFromPlaylist,
  renamePlaylist,
  reorderPlaylist,
  setFavorite,
  type Playlist,
} from '../../ipc/client';

let lesPlaylists = $state.raw<readonly Playlist[]>([]);
const lesFavoris = new SvelteSet<string>();
let chargees = $state(false);

export function playlists(): readonly Playlist[] {
  return lesPlaylists;
}

export function playlistParId(id: number): Playlist | undefined {
  return lesPlaylists.find((p) => p.id === id);
}

export function estFavorite(chemin: string): boolean {
  return lesFavoris.has(chemin);
}

export function favorisChemins(): ReadonlySet<string> {
  return lesFavoris;
}

export function collectionsChargees(): boolean {
  return chargees;
}

/** Charge les deux listes. Appelé une fois au démarrage, après la bibliothèque. */
export async function chargerLesCollections(): Promise<void> {
  const [p, f] = await Promise.all([listerLesPlaylists(), favorites()]);
  lesPlaylists = p;
  lesFavoris.clear();
  for (const chemin of f) lesFavoris.add(chemin);
  chargees = true;
}

export async function creerUnePlaylist(nom: string): Promise<Playlist> {
  const neuve = await createPlaylist(nom);
  lesPlaylists = [...lesPlaylists, neuve];
  return neuve;
}

export async function renommerUnePlaylist(id: number, nom: string): Promise<void> {
  remplacer(id, await renamePlaylist(id, nom));
}

/** Supprime une playlist. Aucun fichier audio n'est touché : ce n'est qu'un ordre de lecture. */
export async function supprimerUnePlaylist(id: number): Promise<void> {
  await deletePlaylist(id);
  lesPlaylists = lesPlaylists.filter((p) => p.id !== id);
}

export async function ajouterAUnePlaylist(id: number, chemins: readonly string[]): Promise<void> {
  remplacer(id, await addToPlaylist(id, [...chemins]));
}

export async function retirerDUnePlaylist(id: number, chemins: readonly string[]): Promise<void> {
  remplacer(id, await removeFromPlaylist(id, [...chemins]));
}

/** Réécrit l'ordre. L'appelant envoie la liste telle qu'elle doit être après le glissement. */
export async function reordonnerUnePlaylist(id: number, chemins: readonly string[]): Promise<void> {
  remplacer(id, await reorderPlaylist(id, [...chemins]));
}

/**
 * Pose ou retire un favori. L'état local bouge **d'abord**, et revient en arrière si le
 * backend refuse : un cœur qui attend un aller-retour pour se remplir donne l'impression que
 * le clic n'a pas pris.
 */
export async function basculerLeFavori(chemin: string): Promise<void> {
  const avant = lesFavoris.has(chemin);
  if (avant) lesFavoris.delete(chemin);
  else lesFavoris.add(chemin);
  try {
    await setFavorite(chemin, !avant);
  } catch (e) {
    if (avant) lesFavoris.add(chemin);
    else lesFavoris.delete(chemin);
    throw e;
  }
}

/**
 * Remplace une playlist par ce que le backend vient de rendre, ou la retire si le backend dit
 * qu'elle n'existe plus — deux fenêtres, ou une page restée ouverte sur une playlist
 * supprimée ailleurs. Une seule fonction pour les cinq mutations : écrite cinq fois, elle
 * oublierait le cas `null` quatre fois.
 */
function remplacer(id: number, rendue: Playlist | null): void {
  lesPlaylists =
    rendue === null
      ? lesPlaylists.filter((p) => p.id !== id)
      : lesPlaylists.map((p) => (p.id === id ? rendue : p));
}

/** Remet tout à zéro. Réservé aux tests. */
export function reinitialiserPourTest(): void {
  lesPlaylists = [];
  lesFavoris.clear();
  chargees = false;
}

export type { Playlist };
