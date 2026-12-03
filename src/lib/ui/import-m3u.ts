// L'import d'un M3U, de bout en bout : lire le fichier, créer la playlist, y aller, le dire.
//
// Il est ici et non dans `library/m3u.ts` à cause du sens des dépendances : ce module-ci
// connaît les playlists, la navigation et les avis — c'est-à-dire l'interface — tandis que
// `library/m3u.ts` ne sait que rapprocher du texte de chemins et reste testable sans rien.
//
// Il est hors de `App.svelte` pour la raison de taille habituelle : la coquille franchissait
// les 400 lignes que `./check` refuse.

import { ajouterAUnePlaylist, creerUnePlaylist } from '../library/collections.svelte';
import { toutesLesPistes } from '../library/etat.svelte';
import { nomDepuisLeFichier, rapprocher } from '../library/m3u';
import { aller } from '../etat/vue.svelte';
import { poserUnAvis } from './avis.svelte';

/**
 * Lit un fichier M3U choisi dans le sélecteur système, crée la playlist et y va.
 *
 * **Ce qui reste dehors est dit.** « 12 of 40 entries matched » est la seule phrase honnête
 * quand 28 titres n'ont pas été retrouvés : la correspondance par nom de fichier est faillible
 * par construction, et une playlist tronquée en silence est un échec déguisé en succès.
 */
export async function importerUnM3U(fichier: File): Promise<void> {
  try {
    const texte = await fichier.text();
    const rapport = rapprocher(texte, toutesLesPistes().map((p) => p.path));
    if (rapport.entrees === 0) {
      poserUnAvis(`${fichier.name} holds no playlist entries.`, 'erreur');
      return;
    }
    if (rapport.trouvees.length === 0) {
      const n = rapport.entrees;
      poserUnAvis(`None of the ${n} entries in ${fichier.name} match a track in your library.`, 'erreur');
      return;
    }
    const nom = nomDepuisLeFichier(fichier.name);
    const creee = await creerUnePlaylist(nom);
    await ajouterAUnePlaylist(creee.id, rapport.trouvees);
    aller({ nom: 'playlist', id: creee.id });
    const combien = rapport.trouvees.length;
    poserUnAvis(
      combien === rapport.entrees
        ? `${nom} — ${combien} tracks imported.`
        : `${nom} — ${combien} of ${rapport.entrees} entries matched a track in your library.`,
    );
  } catch (e) {
    poserUnAvis(String(e instanceof Error ? e.message : e), 'erreur');
  }
}
