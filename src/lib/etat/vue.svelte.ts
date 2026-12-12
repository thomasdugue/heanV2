// Où on est dans l'application, et comment on y est arrivé.
//
// **Une seule variable dit la vue courante.** V1 tenait `currentView` ET une pile de
// navigation ET des drapeaux par écran, synchronisés à la main : c'est ce qui lui a valu des
// retours de navigation qui ramenaient à la mauvaise page. Ici la vue est un objet
// discriminé, donc « album sans clé » ou « playlist sans id » ne se compile pas.
//
// Le retour n'est pas un `history.back()` de navigateur : l'application n'a pas d'URL, et en
// avoir une signifierait tenir deux sources de vérité en phase.

import { viderLaSelection } from './selection.svelte';
import type { Album, Artiste } from '../library/groupement';

/** Les huit destinations de l'application. */
export type Vue =
  | { nom: 'accueil' }
  | { nom: 'albums' }
  | { nom: 'album'; cle: string }
  | { nom: 'artistes' }
  | { nom: 'artiste'; artiste: string }
  | { nom: 'pistes' }
  | { nom: 'playlist'; id: number }
  | { nom: 'favoris' };

/** Les quatre entrées de la navigation latérale, dans l'ordre de V1. */
export const PRINCIPALES: readonly { nom: Vue['nom']; libelle: string }[] = [
  { nom: 'accueil', libelle: 'Home' },
  { nom: 'albums', libelle: 'Albums' },
  { nom: 'artistes', libelle: 'Artists' },
  { nom: 'pistes', libelle: 'Tracks' },
];

let courante = $state<Vue>({ nom: 'accueil' });
/** La pile des vues quittées. Bornée : une navigation d'une heure ne doit pas enfler. */
const precedentes = $state<Vue[]>([]);
const PROFONDEUR = 50;

export function vue(): Vue {
  return courante;
}

export function peutRevenir(): boolean {
  return precedentes.length > 0;
}

/**
 * Va à une vue. Un aller-retour sur la même vue n'empile rien : sinon « Albums » cliqué
 * trois fois demanderait trois retours pour sortir d'un écran qu'on n'a jamais quitté.
 */
export function aller(cible: Vue): void {
  if (memeVue(courante, cible)) return;
  precedentes.push(courante);
  if (precedentes.length > PROFONDEUR) precedentes.shift();
  poser(cible);
}

/** Revient d'un cran. Sans historique, reste où on est — jamais d'écran vide. */
export function revenir(): void {
  const avant = precedentes.pop();
  if (avant) poser(avant);
}

/**
 * **La seule écriture de `courante`**, et c'est la forme qui compte, pas la ligne.
 *
 * Changer d'écran abandonne la sélection de pistes. En V1 elle vivait DANS la liste virtuelle
 * (`views.js:138`, `virtualScrollState.selectedTrackPaths`) : elle mourait avec elle, sans
 * que personne ait à l'écrire. Ici elle est partagée par les cinq listes, donc une sélection
 * faite dans un album suivrait l'utilisateur sur l'écran suivant et un geste y porterait sur
 * des pistes qu'il ne voit plus.
 *
 * Trois fonctions écrivaient `courante`, et deux seulement oubliaient la sélection : il
 * manquait `remplacer()`, c'est-à-dire **le chemin d'une page qui cesse d'exister** —
 * supprimer la playlist qu'on regarde avec douze pistes sélectionnées dedans. Relevé par
 * `invariant-guardian` le 2026-12-06. « Ne pas oublier de le répéter partout » est la forme
 * de règle qu'INV-06 existe pour ne plus écrire : il n'y a donc plus qu'une porte.
 */
function poser(cible: Vue): void {
  courante = cible;
  viderLaSelection();
}

/**
 * Remplace la vue courante **sans** empiler. Sert quand la page regardée cesse d'exister :
 * supprimer une playlist doit quitter sa page, et un retour ne doit pas y ramener.
 */
export function remplacer(cible: Vue): void {
  poser(cible);
  for (let i = precedentes.length - 1; i >= 0; i -= 1) {
    if (memeVue(precedentes[i] as Vue, cible)) precedentes.splice(i, 1);
  }
}

/** Oublie toute trace d'une playlist supprimée, courante ou dans l'historique. */
export function oublierLaPlaylist(id: number): void {
  for (let i = precedentes.length - 1; i >= 0; i -= 1) {
    const v = precedentes[i] as Vue;
    if (v.nom === 'playlist' && v.id === id) precedentes.splice(i, 1);
  }
  if (courante.nom === 'playlist' && courante.id === id) remplacer({ nom: 'accueil' });
}

export function memeVue(a: Vue, b: Vue): boolean {
  if (a.nom !== b.nom) return false;
  if (a.nom === 'album' && b.nom === 'album') return a.cle === b.cle;
  if (a.nom === 'artiste' && b.nom === 'artiste') return a.artiste === b.artiste;
  if (a.nom === 'playlist' && b.nom === 'playlist') return a.id === b.id;
  return true;
}

/** Aller sur un album depuis n'importe où. Les deux raccourcis qui suivent évitent que
 *  chaque vue reconstruise l'objet de navigation — et donc qu'une d'elles l'oublie. */
export function allerALAlbum(album: Pick<Album, 'cle'>): void {
  aller({ nom: 'album', cle: album.cle });
}

export function allerALArtiste(artiste: Pick<Artiste, 'nom'>): void {
  aller({ nom: 'artiste', artiste: artiste.nom });
}

/** Remet tout à zéro. Réservé aux tests. */
export function reinitialiserPourTest(): void {
  precedentes.length = 0;
  poser({ nom: 'accueil' });
}
