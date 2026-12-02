// La file d'attente : **ce qui va être joué**, et c'est le frontend qui la tient.
//
// Ce n'est pas un choix d'esthétique, c'est le partage des rôles du projet. Le backend sait
// COMMENT le son sort — décodage, fréquence, périphérique, bit-perfect. Il reçoit une liste
// de chemins et un point de départ (`play_tracks`), et il rend un index et un total
// (`playback_state`). Il ne sait pas ce qu'est un album ni une playlist, et il n'a pas à le
// savoir. Décider QUOI jouer et dans quel ordre est une question d'interface.
//
// Conséquence : la file vit ici, et l'index courant vient de là-bas. Rien n'est dupliqué —
// il n'y a pas de « position » locale à garder en phase avec le moteur (V013).
//
// ⚠️ **Ce que ça ne permet pas encore.** Retirer ou déplacer une piste de la file demande de
// renvoyer la liste entière au moteur, et `play_tracks` REPART de la piste indiquée : le
// morceau en cours redémarre. Un vrai remaniement de file à chaud demanderait une commande
// côté moteur (`playback_set_queue`), donc une modification de la zone audio — interdite
// pendant un travail d'interface. Les deux gestes sont donc branchés mais ne sont offerts
// que sur les pistes **à venir**, et la position de lecture est restaurée après coup.

import type { Track } from '../../ipc/client';

/** La file, en chemins. `$state.raw` : la liste est remplacée en bloc, jamais pistée élément
 *  par élément — dix mille pistes enveloppées dans des signaux coûteraient cher pour rien
 *  (docs/PERFORMANCE.md). */
let chemins = $state.raw<readonly string[]>([]);
/** D'où la lecture est partie. L'index courant, lui, est celui du moteur. */
let depart = $state(0);
/** De quoi la file a été remplie — « Kind of Blue », « Jazz du soir », « 306 tracks ».
 *  Affiché dans l'en-tête du panneau : une file sans provenance est une liste anonyme. */
let origine = $state('');

export function file(): readonly string[] {
  return chemins;
}

export function origineDeLaFile(): string {
  return origine;
}

export function departDeLaFile(): number {
  return depart;
}

/**
 * Remplace la file. C'est ce que fait tout lancement de lecture : un clic sur une piste
 * d'album met l'album entier dans la file et démarre à cette piste — le comportement de V1.
 */
export function remplacerLaFile(pistes: readonly Track[] | readonly string[], indexDeDepart: number, deQuoi: string): readonly string[] {
  chemins = pistes.map((p) => (typeof p === 'string' ? p : p.path));
  depart = Math.max(0, Math.min(indexDeDepart, chemins.length - 1));
  origine = deQuoi;
  return chemins;
}

/** Ajoute à la fin, sans toucher à ce qui joue. « Add to queue » du menu contextuel. */
export function ajouterALaFile(pistes: readonly Track[]): readonly string[] {
  const ajouts = pistes.map((p) => p.path);
  chemins = [...chemins, ...ajouts];
  if (origine === '') origine = 'Queue';
  return chemins;
}

/** Retire une position. Rend la nouvelle liste, à renvoyer au moteur par l'appelant. */
export function retirerDeLaFile(index: number): readonly string[] {
  chemins = chemins.filter((_, i) => i !== index);
  return chemins;
}

/** Déplace une position. Même contrat : l'appelant renvoie la liste au moteur. */
export function deplacerDansLaFile(de: number, vers: number): readonly string[] {
  if (de === vers || de < 0 || de >= chemins.length) return chemins;
  const copie = [...chemins];
  const [piste] = copie.splice(de, 1);
  if (piste !== undefined) copie.splice(Math.max(0, Math.min(vers, copie.length)), 0, piste);
  chemins = copie;
  return chemins;
}

export function viderLaFile(): void {
  chemins = [];
  depart = 0;
  origine = '';
}
