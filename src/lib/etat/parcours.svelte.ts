// L'état du parcours de premier lancement, pour ses étapes 2 et 3.
//
// Pourquoi un module et non un état local à `Parcours.svelte` : l'étape 2 peut être déclenchée
// de DEUX endroits. Le dossier local est choisi dans le parcours lui-même, mais la source
// réseau est confirmée par la modale `SourceNAS`, qui vit dans la coquille (une surface en
// verre devient le bloc conteneur de ses descendants `fixed`, donc la modale s'y retrouvait
// centrée dans 360 px). Les deux chemins doivent arriver à la même étape, et un état local au
// parcours ne serait pas atteignable depuis l'autre.
//
// L'étape 1 n'est pas ici : elle est décidée par `premier-lancement.svelte.ts`, sur la
// bibliothèque vide et les sources absentes. Ce module couvre ce qui vient APRÈS un choix.

import type { RapportDeScan } from '../../ipc/client';

export interface EnCours {
  etape: 'indexation' | 'fini';
  /** Ce qui est indexé, tel qu'on peut le montrer : un chemin, ou le nom d'une source. */
  quoi: string;
  /** Vrai pour une source réseau. Le scan y dure des dizaines de minutes (ADR 0016). */
  distant: boolean;
  /** Le rapport du scan, à la fin. `null` si le scan a échoué. */
  rapport: RapportDeScan | null;
}

let courant = $state<EnCours | null>(null);
/** Vrai entre le clic sur « Network drive » et l'enregistrement de la source. */
let attendue = $state(false);

export function parcours(): EnCours | null {
  return courant;
}

/**
 * Dit qu'une source réseau est en train d'être ajoutée DANS le parcours.
 *
 * Sans ce drapeau, la coquille ne pourrait pas distinguer les deux appelants de la modale
 * `SourceNAS` : le premier lancement, et les réglages — où une source ajoutée trois semaines
 * plus tard ferait réapparaître l'écran d'indexation du premier jour.
 */
export function attendreUneSource(): void {
  attendue = true;
}

export function uneSourceEstAttendue(): boolean {
  return attendue;
}

/** Passe à l'étape 2. Appelé dès que la source est connue, AVANT que le scan commence. */
export function indexer(quoi: string, distant: boolean): void {
  attendue = false;
  courant = { etape: 'indexation', quoi, distant, rapport: null };
}

/** Passe à l'étape 3. Un scan échoué y mène aussi : l'écran dira ce qu'il sait. */
export function terminerLIndexation(rapport: RapportDeScan | null): void {
  if (courant) courant = { ...courant, etape: 'fini', rapport };
}

/** Ferme le parcours. L'application apparaît derrière. */
export function fermerLeParcours(): void {
  courant = null;
  attendue = false;
}
