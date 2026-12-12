// La sélection de pistes : `Cmd`+clic pour ajouter, `Shift`+clic pour une plage.
//
// Un `Set` de chemins, et un **point d'ancrage** — la dernière piste cliquée sans modificateur.
// L'ancrage est ce que V1 n'avait pas : sans lui, `Shift`+clic part de la première piste
// sélectionnée, ce qui donne une plage fausse dès qu'on a cliqué ailleurs entre-temps.
//
// **`SvelteSet` et non `$state(new Set())`**, et c'est tout sauf un détail de style : la
// seconde forme n'est PAS réactive. `proxy()` rend intact tout objet dont le prototype n'est
// ni `Object.prototype` ni `Array.prototype` (`svelte/src/internal/client/proxy.js:51`), donc
// `Set.prototype` sort par cette porte — sans erreur, sans avertissement. Le Set fonctionnait,
// la sélection était juste, et AUCUNE ligne ne se repeignait : `estSelectionnee()` ne lisait
// aucun signal, donc `class:selectionnee` n'était jamais réévalué. Relevé par
// `invariant-guardian` le 2026-12-06 sur le code émis en mode client, le jour où la sélection
// est entrée dans les cinq listes — 18 tests unitaires et 3 d'architecture étaient verts.
// `SvelteSet` crée une source PAR CLÉ : un clic n'invalide donc pas les 3 000 lignes d'une
// playlist rendue à la main, seulement les deux qui changent d'état. Tenu par
// `tests/architecture/etat-dui-reactif.test.ts`.

import { SvelteSet } from 'svelte/reactivity';

const choisies = new SvelteSet<string>();
let ancre = $state<string | null>(null);

export function selection(): ReadonlySet<string> {
  return choisies;
}

export function estSelectionnee(chemin: string): boolean {
  return choisies.has(chemin);
}

export function combienSelectionnees(): number {
  return choisies.size;
}

/**
 * Applique un clic. `liste` est l'ordre AFFICHÉ, pas celui de la bibliothèque : une plage se
 * calcule sur ce que l'utilisateur voit, sinon `Shift`+clic dans une vue triée par durée
 * sélectionne des pistes qui ne sont pas entre les deux à l'écran.
 */
export function cliquer(
  chemin: string,
  liste: readonly string[],
  modificateurs: { commande: boolean; majuscule: boolean },
): void {
  if (modificateurs.majuscule && ancre !== null) {
    const a = liste.indexOf(ancre);
    const b = liste.indexOf(chemin);
    if (a >= 0 && b >= 0) {
      choisies.clear();
      for (let i = Math.min(a, b); i <= Math.max(a, b); i += 1) {
        choisies.add(liste[i] as string);
      }
      return;
    }
  }
  if (modificateurs.commande) {
    if (choisies.has(chemin)) choisies.delete(chemin);
    else choisies.add(chemin);
    ancre = chemin;
    return;
  }
  choisies.clear();
  choisies.add(chemin);
  ancre = chemin;
}

export function toutSelectionner(liste: readonly string[]): void {
  choisies.clear();
  for (const c of liste) choisies.add(c);
  ancre = liste[0] ?? null;
}

export function viderLaSelection(): void {
  choisies.clear();
  ancre = null;
}

/** Retire une piste disparue de la sélection — après une exclusion, par exemple. */
export function oublierDeLaSelection(chemin: string): void {
  choisies.delete(chemin);
  if (ancre === chemin) ancre = null;
}
