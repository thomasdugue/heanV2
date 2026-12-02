// Les entrées des menus contextuels, construites au même endroit pour les six cas.
//
// **Le libellé compte ce qui est sélectionné**, et trois entrées disparaissent en sélection
// multiple : « Go to album », « Go to artist » et « Info » n'ont pas de sens pour un ensemble.
// C'est `updateContextMenuLabels` de V1, et c'est juste.
//
// **Un menu dit le verbe du lieu où il s'ouvre.** C'est la règle que V1 ne tient pas : dans la
// file d'attente et dans une playlist, il affichait le menu de la bibliothèque, inchangé —
// « Add to queue » sur une piste déjà dans la file, et aucune entrée pour retirer la piste de
// la playlist regardée. Deux entrées sont donc ajoutées, et ce sont des écarts assumés :
// `Remove from queue` et `Remove from this playlist`. Elles ne sont PAS en rouge — elles sont
// réversibles. Le rouge reste pour « Remove from library », qui est définitif.

import type { CibleDeMenu } from './gestes';

export interface EntreeDeMenu {
  id: string;
  libelle: string;
  destructive?: boolean;
  separateurAvant?: boolean;
}

export function entreesDuMenu(cible: CibleDeMenu): EntreeDeMenu[] {
  const n = cible.pistes.length;
  const plusieurs = n > 1;
  const out: EntreeDeMenu[] = [
    { id: 'jouer', libelle: plusieurs ? `Play ${n} tracks` : 'Play' },
    { id: 'file', libelle: plusieurs ? `Add ${n} to queue` : 'Add to queue' },
    { id: 'playlist', libelle: plusieurs ? `Add ${n} to playlist` : 'Add to playlist' },
  ];

  if (!plusieurs) {
    out.push({ id: 'album', libelle: 'Go to album', separateurAvant: true });
    out.push({ id: 'artiste', libelle: 'Go to artist' });
    out.push({ id: 'infos', libelle: 'Info' });
    out.push({ id: 'paroles', libelle: 'Lyrics' });
  }

  if (cible.genre === 'file') {
    out.push({ id: 'retirerFile', libelle: 'Remove from queue', separateurAvant: true });
  }
  if (cible.contenant !== undefined) {
    out.push({ id: 'retirerPlaylist', libelle: 'Remove from this playlist', separateurAvant: true });
  }

  out.push({
    id: 'exclure',
    libelle: plusieurs ? `Remove ${n} tracks from library` : 'Remove from library',
    destructive: true,
    separateurAvant: true,
  });
  return out;
}

/** Le menu d'une playlist de la barre latérale. */
export function entreesDePlaylist(): EntreeDeMenu[] {
  return [
    { id: 'jouerPlaylist', libelle: 'Play' },
    { id: 'filePlaylist', libelle: 'Add to queue' },
    { id: 'renommer', libelle: 'Rename', separateurAvant: true },
    { id: 'supprimer', libelle: 'Delete playlist', destructive: true },
  ];
}
