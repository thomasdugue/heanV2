// Le calcul de la mosaïque d'une playlist : quelles pochettes, dans quelles cases.
//
// Il vit dans un `.ts` et non dans le composant pour une raison précise : c'est ici que
// **deux comportements du contrat anti-régression** se jouent — W002 (pas de cellule noire
// fantôme) et W003 (un album « feat. » n'apparaît qu'une fois) — et les tests tournent en
// Node, sans DOM. Une règle enfermée dans un composant Svelte n'est vérifiable qu'en
// rendant l'écran ; sortie ici, elle est vérifiable tout court.

import type { Track } from '../../ipc/client';

export interface CaseDeMosaique {
  /** La clé d'album venue du backend. Jamais recalculée ici (INV-01). */
  cle: string;
  nom: string;
  chemins: string[];
}

/** Au plus quatre albums distincts, un par CLÉ D'ALBUM. */
export function albumsDeLaMosaique(
  chemins: readonly string[],
  parChemin: ReadonlyMap<string, Track>,
): CaseDeMosaique[] {
  const vus = new Set<string>();
  const out: CaseDeMosaique[] = [];
  for (const chemin of chemins) {
    const piste = parChemin.get(chemin);
    if (!piste) continue;
    // **W003.** La clé d'album ignore l'artiste : deux pistes du même disque créditées
    // « X » et « X feat. Y » tombent sur la même clé, donc la pochette n'apparaît qu'une
    // fois. Dédoublonner sur artiste + album les séparerait, et la même image remplirait
    // les quatre cases.
    if (vus.has(piste.cle_album)) continue;
    vus.add(piste.cle_album);
    out.push({ cle: piste.cle_album, nom: piste.album, chemins: [chemin] });
    if (out.length === 4) break;
  }
  return out;
}

/**
 * Les cases à rendre. **W002** : avec trois pochettes, la quatrième case répète la première.
 *
 * Une case vide dans un carré de 28 px ne se lit pas comme « cet album n'a que trois
 * pochettes », elle se lit comme un défaut d'affichage — c'est la cellule noire fantôme que
 * V1 a corrigée quatre fois.
 */
export function casesDeLaMosaique(albums: readonly CaseDeMosaique[]): CaseDeMosaique[] {
  if (albums.length !== 3) return [...albums];
  return [...albums, albums[0] as CaseDeMosaique];
}
