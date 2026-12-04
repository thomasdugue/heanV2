// Ce sur quoi un menu contextuel s'ouvre, construit à partir de ce que les vues ont en main.
//
// Trois constructeurs et non trois objets littéraux recopiés dans sept vues : une cible
// d'album porte quatre champs, dont l'artiste — et « l'artiste d'un album » est une règle
// (`album_artiste` quand il existe, l'artiste de la première piste sinon, parce que sur une
// compilation ce dernier est un invité pris au hasard). Recopiée, cette règle part de travers
// quelque part : c'est exactement ce qui est arrivé en V1, où le menu d'un album d'une
// compilation proposait « Create playlist from this album » nommée d'après un featuring.

import type { Track } from '../../ipc/client';
import type { Album, Artiste } from '../library/groupement';
import type { CibleDAlbum, CibleDEnsemble } from './gestes';

/** L'artiste d'un album : l'album artist quand il existe. */
export function artisteDeLAlbum(a: Album): string {
  const p = a.pistes[0];
  return p?.album_artiste?.trim() || p?.artiste || '';
}

export function cibleDAlbum(a: Album): CibleDAlbum {
  return { genre: 'album', cle: a.cle, nom: a.nom, artiste: artisteDeLAlbum(a), pistes: a.pistes };
}

export function cibleDArtiste(a: Artiste): CibleDEnsemble {
  return { genre: 'artiste', nom: a.nom, pistes: a.pistes };
}

/**
 * Une collection : les favoris, et plus tard tout ensemble qui n'est ni un album ni un
 * artiste. Elle n'offre que « Play all » et « Add to queue » — c'est le menu d'artiste de V1,
 * et c'est tout ce dont une liste sans identité de disque a besoin.
 */
export function cibleDeCollection(nom: string, pistes: readonly Track[]): CibleDEnsemble {
  return { genre: 'collection', nom, pistes };
}
