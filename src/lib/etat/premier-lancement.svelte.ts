// Faut-il montrer l'écran de bienvenue ?
//
// **Trois conditions, et les trois comptent.** La bibliothèque doit être CHARGÉE (sinon
// l'écran apparaît une demi-seconde au démarrage de chaque session, avant que les pistes
// arrivent — le clignotement que V001 existe pour empêcher), elle doit être vide, et aucune
// source ne doit être déclarée. La troisième n'est pas redondante : un NAS éteint donne une
// bibliothèque vide avec une source déclarée, et « Where is your music? » serait alors une
// question sotte posée à quelqu'un qui y a déjà répondu.
//
// **Et il ne revient pas.** « I'll do this later » le referme pour de bon sur cette machine :
// un écran de bienvenue qui réapparaît à chaque lancement cesse d'être une bienvenue.

const CLE = 'hean.bienvenue.vue';

let ecarte = $state(lire());

function lire(): boolean {
  try {
    return localStorage.getItem(CLE) === '1';
  } catch {
    // Stockage bloqué : on le montre. Une bienvenue de trop vaut mieux qu'une application
    // vide sans explication.
    return false;
  }
}

/** Vrai si l'écran doit s'afficher. */
export function bienvenueAMontrer(chargee: boolean, pistes: number, sources: number): boolean {
  return !ecarte && chargee && pistes === 0 && sources === 0;
}

export function nePlusMontrerLaBienvenue(): void {
  ecarte = true;
  try {
    localStorage.setItem(CLE, '1');
  } catch {
    // On perd seulement le fait de l'avoir écarté : il reviendra au prochain lancement.
  }
}

/** Remet à zéro. Réservé aux tests. */
export function reinitialiserPourTest(): void {
  ecarte = false;
}
