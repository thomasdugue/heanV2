// Les paroles de la piste regardée : lues quand le panneau s'ouvre, et pas avant.
//
// **Pourquoi « pas avant ».** C'est un aller-retour IPC par piste, et sur une piste distante
// il traverse le réseau : 91 % de la bibliothèque de Thomas est sur un NAS, et `libsmbclient`
// sérialise tout derrière un seul mutex (PLAT-2). Lire les paroles de chaque piste au survol,
// ou au changement de morceau, mettrait la file d'attente de la lecture derrière des lectures
// de fichiers texte dont personne n'a demandé le contenu.
//
// Le module est hors de `App.svelte` pour la raison de taille habituelle, et la frontière est
// nette : la coquille dit QUAND le panneau est ouvert, ce module-ci sait qu'une piste peut
// changer pendant le vol de la réponse.
//
// Trois valeurs, trois sens, et c'est pour ça que le type n'est pas `string | null` :
//   `undefined` — on ne sait pas encore (rien demandé, ou la réponse n'est pas arrivée)
//   `null`      — demandé, et il n'y en a pas
//   une chaîne  — les paroles

import { lyricsForTrack } from '../../ipc/client';

let courantes = $state<string | null | undefined>(undefined);
/** Le chemin pour lequel la demande est partie. Garde contre les réponses en retard. */
let attendu: string | null = null;

export function parolesCourantes(): string | null | undefined {
  return courantes;
}

/**
 * Demande les paroles d'un chemin, ou les oublie si le chemin est `null`.
 *
 * Une réponse qui arrive après un changement de piste est JETÉE : sans cette garde, ouvrir le
 * panneau sur une piste distante puis passer à la suivante afficherait les paroles de la
 * précédente — et rien, à l'écran, ne dirait qu'elles sont les mauvaises.
 */
export function demanderLesParoles(chemin: string | null): void {
  attendu = chemin;
  courantes = undefined;
  if (chemin === null) return;
  void lyricsForTrack(chemin)
    .then((lues) => {
      if (attendu === chemin) courantes = lues;
    })
    .catch(() => {
      // Un fichier de paroles illisible n'est pas un échec d'écran : le panneau dit « aucune
      // parole », ce qui est la vérité vue d'ici. Le détail part dans le journal côté Rust.
      if (attendu === chemin) courantes = null;
    });
}
