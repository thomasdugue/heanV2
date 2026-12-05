// Les trois « Mixes » de la planche `Main` : Audiophile, Long Albums, Discover.
//
// **Ils n'existaient pas, et la planche ne dit pas ce qu'ils sont** — elle pose trois cartes
// avec un nom. Trois sélections ont donc été définies ici, et chacune est MESURABLE sur la
// bibliothèque : une carte qui proposerait un mélange au hasard serait une carte qui ne
// promet rien, et la deuxième fois qu'on clique dessus on cesse de la croire.
//
//   Audiophile    — les pistes en 24 bits, ou échantillonnées à 88,2 kHz et au-delà.
//                   C'est la définition qui a un sens pour qui achète un DAC : ce qui dépasse
//                   le CD. Le seuil de 88,2 et non 96 parce que le double du 44,1 est du
//                   haute résolution au même titre que le double du 48.
//   Long Albums   — les albums de 50 minutes et plus, pistes dans l'ordre du disque.
//                   50 min : au-delà de ce qu'un vinyle tient, donc le disque a été pensé
//                   pour être écouté d'un bout à l'autre sans retourner la galette.
//   Discover      — les albums absents des DOUZE derniers écoutés. Pas « jamais joué » :
//                   le relevé d'écoutes est local ET plafonné (`ecoutes.svelte.ts`, COMBIEN
//                   = 12), donc le treizième album jamais rejoué y réapparaît. Le libellé de
//                   la carte le dit, parce qu'une carte qui promet « jamais écouté » sur une
//                   bibliothèque de 336 albums promet « tout sauf douze ».
//
// **Un mélange vide n'est pas montré.** Une bibliothèque sans 24 bits n'a pas de mélange
// Audiophile, et une carte qui ouvrirait le vide est pire qu'une carte absente.

import type { Track } from '../../ipc/client';
import type { Album } from './groupement';

export interface Melange {
  /** La clé technique, pour les listes `{#each}` et les tests. */
  id: 'audiophile' | 'longs' | 'decouvrir';
  /** La légende du haut de la carte. */
  genre: string;
  nom: string;
  /** Ce que la carte annonce : le nombre d'éléments, avec son unité. */
  combien: string;
  /** Les pistes à jouer, dans l'ordre voulu. */
  pistes: readonly Track[];
  /** La pochette de la carte : le chemin d'une piste. */
  chemin: string;
}

/** La haute résolution : au-delà du CD. Voir l'en-tête pour le seuil. Non exporté — un seul
 *  lecteur, et `BadgeQualite` a sa propre échelle de paliers, qui est une autre question. */
function estHauteResolution(p: Track): boolean {
  return (p.bits ?? 0) >= 24 || (p.echantillonnage ?? 0) >= 88_200;
}

/** 50 minutes en millisecondes — un seuil choisi, pas mesuré : c'est au-delà de ce qu'un
 *  vinyle tient, donc le disque a été pensé pour s'écouter d'un bout à l'autre. */
const LONG_MS = 50 * 60 * 1000;

function dureeDe(album: Album): number {
  return album.pistes.reduce((t, p) => t + p.duree_ms, 0);
}

/** Les pistes d'un album dans l'ordre du disque : disque, puis numéro, puis chemin. */
function dansLOrdre(album: Album): readonly Track[] {
  return [...album.pistes].sort(
    (a, b) =>
      (a.disque ?? 1) - (b.disque ?? 1) ||
      (a.piste ?? 0) - (b.piste ?? 0) ||
      a.path.localeCompare(b.path),
  );
}

function unite(n: number, mot: string): string {
  return `${n.toLocaleString('en-US')} ${n === 1 ? mot : `${mot}s`}`;
}

/**
 * Les trois mélanges, ceux qui ont de la matière.
 *
 * `dejaEcoutes` est l'ensemble des clés d'album du relevé d'écoutes local, plafonné à douze
 * par celui-ci. Il arrive en paramètre et n'est pas lu ici : ce module ne connaît pas `localStorage`, donc il se teste
 * sans navigateur.
 */
export function melangesDe(
  albums: readonly Album[],
  pistes: readonly Track[],
  dejaEcoutes: ReadonlySet<string>,
): readonly Melange[] {
  const hauteRes = pistes.filter(estHauteResolution);
  const longs = albums.filter((a) => dureeDe(a) >= LONG_MS);
  const jamais = albums.filter((a) => !dejaEcoutes.has(a.cle));

  const out: Melange[] = [];

  if (hauteRes.length > 0) {
    out.push({
      id: 'audiophile',
      genre: 'Mix',
      nom: 'Audiophile',
      combien: unite(hauteRes.length, 'track'),
      // Les pistes sont déjà triées par le dépôt (album, disque, piste, chemin) : filtrer
      // conserve cet ordre, donc un mélange Audiophile s'écoute album par album.
      pistes: hauteRes,
      chemin: hauteRes[0]?.path ?? '',
    });
  }

  if (longs.length > 0) {
    out.push({
      id: 'longs',
      genre: 'Mix',
      nom: 'Long Albums',
      combien: unite(longs.length, 'album'),
      pistes: longs.flatMap((a) => dansLOrdre(a)),
      chemin: longs[0]?.pistes[0]?.path ?? '',
    });
  }

  if (jamais.length > 0) {
    out.push({
      id: 'decouvrir',
      genre: 'Mix',
      nom: 'Discover',
      combien: `${unite(jamais.length, 'album')} · outside your last 12`,
      pistes: jamais.flatMap((a) => dansLOrdre(a)),
      chemin: jamais[0]?.pistes[0]?.path ?? '',
    });
  }

  return out;
}
