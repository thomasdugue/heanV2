// LES RACCOURCIS CLAVIER : la table, ce qu'ils font, et comment on les réassigne.
//
// Les treize actions de V1 (`shortcuts.js`, `DEFAULT_SHORTCUTS`), à la touche près. Il en
// manque une, `close_panel` (Échap), et volontairement : en V2 chaque surface qui peut être
// fermée écoute Échap elle-même — la modale, le panneau, le menu, le plein écran. Un
// quatorzième écouteur global fermerait le panneau EN DESSOUS d'une modale ouverte, ce qui
// est précisément le défaut qu'on évite en laissant chacun répondre pour lui.
//
// **Ce sont des raccourcis D'APPLICATION, pas des raccourcis système.** Les touches média du
// clavier (⏯ ⏭ ⏮) demandent `tauri-plugin-global-shortcut` et un dialogue avec le centre de
// commandes de macOS : c'est le comportement V007 du contrat, qui reste à porter et qui touche
// le moteur audio — une autre zone, un autre travail (règle de zone de CLAUDE.md).
//
// **La touche est un `code`, pas un caractère.** `KeyS` et non `'s'` : sur un clavier AZERTY,
// `e.key` d'une même touche physique change avec la disposition, et un raccourci noté « S »
// finirait sur une autre touche. Les modificateurs sont écrits dans un ordre FIXE
// (`Meta+Ctrl+Alt+Shift+Code`), sans quoi deux écritures de la même combinaison ne se
// reconnaîtraient pas.

import { changerUnePreference, preferences } from '../etat/preferences.svelte';
import { basculerLePanneau } from '../etat/panneau.svelte';
import { basculerLeFavori } from '../library/collections.svelte';
import * as lecture from '../etat/lecture.svelte';

export interface Action {
  id: string;
  libelle: string;
  /** La combinaison par défaut, écrite dans la forme canonique. */
  defaut: string;
  faire: () => void;
}

/** Le pas des deux actions de volume, et celui du déplacement. Les valeurs de V1. */
const PAS_VOLUME = 0.05;
const PAS_MS = 10_000;

/** Le volume d'avant la coupure, pour que « Mute » puisse être annulé. */
let avantLaCoupure: number | null = null;

function volume(pas: number): void {
  // `?? 1` : le moteur rend `null` tant qu'il n'a rien joué — « inconnu », pas « zéro ». Un
  // zéro ferait partir le premier ⇧↑ de 0,05 au lieu de 1.
  const v = Math.min(1, Math.max(0, (lecture.etat().volume ?? 1) + pas));
  avantLaCoupure = null;
  void lecture.reglerLeVolume(v);
}

function couper(): void {
  const courant = lecture.etat().volume ?? 1;
  if (courant > 0) {
    avantLaCoupure = courant;
    void lecture.reglerLeVolume(0);
    return;
  }
  // Remonter à ce qu'on avait, ou à la moitié : remonter à zéro ne serait pas un basculement.
  void lecture.reglerLeVolume(avantLaCoupure ?? 0.5);
  avantLaCoupure = null;
}

function deplacer(pas: number): void {
  const e = lecture.etat();
  void lecture.viser(Math.min(e.duree_ms, Math.max(0, e.position_ms + pas)));
}

/** Le champ de recherche de la vue à l'écran. Il n'y en a qu'un visible à la fois. */
function chercher(): void {
  const champ = document.querySelector<HTMLInputElement>('input[type="search"]');
  champ?.focus();
  champ?.select();
}

function favori(): void {
  const piste = lecture.pisteCourante();
  if (piste) void basculerLeFavori(piste.path);
}

export const ACTIONS: readonly Action[] = [
  { id: 'jouerPause', libelle: 'Play / Pause', defaut: 'Space', faire: () => void lecture.jouerOuPause() },
  { id: 'suivante', libelle: 'Next track', defaut: 'Meta+ArrowRight', faire: () => void lecture.suivant() },
  { id: 'precedente', libelle: 'Previous track', defaut: 'Meta+ArrowLeft', faire: () => void lecture.precedent() },
  { id: 'avancer', libelle: 'Seek forward 10s', defaut: 'Shift+ArrowRight', faire: () => deplacer(PAS_MS) },
  { id: 'reculer', libelle: 'Seek backward 10s', defaut: 'Shift+ArrowLeft', faire: () => deplacer(-PAS_MS) },
  { id: 'volumePlus', libelle: 'Volume up', defaut: 'Shift+ArrowUp', faire: () => volume(PAS_VOLUME) },
  { id: 'volumeMoins', libelle: 'Volume down', defaut: 'Shift+ArrowDown', faire: () => volume(-PAS_VOLUME) },
  { id: 'muet', libelle: 'Mute', defaut: 'KeyM', faire: couper },
  { id: 'repetition', libelle: 'Repeat mode', defaut: 'KeyR', faire: () => lecture.cyclerRepetition() },
  { id: 'aleatoire', libelle: 'Shuffle', defaut: 'KeyS', faire: () => lecture.basculerAleatoire() },
  { id: 'favori', libelle: 'Add to favorites', defaut: 'KeyL', faire: favori },
  { id: 'reglages', libelle: 'Settings', defaut: 'Meta+Comma', faire: () => basculerLePanneau('reglages') },
  { id: 'chercher', libelle: 'Search', defaut: 'Meta+KeyF', faire: chercher },
];

/** La combinaison d'un événement, dans la forme canonique. */
export function combinaison(e: KeyboardEvent): string {
  const bouts: string[] = [];
  if (e.metaKey) bouts.push('Meta');
  if (e.ctrlKey) bouts.push('Ctrl');
  if (e.altKey) bouts.push('Alt');
  if (e.shiftKey) bouts.push('Shift');
  bouts.push(e.code);
  return bouts.join('+');
}

/** La combinaison en vigueur pour une action : la réassignation, ou le défaut. */
export function raccourciDe(action: Action): string {
  return preferences().raccourcis[action.id] ?? action.defaut;
}

/** La table en vigueur, action → combinaison. */
export function raccourcis(): { action: Action; touche: string; change: boolean }[] {
  return ACTIONS.map((action) => {
    const touche = raccourciDe(action);
    return { action, touche, change: touche !== action.defaut };
  });
}

/** L'action que cette combinaison a déjà, s'il y en a une. */
export function dejaPrise(touche: string, sauf: string): Action | undefined {
  return ACTIONS.find((a) => a.id !== sauf && raccourciDe(a) === touche);
}

/**
 * Réassigne. La combinaison est RETIRÉE à qui la tenait : deux actions sur une même touche
 * donneraient une touche qui en déclenche deux, ou une seule au hasard de l'ordre de la table.
 */
export function changerLeRaccourci(id: string, touche: string): void {
  const table = { ...preferences().raccourcis };
  for (const autre of ACTIONS) {
    if (autre.id !== id && (table[autre.id] ?? autre.defaut) === touche) {
      // Rendu libre, pas remis à son défaut : son défaut est peut-être la touche en question.
      table[autre.id] = '';
    }
  }
  const action = ACTIONS.find((a) => a.id === id);
  if (action && action.defaut === touche) delete table[id];
  else table[id] = touche;
  changerUnePreference('raccourcis', table);
}

/** Remet les treize défauts. C'est « Reset shortcuts » de V1. */
export function reinitialiserLesRaccourcis(): void {
  changerUnePreference('raccourcis', {});
}

/** Vrai si la frappe arrive dans un champ : on n'y vole pas les touches. */
function dansUnChamp(cible: EventTarget | null): boolean {
  const el = cible as HTMLElement | null;
  if (!el) return false;
  if (el.isContentEditable) return true;
  const nom = el.tagName;
  return nom === 'INPUT' || nom === 'TEXTAREA' || nom === 'SELECT';
}

/**
 * Branche l'écouteur unique, et rend de quoi le débrancher.
 *
 * Un seul écouteur sur la fenêtre pour treize actions : c'est la règle de délégation qui vaut
 * partout ici. Et `⌘F` ou `⌘,` passent MÊME dans un champ — ce sont des raccourcis
 * d'application, pas des frappes de texte ; les autres, non.
 */
export function brancherLesRaccourcis(): () => void {
  const auClavier = (e: KeyboardEvent): void => {
    const touche = combinaison(e);
    const action = ACTIONS.find((a) => raccourciDe(a) === touche);
    if (!action) return;
    const avecModificateur = e.metaKey || e.ctrlKey || e.altKey;
    if (dansUnChamp(e.target) && !avecModificateur) return;
    // `preventDefault` : la barre d'espace défile la page, et `⌘F` ouvre la recherche de la
    // WebView. Les deux arriveraient EN PLUS de l'action.
    e.preventDefault();
    action.faire();
  };

  window.addEventListener('keydown', auClavier);
  return () => window.removeEventListener('keydown', auClavier);
}

/** La combinaison telle qu'on l'écrit à l'écran : les glyphes de macOS. */
export function ecrireLaTouche(touche: string): string {
  if (touche === '') return '—';
  const bouts = touche.split('+');
  const code = bouts.pop() ?? '';
  const glyphes = bouts
    .map((m) => (m === 'Meta' ? '⌘' : m === 'Ctrl' ? '⌃' : m === 'Alt' ? '⌥' : '⇧'))
    .join('');
  return glyphes + nomDeTouche(code);
}

/** Le nom lisible d'un `code` clavier. Les touches de V1, plus ce qu'on peut réassigner. */
function nomDeTouche(code: string): string {
  const CONNUES: Record<string, string> = {
    ArrowLeft: '←',
    ArrowRight: '→',
    ArrowUp: '↑',
    ArrowDown: '↓',
    Space: 'Space',
    Comma: ',',
    Period: '.',
    Slash: '/',
    Semicolon: ';',
    Quote: "'",
    BracketLeft: '[',
    BracketRight: ']',
    Backslash: '\\',
    Minus: '-',
    Equal: '=',
    Enter: '↵',
    Escape: 'Esc',
    Tab: '⇥',
    Backspace: '⌫',
  };
  const connue = CONNUES[code];
  if (connue !== undefined) return connue;
  // `KeyS` → `S`, `Digit4` → `4`, `F7` → `F7`, et tout le reste tel quel.
  return code.replace(/^Key/, '').replace(/^Digit/, '');
}
