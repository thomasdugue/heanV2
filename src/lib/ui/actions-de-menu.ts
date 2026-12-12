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
import type { CibleDAlbum, CibleDEnsemble, CibleDePistes } from './gestes';

/** Ce qu'une playlist ouverte au menu permet. Les cinq verbes de `entreesDePlaylist`. */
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
  /** Ouvre l'écran d'édition des métadonnées, sur une piste ou sur un lot. */
  editer: (pistes: readonly Track[]) => void;
  renommer: (p: SurUnePlaylist) => void;
  supprimer: (p: SurUnePlaylist) => void;
  /** Enregistre la playlist en M3U, là où l'utilisateur le demande. */
  exporter: (p: SurUnePlaylist) => Promise<void>;
  choisirUnePlaylist: (pistes: readonly Track[]) => void;
  /** Crée une playlist déjà remplie — « Create playlist from this album ». */
  creerDepuis: (nom: string, chemins: readonly string[]) => Promise<void>;
  retirerDeLaFile: (index: number) => void;
  /** Retire un LOT : la sélection multiple est entrée dans la page d'une playlist le
   *  2026-12-06, et retirer la seule première piste de douze est le défaut de V1 par
   *  excellence — le menu annonce un nombre, l'action en fait une. */
  retirerDUnePlaylist: (contenant: number, chemins: readonly string[]) => Promise<void>;
  exclure: (chemin: string) => Promise<void>;
}

/** Les cinq verbes du menu d'une playlist de la barre latérale. */
export async function surUnePlaylist(id: string, p: SurUnePlaylist, c: Capacites): Promise<void> {
  if (id === 'jouerPlaylist') c.jouer(p.chemins, 0, p.nom);
  else if (id === 'filePlaylist') c.ajouterALaFile(p.pistes);
  else if (id === 'renommer') c.renommer(p);
  else if (id === 'supprimer') c.supprimer(p);
  else if (id === 'exporter') await c.exporter(p);
}

/**
 * Les quatre verbes du menu d'un album.
 *
 * Le nom de la playlist créée est `artiste - album`, celui de V1. Il est construit ici et non
 * dans la coquille parce que c'est une décision de produit, pas de câblage : un album sans
 * artiste tagué ne doit pas donner une playlist nommée « - Album ».
 *
 * « Go to album » passe par la MÊME capacité que le « Go to album » du menu d'une piste, et
 * avec la clé que la cible porte — jamais une clé recalculée (INV-01). Un second chemin de
 * navigation serait la façon dont les deux finissent par diverger.
 */
export async function surUnAlbum(id: string, a: CibleDAlbum, c: Capacites): Promise<void> {
  const chemins = a.pistes.map((p) => p.path);
  if (id === 'jouerAlbum') c.jouer(chemins, 0, a.nom);
  else if (id === 'fileAlbum') c.ajouterALaFile(a.pistes);
  else if (id === 'allerALAlbum') c.allerALAlbum(a.cle);
  else if (id === 'playlistDepuisAlbum') {
    const nom = a.artiste.trim() === '' ? a.nom : `${a.artiste} - ${a.nom}`;
    await c.creerDepuis(nom, chemins);
  }
}

/** Les deux verbes du menu d'un artiste ou d'une collection. */
export function surUnEnsemble(id: string, a: CibleDEnsemble, c: Capacites): void {
  if (id === 'jouerEnsemble') c.jouer(a.pistes.map((p) => p.path), 0, a.nom);
  else if (id === 'fileEnsemble') c.ajouterALaFile(a.pistes);
}

/**
 * Les verbes du menu d'une ou plusieurs pistes.
 *
 * Les quatre entrées qui n'ont de sens qu'au singulier — album, artiste, infos, paroles —
 * agissent sur la PREMIÈRE piste, et `menus.ts` les a déjà retirées en sélection multiple :
 * la garde est donc double, et c'est voulu. Une entrée affichée qui ne fait rien est le
 * défaut que V1 collectionnait.
 */
export async function surDesPistes(id: string, cible: CibleDePistes, c: Capacites): Promise<void> {
  const premiere = cible.pistes[0];

  if (id === 'jouer') {
    c.jouer(cible.pistes.map((p) => p.path), 0, 'Selection');
  } else if (id === 'file') {
    c.ajouterALaFile(cible.pistes);
  } else if (id === 'playlist') {
    c.choisirUnePlaylist(cible.pistes);
  } else if (id === 'editer') {
    c.editer(cible.pistes);
  } else if (id === 'album' && premiere) {
    c.allerALAlbum(premiere.cle_album);
  } else if (id === 'artiste' && premiere) {
    c.allerALArtiste(premiere.album_artiste?.trim() || premiere.artiste);
  } else if ((id === 'infos' || id === 'paroles') && premiere) {
    c.ouvrirSurLaPiste(premiere, id);
  } else if (id === 'retirerFile' && cible.index !== undefined) {
    c.retirerDeLaFile(cible.index);
  } else if (id === 'retirerPlaylist' && cible.contenant !== undefined) {
    // En un seul appel, et non une boucle : le dépôt sait retirer plusieurs chemins d'un
    // coup, donc une écriture et un rafraîchissement au lieu de N.
    await c.retirerDUnePlaylist(cible.contenant, cible.pistes.map((x) => x.path));
  } else if (id === 'exclure') {
    // Une par une, et en série : chacune écrit dans la base, et l'exclusion est DÉFINITIVE
    // (INV-06). Les lancer en parallèle gagnerait quelques millisecondes et perdrait la
    // garantie qu'un échec au milieu laisse un état lisible.
    for (const p of cible.pistes) await c.exclure(p.path);
  }
}
