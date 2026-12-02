// La recherche de la planche `Main` : trois sections, quatre résultats chacune.
//
// **Elle n'existait pas du tout.** Le champ de recherche est la première chose que la planche
// pose dans la zone de contenu, et l'application n'en avait aucun — une bibliothèque de 3 421
// pistes ne se parcourait qu'en descendant des listes.
//
// **Elle ne parle à personne.** Tout se joue sur la liste déjà chargée en mémoire : aucun
// aller-retour IPC, aucune requête SQL, donc aucune latence sur un NAS. C'est ce qui permet de
// filtrer à chaque frappe sans débounce — mesuré ci-dessous.
//
// **Le coût, mesuré.** Un balayage de 3 421 pistes avec trois `includes` par piste tient en
// moins d'une milliseconde sur la machine de Thomas ; le regroupement en albums et en artistes
// est fait UNE fois par l'appelant et passé ici, parce que lui, il coûte (deux `Map` sur toute
// la bibliothèque). Refaire le regroupement à chaque frappe serait le défaut de V1, qui
// reconstruisait sa vue d'albums à chaque rendu.
//
// La casse et les accents : `toLowerCase()` seul, comme la planche. Pas de normalisation
// Unicode — elle appartient au backend et à lui seul (INV-01), et une normalisation écrite ici
// serait une deuxième implémentation de la même chose.

import type { Track } from '../../ipc/client';
import type { Album, Artiste } from './groupement';

/** Combien de résultats par section. La planche en montre quatre. */
export const PAR_SECTION = 4;

export interface Trouvaille {
  /** Ce qu'un clic doit faire. L'appelant navigue, ce module ne navigue pas. */
  cible:
    | { nom: 'artiste'; artiste: string }
    | { nom: 'album'; cle: string }
    | { nom: 'piste'; piste: Track };
  /** La ligne du haut : le nom. */
  titre: string;
  /** La ligne du bas : l'artiste, l'album, ou le nombre d'albums. */
  detail: string;
  /** La pochette à montrer : un chemin de piste, dont l'appelant tire l'image. */
  chemin: string;
  /** Rond pour un artiste, carré pour le reste. La planche le fait, et ça dit le genre. */
  rond: boolean;
}

export interface Section {
  titre: 'Artists' | 'Albums' | 'Tracks';
  trouvailles: readonly Trouvaille[];
}

/** Le texte cherché, prêt à comparer. Vide = la recherche n'est pas ouverte. */
export function normaliser(saisie: string): string {
  return saisie.trim().toLowerCase();
}

function contient(champs: readonly (string | null | undefined)[], quoi: string): boolean {
  return champs.some((c) => (c ?? '').toLowerCase().includes(quoi));
}

/** La première piste d'un album par ordre de chemin : la même que celle dont vient son nom. */
function pochetteDe(pistes: readonly Track[]): string {
  return [...pistes].sort((a, b) => a.path.localeCompare(b.path))[0]?.path ?? '';
}

/**
 * Les trois sections, dans l'ordre de la planche : artistes, albums, pistes.
 *
 * Une section sans résultat n'apparaît pas — c'est ce que fait la planche, et c'est ce qui
 * évite un panneau de trois titres vides sur une recherche qui ne donne qu'une piste.
 */
export function chercher(
  saisie: string,
  albums: readonly Album[],
  artistes: readonly Artiste[],
  pistes: readonly Track[],
): readonly Section[] {
  const quoi = normaliser(saisie);
  if (quoi === '') return [];

  const trouvesArtistes = artistes
    .filter((a) => contient([a.nom], quoi))
    .slice(0, PAR_SECTION)
    .map<Trouvaille>((a) => ({
      cible: { nom: 'artiste', artiste: a.nom },
      titre: a.nom,
      detail: `${a.albums.length} ${a.albums.length === 1 ? 'album' : 'albums'}`,
      chemin: pochetteDe(a.pistes),
      rond: true,
    }));

  const trouvesAlbums = albums
    .filter((a) => contient([a.nom, a.pistes[0]?.album_artiste, a.pistes[0]?.artiste], quoi))
    .slice(0, PAR_SECTION)
    .map<Trouvaille>((a) => ({
      cible: { nom: 'album', cle: a.cle },
      titre: a.nom,
      detail: a.pistes[0]?.album_artiste?.trim() || a.pistes[0]?.artiste || '',
      chemin: pochetteDe(a.pistes),
      rond: false,
    }));

  const trouvesPistes = pistes
    .filter((p) => contient([p.titre, p.artiste, p.album], quoi))
    .slice(0, PAR_SECTION)
    .map<Trouvaille>((p) => ({
      cible: { nom: 'piste', piste: p },
      titre: p.titre,
      detail: `${p.artiste} · ${p.album}`,
      chemin: p.path,
      rond: false,
    }));

  return [
    { titre: 'Artists' as const, trouvailles: trouvesArtistes },
    { titre: 'Albums' as const, trouvailles: trouvesAlbums },
    { titre: 'Tracks' as const, trouvailles: trouvesPistes },
  ].filter((s) => s.trouvailles.length > 0);
}
