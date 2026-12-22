// Les entrées des menus contextuels, construites au même endroit pour les quatre cas.
//
// **Il y a quatre menus en V1, pas un.** Le menu d'une ou plusieurs pistes (`#context-menu`
// du HTML, partagé par la vue Pistes, la page d'album, la file, les playlists et la pochette
// du lecteur), celui d'un album (`showAlbumContextMenu`), celui d'un artiste
// (`showArtistContextMenu`) et celui d'une playlist de la barre latérale
// (`showPlaylistContextMenu`). Les trois derniers construisaient leur HTML à la main dans
// trois fonctions quasi identiques ; ici ils ne sont que des listes d'entrées.
//
// **Le libellé compte ce qui est sélectionné**, et quatre entrées disparaissent en sélection
// multiple : « Go to album », « Go to artist », « Info » et « Lyrics » n'ont pas de sens pour
// un ensemble. C'est `updateContextMenuLabels` de V1, et c'est juste.
//
// **Un menu n'offre pas d'aller là où on est déjà.** V1 masquait « Go to album » sur la page
// d'un album et « Go to artist » sur celle d'un artiste ; `ou` porte cette information.
//
// **Un menu dit le verbe du lieu où il s'ouvre.** C'est la règle que V1 ne tient pas : dans la
// file d'attente et dans une playlist, il affichait le menu de la bibliothèque, inchangé —
// « Add to queue » sur une piste déjà dans la file, et aucune entrée pour retirer la piste de
// la playlist regardée. Deux entrées sont donc ajoutées, et ce sont des écarts assumés :
// `Remove from queue` et `Remove from this playlist`. Elles ne sont PAS en rouge — elles sont
// réversibles. Le rouge reste pour « Remove from library », qui est définitif.

import type { CibleDeMenu } from './gestes';
import type { Vue } from '../etat/vue.svelte';

export interface EntreeDeMenu {
  id: string;
  libelle: string;
  destructive?: boolean;
  separateurAvant?: boolean;
}

/** Les entrées du menu, quel que soit ce sur quoi il s'ouvre. `ou` est la vue courante. */
export function entreesDuMenu(cible: CibleDeMenu, ou?: Vue['nom']): EntreeDeMenu[] {
  // Un `switch` et non deux `if` : le discriminant de `CibleDEnsemble` est lui-même une
  // union (`'artiste' | 'collection'`), et TypeScript ne retire pas ce membre du cas restant
  // quand on l'exclut par un `||`. Le `switch` le rétrécit, lui.
  switch (cible.genre) {
    case 'album':
      return entreesDAlbum(ou);
    case 'artiste':
    case 'collection':
      return entreesDUnEnsemble();
    default:
      return entreesDePistes(cible.pistes.length, cible.genre === 'file', cible.contenant, ou);
  }
}

function entreesDePistes(
  n: number,
  dansLaFile: boolean,
  contenant: number | undefined,
  ou: Vue['nom'] | undefined,
): EntreeDeMenu[] {
  const plusieurs = n > 1;
  const out: EntreeDeMenu[] = [
    { id: 'jouer', libelle: plusieurs ? `Play ${n} tracks` : 'Play' },
    { id: 'file', libelle: plusieurs ? `Add ${n} to queue` : 'Add to queue' },
    { id: 'playlist', libelle: plusieurs ? `Add ${n} to playlist` : 'Add to playlist' },
  ];

  if (!plusieurs) {
    // Le second groupe du menu. Les deux premières entrées sont masquées là où elles ne
    // mèneraient nulle part — on est déjà sur la page —, et le filet se pose sur la PREMIÈRE
    // qui survit : le calculer sur une entrée fixe laisserait un filet orphelin en tête de
    // groupe le jour où cette entrée disparaît.
    const groupe: EntreeDeMenu[] = [];
    if (ou !== 'album') groupe.push({ id: 'album', libelle: 'Go to album' });
    if (ou !== 'artiste' && ou !== 'artistes') groupe.push({ id: 'artiste', libelle: 'Go to artist' });
    groupe.push({ id: 'infos', libelle: 'Info' });
    groupe.push({ id: 'paroles', libelle: 'Lyrics' });
    const premiere = groupe[0];
    if (premiere) premiere.separateurAvant = true;
    out.push(...groupe);
  }

  // « Edit Metadata » de V1, au singulier comme au pluriel — là-bas le pluriel ouvrait la
  // modale d'édition en lot, et c'est le même écran ici.
  out.push({
    id: 'editer',
    libelle: plusieurs ? `Edit ${n} tracks` : 'Edit metadata',
    separateurAvant: plusieurs,
  });

  if (dansLaFile) {
    out.push({ id: 'retirerFile', libelle: 'Remove from queue', separateurAvant: true });
  }
  if (contenant !== undefined) {
    out.push({
      id: 'retirerPlaylist',
      libelle: plusieurs ? `Remove ${n} from this playlist` : 'Remove from this playlist',
      separateurAvant: true,
    });
  }

  out.push({
    id: 'exclure',
    libelle: plusieurs ? `Remove ${n} tracks from library` : 'Remove from library',
    destructive: true,
    separateurAvant: true,
  });
  return out;
}

/**
 * Le menu d'un album. Les trois entrées de `showAlbumContextMenu` de V1, dans son ordre, plus
 * une quatrième.
 *
 * **« Go to album » est un écart assumé, et il a une cause datée.** Depuis le 2026-12-05, un
 * clic sur « Recently Played » LANCE l'album au lieu d'ouvrir sa page — c'est le comportement
 * de V1, dont la section listait des pistes. Mais là-bas le clic gauche de la carte d'album
 * ouvrait la page, donc V1 n'a jamais eu besoin de ce verbe dans son menu ; ici la rangée de
 * la reprise perdait son seul chemin vers la page. L'entrée le rend, et elle le rend partout
 * où ce menu s'ouvre : les deux rangées de l'accueil, la grille de la vue Albums, les albums
 * d'une page artiste.
 *
 * Elle est placée **après** les verbes d'action et dans son propre groupe, comme le « Go to
 * album » du menu d'une piste, qui ouvre lui aussi le second groupe : les deux menus se lisent
 * donc dans le même ordre — ce qu'on fait au disque, puis où l'on va.
 *
 * Et elle suit la règle qui vaut déjà pour le menu d'une piste : **on n'offre pas d'aller là
 * où on est déjà.** Sur la page de l'album, où le clic droit de l'en-tête ouvre ce même menu,
 * elle n'apparaît pas.
 */
function entreesDAlbum(ou: Vue['nom'] | undefined): EntreeDeMenu[] {
  const out: EntreeDeMenu[] = [
    { id: 'jouerAlbum', libelle: 'Play album' },
    { id: 'fileAlbum', libelle: 'Add to queue' },
    { id: 'playlistDepuisAlbum', libelle: 'Create playlist from this album', separateurAvant: true },
  ];
  if (ou !== 'album') {
    out.push({ id: 'allerALAlbum', libelle: 'Go to album', separateurAvant: true });
  }
  return out;
}

/** Le menu d'un artiste ou d'une collection. V1 n'en offrait que deux sur un artiste, et il
 *  avait raison : « Go to artist » depuis la carte d'un artiste serait le clic gauche. */
function entreesDUnEnsemble(): EntreeDeMenu[] {
  return [
    { id: 'jouerEnsemble', libelle: 'Play all' },
    { id: 'fileEnsemble', libelle: 'Add to queue' },
  ];
}

/**
 * Le menu d'une playlist de la barre latérale.
 *
 * `systeme` vrai pour les favoris : V1 masquait « Delete » sur une playlist système
 * (`playlist.isSystem || playlist.id === 'favorites'`). Il laissait « Rename » — renommer la
 * collection « Favorites » n'a pas de sens, donc elle part aussi, et c'est un écart assumé.
 */
export function entreesDePlaylist(systeme = false, sansLecture = false): EntreeDeMenu[] {
  // `sansLecture` sert l'en-tête de la vue Playlist : « Play » et « Add to queue » y sont déjà
  // des boutons visibles, et la planche ne met que Rename / Export M3U / Delete derrière le
  // « … ». Les répéter dans le menu ferait deux chemins pour le même verbe à 20 px d'écart.
  const out: EntreeDeMenu[] = [];
  if (!sansLecture) {
    out.push({ id: 'jouerPlaylist', libelle: 'Play' });
    out.push({ id: 'filePlaylist', libelle: 'Add to queue' });
  }
  if (!systeme) out.push({ id: 'renommer', libelle: 'Rename', separateurAvant: !sansLecture });
  out.push({ id: 'exporter', libelle: 'Export M3U', separateurAvant: systeme && !sansLecture });
  if (!systeme) out.push({ id: 'supprimer', libelle: 'Delete playlist', destructive: true });
  return out;
}
