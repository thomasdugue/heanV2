// Ce qu'une entrée de menu contextuel FAIT. Le pendant de `menus.ts`, qui dit ce qu'elle
// montre.
//
// Les deux moitiés vivaient dans deux fichiers depuis le début pour le libellé, et dans un
// seul pour l'action : la coquille portait le `if (id === …)` de quinze branches. Elle a été
// séparée le 2026-12-02 pour une raison de taille — `App.svelte` franchissait les 400 lignes
// que `./check` refuse en recevant les deux nouveaux rappels de la barre latérale — et la
// frontière est la même que partout ailleurs ici : la coquille CÂBLE, ce module-ci sait ce
// qu'un verbe de menu veut dire.
//
// Rien n'est décidé ici que la coquille ne pourrait décider : toutes les capacités arrivent
// en paramètres, donc ce module est testable sans Tauri et ne peut rien appeler qu'on ne lui
// ait donné.

import type { Track } from '../../ipc/client';
import type { CibleDeMenu } from './gestes';

/** Ce qu'une playlist ouverte au menu permet. Les quatre verbes de `entreesDePlaylist`. */
export interface SurUnePlaylist {
  id: number;
  nom: string;
  /** Les chemins, dans l'ordre de la playlist. */
  chemins: readonly string[];
  /** Les pistes retrouvées dans la bibliothèque. Plus courte que `chemins` si l'une manque. */
  pistes: readonly Track[];
}

export interface Capacites {
  jouer: (chemins: readonly string[], index: number, origine: string) => void;
  ajouterALaFile: (pistes: readonly Track[]) => void;
  allerALAlbum: (cle: string) => void;
  allerALArtiste: (artiste: string) => void;
  ouvrirSurLaPiste: (piste: Track, lequel: 'infos' | 'paroles') => void;
  renommer: (p: SurUnePlaylist) => void;
  supprimer: (p: SurUnePlaylist) => void;
  choisirUnePlaylist: (pistes: readonly Track[]) => void;
  retirerDeLaFile: (index: number) => void;
  retirerDUnePlaylist: (contenant: number, chemin: string) => Promise<void>;
  exclure: (chemin: string) => Promise<void>;
}

/** Les quatre verbes du menu d'une playlist de la barre latérale. */
export function surUnePlaylist(id: string, p: SurUnePlaylist, c: Capacites): void {
  if (id === 'jouerPlaylist') c.jouer(p.chemins, 0, p.nom);
  else if (id === 'filePlaylist') c.ajouterALaFile(p.pistes);
  else if (id === 'renommer') c.renommer(p);
  else if (id === 'supprimer') c.supprimer(p);
}

/**
 * Les verbes du menu d'une ou plusieurs pistes.
 *
 * Les quatre entrées qui n'ont de sens qu'au singulier — album, artiste, infos, paroles —
 * agissent sur la PREMIÈRE piste, et `menus.ts` les a déjà retirées en sélection multiple :
 * la garde est donc double, et c'est voulu. Une entrée affichée qui ne fait rien est le
 * défaut que V1 collectionnait.
 */
export async function surDesPistes(id: string, cible: CibleDeMenu, c: Capacites): Promise<void> {
  const premiere = cible.pistes[0];

  if (id === 'jouer') {
    c.jouer(cible.pistes.map((p) => p.path), 0, 'Selection');
  } else if (id === 'file') {
    c.ajouterALaFile(cible.pistes);
  } else if (id === 'playlist') {
    c.choisirUnePlaylist(cible.pistes);
  } else if (id === 'album' && premiere) {
    c.allerALAlbum(premiere.cle_album);
  } else if (id === 'artiste' && premiere) {
    c.allerALArtiste(premiere.album_artiste?.trim() || premiere.artiste);
  } else if ((id === 'infos' || id === 'paroles') && premiere) {
    c.ouvrirSurLaPiste(premiere, id);
  } else if (id === 'retirerFile' && cible.index !== undefined) {
    c.retirerDeLaFile(cible.index);
  } else if (id === 'retirerPlaylist' && cible.contenant !== undefined && premiere) {
    await c.retirerDUnePlaylist(cible.contenant, premiere.path);
  } else if (id === 'exclure') {
    // Une par une, et en série : chacune écrit dans la base, et l'exclusion est DÉFINITIVE
    // (INV-06). Les lancer en parallèle gagnerait quelques millisecondes et perdrait la
    // garantie qu'un échec au milieu laisse un état lisible.
    for (const p of cible.pistes) await c.exclure(p.path);
  }
}
