// LE GLISSEMENT, à la souris et à la main.
//
// ⚠️ **Le drag & drop HTML5 ne fonctionne pas dans la WebView** (PLAT-4) : `dragstart` part,
// `drop` n'arrive jamais. Ce n'est pas un détail d'implémentation à cacher, c'est la raison
// pour laquelle ce module existe — `mousedown`, `mousemove` sur la FENÊTRE, `mouseup`. Le
// suivi est sur la fenêtre et non sur l'élément saisi, pour la même raison que la poignée de
// la barre latérale : une souris qui sort de l'élément pendant le geste ne doit pas
// l'interrompre.
//
// **Un seuil de 4 px sépare le clic du glissement.** Sans lui, le `mousedown` d'un clic
// ordinaire armerait un glissement, et la ligne cliquée se retrouverait déposée quelque part :
// on ne peut pas savoir au `mousedown` ce que l'utilisateur est en train de faire. Tant que le
// seuil n'est pas franchi, rien n'est actif et le clic suit son cours normal.
//
// **La cible dit elle-même ce qu'elle fait du dépôt.** Ce module ne connaît ni les playlists
// ni le réordonnancement : une ligne de la barre latérale sait ajouter, une ligne de la page
// d'une playlist sait insérer, et elles se déclarent au survol. C'est la même frontière que
// `gestes.ts` — ici on tient le GESTE, pas ses conséquences.

import type { Track } from '../../ipc/client';

/** Ce qu'il faut bouger pour que ce soit un glissement et non un clic. En pixels. */
const SEUIL = 4;

interface EnCours {
  pistes: readonly Track[];
  x: number;
  y: number;
  /** Faux tant que le seuil n'est pas franchi : le clic est encore possible. */
  actif: boolean;
}

interface Cible {
  cle: string;
  deposer: (pistes: readonly Track[]) => void;
}

let encours = $state<EnCours | null>(null);
let cible = $state<Cible | null>(null);

/** Le glissement **actif**, ou `null`. Un geste sous le seuil ne se voit pas. */
export function glissement(): { pistes: readonly Track[]; x: number; y: number } | null {
  if (!encours?.actif) return null;
  return { pistes: encours.pistes, x: encours.x, y: encours.y };
}

/** La clé de la cible survolée : ce qu'une cible lit pour se mettre en valeur. */
export function cibleVisee(): string | null {
  return encours?.actif ? (cible?.cle ?? null) : null;
}

/**
 * Arme un glissement sur un `mousedown`. Rien ne se passe avant que la souris ait bougé de
 * `SEUIL` pixels, et le clic reste possible jusque-là.
 */
export function saisir(pistes: readonly Track[], e: MouseEvent): void {
  if (e.button !== 0 || pistes.length === 0) return;
  // Les contrôles de la ligne gardent leur geste natif : un `preventDefault()` sur eux leur
  // retirerait le focus clavier, et presser « Add to queue » n'est pas amorcer un glissement.
  if (
    (e.target as HTMLElement | null)?.closest('button, input, textarea, a, [contenteditable="true"]')
  ) {
    return;
  }
  // WKWebView commence sa sélection de texte dès le `mousedown`, AVANT que le seuil soit
  // franchi : `body.en-glissement`, posée seulement une fois le geste actif, arrive trop tard
  // et la sélection native mange le glissement. C'est ici, et nulle part ailleurs, que ça se
  // coupe. Voir aussi `-webkit-user-drag` dans `styles/base.css` : WebKit traîne une image
  // par un chemin séparé, que `user-select` ne touche pas.
  e.preventDefault();
  const depart = { x: e.clientX, y: e.clientY };
  encours = { pistes, x: depart.x, y: depart.y, actif: false };

  const bouge = (m: MouseEvent): void => {
    if (!encours) return;
    if (!encours.actif) {
      if (Math.abs(m.clientX - depart.x) + Math.abs(m.clientY - depart.y) <= SEUIL) return;
      encours.actif = true;
      // La classe porte deux choses qu'aucune feuille locale ne peut porter : plus de
      // sélection de texte sous le curseur, et le curseur « on tient quelque chose » partout.
      document.body.classList.add('en-glissement');
    }
    encours.x = m.clientX;
    encours.y = m.clientY;
  };

  const lache = (): void => {
    window.removeEventListener('mousemove', bouge);
    window.removeEventListener('mouseup', lache);
    document.body.classList.remove('en-glissement');
    const fini = encours;
    const ou = cible;
    encours = null;
    cible = null;
    // Le dépôt a lieu APRÈS la remise à zéro : la cible peut ouvrir une modale ou naviguer,
    // et elle le ferait alors avec un glissement encore marqué comme en cours.
    if (fini?.actif && ou) ou.deposer(fini.pistes);
  };

  window.addEventListener('mousemove', bouge);
  window.addEventListener('mouseup', lache);
}

/** Une cible se déclare au survol, avec ce qu'elle fera du dépôt. */
export function viser(cle: string, deposer: (pistes: readonly Track[]) => void): void {
  if (!encours) return;
  cible = { cle, deposer };
}

/** Une cible se retire. Elle ne retire que la sienne : les survols se croisent. */
export function neViserPlus(cle: string): void {
  if (cible?.cle === cle) cible = null;
}

/** Remet tout à zéro. Réservé aux tests. */
export function reinitialiserPourTest(): void {
  encours = null;
  cible = null;
}
