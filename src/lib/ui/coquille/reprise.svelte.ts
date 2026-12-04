// « Auto-resume » : retrouver au lancement la piste sur laquelle on s'est arrêté.
//
// **Ce que V1 faisait exactement.** `handleAutoResume` (renderer.js) lisait la dernière piste
// jouée, posait son index, écrivait son titre et son artiste dans la barre, et montrait le
// lecteur. Elle ne jouait RIEN et ne restaurait AUCUNE position : appuyer sur Lecture
// repartait du début du morceau. C'est ce comportement-là qui est porté ici, et le mot
// « resume » de la planche est donc un peu plus grand que la chose — on le dit à l'écran
// plutôt que de laisser l'interrupteur le promettre.
//
// **Pourquoi la file et pas le moteur.** En V2 la barre lit ce que le moteur rend ; la mémoire
// est donc remise dans la FILE, pas envoyée au moteur. Rien ne sort des enceintes au
// lancement — une application qui se met à jouer toute seule au démarrage surprend, et V1
// avait raison de ne pas le faire — mais la barre montre la piste, et ⎵ la lance.
//
// **Pourquoi aucune position n'est gardée.** La seule façon de reprendre à 12:34 serait de
// lancer la lecture puis de se déplacer, c'est-à-dire de laisser passer une fraction de
// seconde de son au lancement. Une demi-seconde de musique inattendue dans un casque à 2 h du
// matin coûte plus que ne vaut la reprise à la seconde près.

import { remplacerLaFile } from '../../etat/file.svelte';
import { changerUnePreference, preferences } from '../../etat/preferences.svelte';
import { indexParChemin } from '../../library/repository';
import type { Track } from '../../../ipc/client';

/** La piste rendue à la barre tant que rien ne joue. `null` dès que le moteur prend le relais. */
let retenue = $state<Track | null>(null);

export function pisteReprise(): Track | null {
  return retenue;
}

/**
 * Retient le chemin de ce qui joue. Appelée à chaque tour du sondage (dix fois par seconde),
 * donc elle commence par ne rien faire : `localStorage` n'est écrit que sur un CHANGEMENT.
 *
 * Un arrêt (`piste` vide) n'effface pas la mémoire : c'est précisément ce qu'on veut retrouver
 * au prochain lancement.
 */
export function noterLEcoute(chemin: string): void {
  if (chemin === '') return;
  // Le moteur joue : la barre lit l'état réel, la piste retenue n'a plus à la suppléer.
  retenue = null;
  if (preferences().derniereEcoute === chemin) return;
  changerUnePreference('derniereEcoute', chemin);
}

/**
 * Au lancement : remet la dernière piste en file, sans la jouer.
 *
 * À appeler APRÈS `depot.charger()` : la piste est retrouvée dans la bibliothèque, et une
 * bibliothèque pas encore lue ne contient rien. Une piste disparue depuis (disque débranché,
 * fichier déplacé) ne donne aucun message : on ne reproche pas au lancement ce qui ne regarde
 * pas l'utilisateur à cet instant.
 */
export function reprendre(): void {
  if (!preferences().repriseAuto) return;
  const chemin = preferences().derniereEcoute;
  if (chemin === null) return;
  const piste = indexParChemin().get(chemin);
  if (!piste) return;
  retenue = piste;
  remplacerLaFile([chemin], 0, 'Resumed');
}

/** Pour les tests : remet le module à neuf. */
export function reinitialiserPourTest(): void {
  retenue = null;
}
