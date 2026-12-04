// LE DÉMARRAGE : ce qui se passe entre la fenêtre qui s'ouvre et l'application utilisable.
//
// Il vit à part de `App.svelte` pour la raison habituelle — la coquille butait sur les
// 400 lignes que `./check` refuse — mais la frontière se défend seule : c'est un ENCHAÎNEMENT,
// huit appels dans un ordre qui compte, et cet ordre est la seule chose que ce fichier décide.
//
// **L'ordre n'est pas négociable.**
//   1. la version et les réglages de son, avant que quoi que ce soit puisse jouer ;
//   2. les SOURCES, puis la bibliothèque — `charger()` rend `estChargee()` vraie, et si les
//      sources n'étaient pas encore lues, la condition « chargée, zéro piste, zéro source »
//      devenait vraie une fraction de seconde chez quelqu'un dont le NAS est éteint : l'écran
//      de bienvenue clignotait, et un clic sur « I'll do this later » pendant ce flash
//      l'écartait pour de bon. C'est la famille de V001 ;
//   3. les collections (favoris, playlists) ;
//   4. la reprise AVANT-DERNIÈRE : elle retrouve sa piste dans la bibliothèque, qui doit donc
//      être lue ;
//   5. la vérification des mises à jour en dernier, et sans attendre sa réponse : un
//      aller-retour réseau ne doit pas retarder d'une seconde l'application utilisable.

import * as lecture from '../../etat/lecture.svelte';
import { preferences } from '../../etat/preferences.svelte';
import { chargerLesCollections } from '../../library/collections.svelte';
import { appVersion, checkForUpdate, type SourceReseau } from '../../../ipc/client';
import type { Depot } from '../../library/repository';
import { poserUnAvis } from '../avis.svelte';
import { plusRecente } from '../versions';
import { reprendre } from './reprise.svelte';

export interface Leviers {
  depot: Depot;
  onversion: (v: string) => void;
  ondossiers: (liste: readonly string[]) => void;
  onsources: (liste: readonly SourceReseau[]) => void;
  onerreur: (message: string) => void;
}

/**
 * « Auto-check » : demande à GitHub s'il existe mieux, et le dit en un avis bref.
 *
 * **Un échec est MUET.** Au lancement, « could not reach GitHub » ne répond à aucune question
 * que l'utilisateur se pose : il vient écouter de la musique, et son Mac est peut-être hors
 * ligne exprès. Le bouton « Check » des réglages, lui, dit tout — là, quelqu'un a demandé.
 */
async function annoncerUneMiseAJour(courante: string): Promise<void> {
  try {
    const p = await checkForUpdate();
    if (p === null || !plusRecente(p.version, courante)) return;
    poserUnAvis(`${p.etiquette} is available — see Settings → Updates.`);
  } catch {
    // Muet, exprès. Voir ci-dessus.
  }
}

export async function demarrer(l: Leviers): Promise<void> {
  try {
    const version = await appVersion();
    l.onversion(version);
    // Le volume de départ, appliqué avant que quoi que ce soit joue.
    void lecture.reglerLeVolume(preferences().volumeDeDepart);
    // La courbe de l'égaliseur de même, et même si le panneau n'est jamais ouvert : un réglage
    // gardé ne serait sinon gardé qu'à l'écran. Posée y compris plate.
    void lecture.reglerLEgaliseur(preferences().egaliseurActif, preferences().egaliseurGains);
    // ⚠️ Les sources AVANT la bibliothèque — voir l'en-tête, c'est la famille de V001.
    l.ondossiers(await l.depot.dossiers());
    l.onsources(await l.depot.sourcesReseau());
    await l.depot.charger();
    await chargerLesCollections();
    // La reprise après la bibliothèque : elle y retrouve sa piste, ou se tait.
    reprendre();
    // La vérification en DERNIER, et sans `await` sur le reste : un aller-retour réseau de
    // dix secondes au plus ne doit pas retarder d'une seconde l'application utilisable.
    if (preferences().verifierLesMisesAJour) void annoncerUneMiseAJour(version);
  } catch (e) {
    l.onerreur(String(e));
  }
}
