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

/**
 * Ce sur quoi un menu contextuel s'ouvre — **un objet discriminé**, parce que les trois cas
 * ne portent pas la même chose et que V1 l'avait appris à ses frais : là-bas le menu d'un
 * album et celui d'une piste étaient deux fonctions de 90 lignes qui construisaient leur HTML
 * à la main, et le troisième — l'artiste — en était une copie à deux entrées près.
 *
 * Le genre décide des entrées ET de ce qu'elles font. « Play » sur une piste et « Play album »
 * sur un disque ne sont pas la même action, et le type empêche de les confondre.
 */
export type CibleDeMenu = CibleDePistes | CibleDAlbum | CibleDEnsemble;

/** Une ou plusieurs pistes. `file` est le même menu, plus « Remove from queue ». */
export interface CibleDePistes {
  genre: 'piste' | 'file';
  pistes: readonly Track[];
  /** L'identifiant du contenant, quand il y en a un : la playlist regardée, par exemple. */
  contenant?: number;
  /** L'index dans la liste affichée, pour les retraits. */
  index?: number;
}

/** Un album entier : sa carte dans une grille, un carrousel, ou l'en-tête de sa page. */
export interface CibleDAlbum {
  genre: 'album';
  /** La clé venue du backend. Jamais recalculée ici (INV-01). */
  cle: string;
  nom: string;
  /** L'album artist quand il existe : c'est lui qui nomme la playlist créée depuis l'album. */
  artiste: string;
  pistes: readonly Track[];
}

/**
 * Un ENSEMBLE de pistes qu'on désigne par son nom : un artiste (sa carte, son rond dans
 * « Top Artists ») ou une collection (les favoris de la barre latérale).
 *
 * Les deux portent le même menu — « Play all » et « Add to queue » —, et c'est exactement
 * celui de `showArtistContextMenu` de V1. Les distinguer donnerait deux fois les mêmes deux
 * entrées, ce qui est la façon dont V1 s'est retrouvé avec trois constructeurs de menu
 * presque identiques.
 */
export interface CibleDEnsemble {
  genre: 'artiste' | 'collection';
  nom: string;
  pistes: readonly Track[];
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
