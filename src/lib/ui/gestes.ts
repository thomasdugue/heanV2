// LE médiateur des gestes de l'interface.
//
// Neuf écrans doivent pouvoir lancer une lecture, ajouter à la file, basculer un favori,
// ouvrir un menu contextuel ou le panneau d'infos. Les faire descendre en propriétés depuis
// `App.svelte` donnerait huit propriétés par vue, à travers trois niveaux de composants — et
// la vue qu'on oublie de brancher est celle qui casse. C'est le motif du médiateur de V1
// (`app.js` et ses slots), qui est la seule partie de son architecture que le postmortem
// garde.
//
// **Ce n'est pas un état global caché** : les implémentations sont INJECTÉES une fois par
// `App.svelte`, et une vue testée reçoit un faux médiateur. Appeler un geste avant le
// branchement lève — fort et tôt — au lieu de ne rien faire en silence, qui est la façon
// dont V1 perdait des clics.

import type { Track } from '../../ipc/client';

export interface CibleDeMenu {
  /** Ce sur quoi le menu s'ouvre. Le libellé des entrées en dépend : un menu dit le verbe
   *  du lieu où il s'ouvre. */
  genre: 'piste' | 'album' | 'artiste' | 'playlist' | 'file';
  pistes: readonly Track[];
  /** L'identifiant du contenant, quand il y en a un : la playlist regardée, par exemple. */
  contenant?: number;
  /** L'index dans la liste affichée, pour les retraits. */
  index?: number;
}

export interface Gestes {
  /** Remplace la file et démarre à `index`. `origine` est ce que l'en-tête de la file dira. */
  jouer: (pistes: readonly Track[], index: number, origine: string) => void;
  ajouterALaFile: (pistes: readonly Track[]) => void;
  basculerFavori: (chemin: string) => void;
  ouvrirLeMenu: (cible: CibleDeMenu, e: MouseEvent) => void;
  ouvrirLesInfos: (piste: Track) => void;
  ajouterAUnePlaylist: (pistes: readonly Track[]) => void;
}

let branche: Gestes | null = null;

export function brancherLesGestes(g: Gestes): void {
  branche = g;
}

function exiger(): Gestes {
  if (branche === null) {
    throw new Error('les gestes de l’interface ne sont pas branchés (brancherLesGestes)');
  }
  return branche;
}

export const gestes: Gestes = {
  jouer: (pistes, index, origine) => exiger().jouer(pistes, index, origine),
  ajouterALaFile: (pistes) => exiger().ajouterALaFile(pistes),
  basculerFavori: (chemin) => exiger().basculerFavori(chemin),
  ouvrirLeMenu: (cible, e) => exiger().ouvrirLeMenu(cible, e),
  ouvrirLesInfos: (piste) => exiger().ouvrirLesInfos(piste),
  ajouterAUnePlaylist: (pistes) => exiger().ajouterAUnePlaylist(pistes),
};

/** Débranche. Réservé aux tests. */
export function debrancherPourTest(): void {
  branche = null;
}
