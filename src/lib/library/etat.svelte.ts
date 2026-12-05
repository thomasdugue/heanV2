// L'état partagé de la bibliothèque. Un seul objet, **jamais réassigné**.
//
// V013 — en V1, `library = {}` cassait la référence que les autres modules détenaient : ils
// continuaient à lire l'ancien objet, donc une vue affichait une bibliothèque périmée sans
// qu'aucune erreur n'apparaisse. Le correctif V1 était une règle écrite (« ne réassigne
// jamais les objets d'état partagés »), c'est-à-dire une chose à retenir.
//
// Ici c'est le runtime qui refuse : l'objet est **gelé**, et il n'est plus exporté du tout.
// Le contenu reste mutable : on vide et on remplit le tableau en place. C'est la même
// décision que `$state.raw` côté performance (docs/PERFORMANCE.md) : la liste de pistes
// n'est pas réactive, et dix mille pistes enveloppées dans des signaux coûteraient de la
// mémoire et du temps à chaque mutation.
//
// Ne pas être réactive, en revanche, a coûté un écran : un `$derived` qui ne lisait que ce
// tableau gelé n'avait **aucune dépendance**, donc Svelte le calculait une fois au montage
// — sur une bibliothèque encore vide — et plus jamais. L'accueil, les compteurs, la
// recherche et les rails ne se remplissaient qu'après avoir navigué ailleurs puis être
// revenu, ce qui recréait le composant. D'où `generation` ci-dessous : UN signal pour toute
// la bibliothèque, lu par les deux accesseurs, qui sont désormais le seul chemin d'accès.
// Le tableau n'est pas proxifié, et un `$derived` qui le lit se recalcule quand il change.
//
// « Chargée ? » n'est PAS un champ de l'objet, et c'est voulu : un champ gelé ne pourrait
// plus changer, et il faudrait le tenir à jour ailleurs — deux endroits pour un seul fait,
// soit exactement la famille de défaut que la base SQLite fait disparaître côté backend.
// C'est une fonction, `estChargee()`, et elle n'a qu'une source.

import type { Track } from '../../ipc/client';

interface EtatBibliotheque {
  /** Toutes les pistes connues, dans l'ordre rendu par le dépôt (tri total, fait en SQL). */
  readonly pistes: Track[];
  /** Lookup O(1) par chemin (B13). Reconstruit en place, jamais remplacé. */
  readonly parChemin: Map<string, Track>;
}

/** L'instance unique. `freeze` la protège de la faute de V013. Jamais exportée. */
const bibliotheque: EtatBibliotheque = Object.freeze({
  pistes: [] as Track[],
  parChemin: new Map<string, Track>(),
});

/**
 * Le compteur de versions. Il n'existe que pour être lu : c'est la lecture qui abonne le
 * `$derived` appelant, puisque le contenu de `bibliotheque` lui est invisible. Incrémenté
 * par les trois mutateurs, et par eux seuls.
 */
let generation = $state(0);
let chargee = $state(false);

/**
 * Les pistes. **Le seul moyen de les obtenir**, pour que personne ne puisse les lire sans
 * s'abonner au même coup. La référence du tableau ne change jamais (V013) : ce qui change,
 * et ce que le `$derived` appelant surveille, c'est `generation`.
 *
 * Le `void generation` n'est pas un reste : c'est l'abonnement. La lecture du signal est
 * écrite ici, et pas déléguée à une fonction voisine, pour qu'elle soit visible au même
 * endroit que ce qu'elle protège — et pour que le test de `bibliotheque-reactive.test.ts`
 * la trouve dans ce corps-ci.
 */
export function toutesLesPistes(): readonly Track[] {
  void generation;
  return bibliotheque.pistes;
}

/** L'index par chemin, même contrat que `toutesLesPistes()`. */
export function indexParChemin(): ReadonlyMap<string, Track> {
  void generation;
  return bibliotheque.parChemin;
}

/**
 * Faux jusqu'au premier chargement réussi. Une bibliothèque vide et une bibliothèque pas
 * encore chargée ne s'affichent pas pareil — V001 (« la home s'affiche complète, sans état
 * partiel ») en dépend.
 */
export function estChargee(): boolean {
  return chargee;
}

/** Remplace le CONTENU de l'état, sans toucher à son identité ni à celle de ses champs. */
export function remplacerLesPistes(pistes: readonly Track[]): void {
  bibliotheque.pistes.length = 0;
  bibliotheque.pistes.push(...pistes);
  bibliotheque.parChemin.clear();
  for (const p of pistes) bibliotheque.parChemin.set(p.path, p);
  chargee = true;
  generation += 1;
}

/** Met à jour en place les pistes que le backend vient de renvoyer après une édition. */
export function majDesPistes(modifiees: readonly Track[]): void {
  for (const p of modifiees) {
    const i = bibliotheque.pistes.findIndex((x) => x.path === p.path);
    if (i >= 0) bibliotheque.pistes[i] = p;
    else bibliotheque.pistes.push(p);
    bibliotheque.parChemin.set(p.path, p);
  }
  generation += 1;
}

/** Retire une piste de l'état, après son exclusion côté backend (INV-06). */
export function oublierLaPiste(chemin: string): void {
  const i = bibliotheque.pistes.findIndex((x) => x.path === chemin);
  if (i >= 0) bibliotheque.pistes.splice(i, 1);
  bibliotheque.parChemin.delete(chemin);
  generation += 1;
}

/** Remet l'état à zéro. Réservé aux tests : l'application ne décharge jamais sa bibliothèque. */
export function reinitialiserPourTest(): void {
  bibliotheque.pistes.length = 0;
  bibliotheque.parChemin.clear();
  chargee = false;
  generation += 1;
}
