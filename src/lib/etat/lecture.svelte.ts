// L'état de la lecture, et les ordres qu'on donne au moteur.
//
// **L'état est SONDÉ, pas poussé.** Toutes les 100 ms, `playback_state` rend tout d'un coup —
// position, durée, index, specs, périphériques. Il n'y a donc aucun état de lecture local à
// garder en phase avec le backend, donc rien à désynchroniser (V013). C'est la décision du
// backend, et ce module ne fait que la respecter.
//
// Ce qui vit ici et nulle part ailleurs : **l'aléatoire et la répétition**. Le moteur ne les
// connaît pas — il reçoit une liste et la joue dans l'ordre. L'aléatoire est donc une liste
// mélangée à l'envoi, et la répétition un renvoi quand la lecture se termine. Les mettre dans
// le moteur demanderait de toucher la zone audio ; les mettre ici demande seulement de savoir
// ce qu'on lui a envoyé, ce que la file sait déjà.

import {
  playbackSeek,
  playbackSetPaused,
  playbackSkip,
  playbackState,
  playbackStop,
  playTracks,
  refreshAudioDevices,
  setAudioDevice,
  setEq,
  setExclusiveMode,
  setVolume,
  type EtatLecture,
} from '../../ipc/client';
import { indexParChemin } from '../library/etat.svelte';
import { noterUneEcoute } from '../ui/ecoutes.svelte';
import { file, remplacerLaFile } from './file.svelte';

export type Repetition = 'aucune' | 'liste' | 'piste';

/** L'état par défaut : rien ne joue, et aucune sortie n'est connue. Il évite à chaque écran
 *  d'avoir à gérer un `null` avant la première réponse du moteur. */
const RIEN: EtatLecture = {
  en_lecture: false,
  en_pause: false,
  position_ms: 0,
  duree_ms: 0,
  index: 0,
  total: 0,
  volume: 1,
  famines: 0,
  bit_perfect: false,
  sans_reechantillonnage: false,
  mode_exclusif: false,
  traitement: false,
  niveau: 0,
  source_hz: 0,
  source_bits: 0,
  sortie_hz: 0,
  airplay: false,
  piste: '',
  peripherique: '',
  peripherique_id: 0,
  message: '',
  peripheriques: [],
};

let etatCourant = $state<EtatLecture>(RIEN);
let aleatoireActif = $state(false);
let repetitionActive = $state<Repetition>('aucune');

export function etat(): EtatLecture {
  return etatCourant;
}

/** La piste en cours, résolue dans la bibliothèque. `null` quand rien ne joue. */
export function pisteCourante() {
  if (etatCourant.piste === '') return null;
  return indexParChemin().get(etatCourant.piste) ?? null;
}

export function aleatoire(): boolean {
  return aleatoireActif;
}

export function repetition(): Repetition {
  return repetitionActive;
}

export function basculerAleatoire(): void {
  aleatoireActif = !aleatoireActif;
}

/** Aucune → liste → piste → aucune. Trois états sur un bouton, comme V1. */
export function cyclerRepetition(): void {
  repetitionActive =
    repetitionActive === 'aucune' ? 'liste' : repetitionActive === 'liste' ? 'piste' : 'aucune';
}

/**
 * Lance une liste de chemins à partir d'une position.
 *
 * L'aléatoire est appliqué ICI, au moment de l'envoi : la piste choisie reste la première, le
 * reste est mélangé. Mélanger à la lecture ferait sauter le morceau sur lequel on a cliqué,
 * ce qui est le contraire de ce qu'on demande en cliquant dessus.
 */
export async function lancer(chemins: readonly string[], depart: number, origine: string): Promise<void> {
  if (chemins.length === 0) return;
  const choisie = chemins[Math.max(0, Math.min(depart, chemins.length - 1))];
  const liste = aleatoireActif && choisie !== undefined ? melanger(chemins, choisie) : [...chemins];
  const index = choisie === undefined ? 0 : liste.indexOf(choisie);
  remplacerLaFile(liste, index, origine);
  await playTracks(liste, index);
  const piste = choisie === undefined ? undefined : indexParChemin().get(choisie);
  if (piste) noterUneEcoute(piste.cle_album, piste.path);
}

/** Fisher-Yates sur tout sauf la piste choisie, qui passe en tête. */
function melanger(chemins: readonly string[], dAbord: string): string[] {
  const reste = chemins.filter((c) => c !== dAbord);
  for (let i = reste.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [reste[i], reste[j]] = [reste[j] as string, reste[i] as string];
  }
  return [dAbord, ...reste];
}

export async function jouerOuPause(): Promise<void> {
  if (!etatCourant.en_lecture) {
    // Rien ne joue : on reprend la file si elle existe, et on ne fait rien si elle est vide.
    const laFile = file();
    if (laFile.length === 0) return;
    await lancer(laFile, 0, 'Queue');
    return;
  }
  await playbackSetPaused(!etatCourant.en_pause);
}

export async function suivant(): Promise<void> {
  await playbackSkip(1);
}

export async function precedent(): Promise<void> {
  // Comme V1 : au-delà de trois secondes, « précédent » revient au début du morceau avant de
  // changer de piste. C'est le comportement qu'on attend d'une platine.
  if (etatCourant.position_ms > 3000) {
    await playbackSeek(0);
    return;
  }
  await playbackSkip(-1);
}

export async function viser(ms: number): Promise<void> {
  await playbackSeek(Math.max(0, Math.round(ms)));
}

export async function reglerLeVolume(v: number): Promise<void> {
  await setVolume(Math.max(0, Math.min(1, v)));
}

export async function choisirLaSortie(id: number): Promise<void> {
  await setAudioDevice(id);
}

export async function reglerLExclusif(actif: boolean): Promise<void> {
  await setExclusiveMode(actif);
}

/** La courbe de l'égaliseur : huit gains en dB. Le moteur les borne à ±12 dB, et une courbe
 *  qui n'est pas plate retire le bit-perfect — `etat().traitement` le dit en retour. */
export async function reglerLEgaliseur(actif: boolean, gains: readonly number[]): Promise<void> {
  await setEq(actif, [...gains]);
}

export async function arreter(): Promise<void> {
  await playbackStop();
}

export async function rafraichirLesSorties(): Promise<void> {
  await refreshAudioDevices();
}

/**
 * Démarre le sondage. Rend la fonction d'arrêt.
 *
 * La répétition vit ici : on compare l'état d'avant et celui d'après pour repérer la fin d'une
 * lecture — le moteur passe `en_lecture` à faux quand il a tout joué. C'est la seule façon de
 * l'apprendre sans événement, et c'est aussi pourquoi `repetition` n'a pas sa place dans le
 * moteur tant que l'interface sait déjà ce qu'elle lui a envoyé.
 */
export function sonder(periodeMs = 100): () => void {
  let arrete = false;
  let derniere = '';

  const tour = async (): Promise<void> => {
    try {
      const lu = await playbackState();
      if (arrete) return;
      const avant = etatCourant;
      etatCourant = lu;

      if (lu.piste !== '' && lu.piste !== derniere) {
        derniere = lu.piste;
        const piste = indexParChemin().get(lu.piste);
        if (piste) noterUneEcoute(piste.cle_album, piste.path);
      }

      // La fin d'une lecture : on jouait, on ne joue plus, et aucune pause n'a été demandée.
      if (avant.en_lecture && !lu.en_lecture && !lu.en_pause) {
        const laFile = file();
        if (repetitionActive === 'piste' && avant.piste !== '') {
          void playTracks([avant.piste], 0);
        } else if (repetitionActive === 'liste' && laFile.length > 0) {
          void playTracks([...laFile], 0);
        }
      }
    } catch {
      // Un sondage qui échoue ne doit pas arrêter le sondage : le moteur peut être occupé à
      // ouvrir un fichier distant. L'état précédent reste affiché, ce qui est exact — il
      // n'est pas périmé, il est juste le dernier connu.
    }
  };

  void tour();
  const minuteur = window.setInterval(() => void tour(), periodeMs);
  return () => {
    arrete = true;
    window.clearInterval(minuteur);
  };
}
