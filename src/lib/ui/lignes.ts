// Les gestes d'une LIGNE DE PISTE, au même endroit pour les cinq listes de l'application.
//
// Cinq vues montrent des lignes de pistes : Pistes et Favoris par `ListeVirtuelle`, Album,
// Artiste et Playlist en rendant leur liste à la main. Chacune portait sa copie des trois
// mêmes gestes — le clic délégué, le `mousedown` qui arme le glissement, le clic droit — et
// **la sélection multiple n'existait que dans la première**. Quatre copies, donc quatre
// endroits où l'ajouter : c'est la faute de V1, dont `views.js` tenait trois listes de pistes
// qui divergeaient (3 512 lignes, le postmortem en fait la cause racine n°1).
//
// **Ce que V1 faisait, mesuré avant d'écrire une ligne** : la sélection y vivait dans
// `virtualScrollState.selectedTrackPaths` (`noir-tauri/src/views.js:138`), donc dans la vue
// Pistes SEULE. La page d'un album se contentait de surligner la ligne cliquée —
// `querySelectorAll('.album-track-item.selected')` vidé puis `add('selected')`
// (`views.js:1293`) — et son clic droit appelait `showContextMenu(e, track, globalIndex)`
// sans le quatrième argument (`views.js:1070`), celui qui porte la sélection
// (`panels.js:518`). Étendre la sélection aux quatre autres listes n'est donc PAS un portage :
// c'est un ajout, demandé par Thomas le 2026-12-05.
//
// Ce module ne tient AUCUN état. La sélection vit dans `etat/selection.svelte`, et la liste
// affichée est passée à chaque appel : la vue reste la source de son propre ordre, ce qui
// compte pour `Shift`+clic — une plage se calcule sur ce qu'on voit, pas sur la bibliothèque.

import { cliquer, selection } from '../etat/selection.svelte';
import { gestes, type CibleDePistes } from './gestes';
import { saisir } from './glisser.svelte';
import type { Track } from '../../ipc/client';

export { estSelectionnee } from '../etat/selection.svelte';

/** Ce qu'une vue dit de sa liste. */
export interface Liste {
  /** L'ordre AFFICHÉ, filtres et tri compris. */
  pistes: readonly Track[];
  /** Ce que l'en-tête de la file dira : « All tracks », « Favorites », le nom de l'album… */
  origine: string;
  /** L'identifiant du contenant, quand il y en a un : la playlist regardée. */
  contenant?: number;
  /** Le bouton « Remove » de la ligne, là où la liste en a un. */
  retirer?: (chemin: string) => void;
}

/** L'index `[data-index]` de la ligne sous le pointeur, `null` hors d'une ligne. */
function indexSous(e: MouseEvent): number | null {
  const ligne = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-index]');
  return ligne ? Number(ligne.dataset.index) : null;
}

/**
 * Ce sur quoi un geste porte : la sélection si la piste visée en fait partie, cette piste
 * seule sinon. C'est la règle de V1 (`panels.js:522`), et elle vaut pour les TROIS chemins —
 * le bouton « ⋯ », le clic droit et le glissement. Le clic droit l'ignorait : un « Remove
 * from library » sur douze pistes sélectionnées n'en retirait qu'une.
 */
export function lotDe(piste: Track, pistes: readonly Track[]): readonly Track[] {
  const choisies = selection();
  return choisies.has(piste.path) ? pistes.filter((p) => choisies.has(p.path)) : [piste];
}

function cibleDe(piste: Track, index: number, liste: Liste): CibleDePistes {
  const cible: CibleDePistes = { genre: 'piste', pistes: lotDe(piste, liste.pistes), index };
  if (liste.contenant !== undefined) cible.contenant = liste.contenant;
  return cible;
}

/**
 * Un clic sur une ligne, par index : le cœur commun aux cinq listes. `action` vient du
 * `[data-action]` de la ligne, et « jouer » est la ligne elle-même.
 *
 * **Les boutons de la ligne restent sur UNE piste**, menu excepté : le cœur, le « + » et le
 * « Remove » sont posés sur une ligne précise, et les faire porter sur la sélection ferait
 * d'un clic sur un cœur douze favoris. C'est le comportement de V1
 * (`app.toggleFavorite(track.path)`), et le menu est le seul endroit où un verbe s'annonce —
 * « Remove 3 from this playlist » — avant de s'appliquer.
 */
export function auClicDeLigne(action: string, index: number, e: MouseEvent, liste: Liste): void {
  const piste = liste.pistes[index];
  if (!piste) return;
  if (action === 'favori') {
    gestes.basculerFavori(piste.path);
    return;
  }
  if (action === 'file') {
    gestes.ajouterALaFile([piste]);
    return;
  }
  if (action === 'retirer') {
    liste.retirer?.(piste.path);
    return;
  }
  if (action === 'menu') {
    gestes.ouvrirLeMenu(cibleDe(piste, index, liste), e);
    return;
  }
  // Un clic simple sélectionne ; un double-clic joue. C'est le comportement de V1, et c'est
  // ce qui rend la sélection utilisable : sans ça, chaque clic relancerait la lecture.
  cliquer(
    piste.path,
    liste.pistes.map((p) => p.path),
    { commande: e.metaKey || e.ctrlKey, majuscule: e.shiftKey },
  );
  // La lecture part de la LISTE, pas du lot : double-cliquer la troisième de douze pistes
  // sélectionnées joue la liste depuis la troisième, comme en V1.
  if (e.detail >= 2) gestes.jouer(liste.pistes, index, liste.origine);
}

/** Le clic droit, par index : le menu de piste, sur le lot. */
export function auMenuDeLigne(index: number, e: MouseEvent, liste: Liste): void {
  const piste = liste.pistes[index];
  if (!piste) return;
  e.preventDefault();
  gestes.ouvrirLeMenu(cibleDe(piste, index, liste), e);
}

/**
 * Le `mousedown`, par index : arme le glissement du lot (V005, PLAT-4).
 *
 * Prend la même `Liste` que les deux autres, et c'est voulu : avec un paramètre `pistes` nu,
 * une vue pouvait passer son ordre filtré au clic et son ordre brut au `mousedown` sans que
 * rien ne le voie — `lotDe()` aurait alors calculé le lot sur une liste que personne ne
 * regarde. Relevé par `invariant-guardian` le 2026-12-06.
 */
export function auPresseDeLigne(index: number, e: MouseEvent, liste: Liste): void {
  const piste = liste.pistes[index];
  if (piste) saisir(lotDe(piste, liste.pistes), e);
}

// --- Les trois mêmes gestes, délégués --------------------------------------------------
//
// `ListeVirtuelle` fait elle-même la délégation et rend un index : les vues qui passent par
// elle appellent les fonctions ci-dessus. Les trois vues qui rendent leur liste à la main
// branchent celles-ci sur leur conteneur.

/** `onclick` d'un conteneur de lignes. */
export function auClicDelegue(e: MouseEvent, liste: Liste): void {
  const porteur = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-action]');
  const index = indexSous(e);
  if (!porteur || index === null) return;
  auClicDeLigne(porteur.dataset.action ?? '', index, e, liste);
}

/** `oncontextmenu` d'un conteneur de lignes. */
export function auMenuDelegue(e: MouseEvent, liste: Liste): void {
  const index = indexSous(e);
  if (index === null) return;
  auMenuDeLigne(index, e, liste);
}

/** `onmousedown` d'un conteneur de lignes. */
export function auPresseDelegue(e: MouseEvent, liste: Liste): void {
  const index = indexSous(e);
  if (index !== null) auPresseDeLigne(index, e, liste);
}
