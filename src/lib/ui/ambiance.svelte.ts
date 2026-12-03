// L'ambiance d'une pochette : la couleur extraite, et le style qui la porte.
//
// Trois surfaces la veulent — la bande d'accueil, la page album, le plein écran — et chacune
// réécrivait les mêmes quatorze lignes, **garde comprise**. La garde est la partie subtile :
// la pochette arrive par un aller-retour asynchrone, et sur un NAS il dure. Sans la double
// vérification d'identité (avant de charger l'image, puis dans `onload`), changer de morceau
// pendant le vol pose la couleur du précédent sur la page du suivant — et rien à l'écran ne
// dit que c'est la mauvaise. C'est exactement ce qu'une quatrième copie aurait fini par perdre.

import { ambianceDe, variablesDAmbiance, SANS_POCHETTE, type Ambiance } from './couleur';
import { pochetteDAlbum, pochetteDePiste } from '../library/pochettes';

/** Le style en ligne qui porte l'ambiance. Écrit une fois, lu par les trois surfaces. */
export function styleDAmbiance(a: Ambiance): string {
  return Object.entries(variablesDAmbiance(a))
    .map(([k, v]) => `${k}:${v}`)
    .join(';');
}

/**
 * Suit la pochette d'une clé et rend son ambiance.
 *
 * `quoi` est relu à chaque changement : passer une fonction et non une valeur est ce qui rend
 * l'effet réactif chez l'appelant. `chemins` ne sert qu'aux albums, dont la pochette peut
 * venir de n'importe laquelle de leurs pistes.
 */
export function suivreLAmbiance(
  quoi: () => { cle: string; genre: 'album' | 'piste'; chemins?: readonly string[] },
): () => Ambiance {
  let ambiance = $state<Ambiance>(SANS_POCHETTE);

  $effect(() => {
    const { cle, genre, chemins = [] } = quoi();
    const attendue = cle;
    // On repart du gris à chaque changement : sans ça, la page d'un disque garderait la
    // couleur du précédent le temps de l'aller-retour.
    ambiance = SANS_POCHETTE;
    const demande = genre === 'album' ? pochetteDAlbum(cle, [...chemins]) : pochetteDePiste(cle);
    void demande.then((url) => {
      if (url === null || attendue !== quoi().cle) return;
      const image = new Image();
      image.onload = () => {
        if (attendue === quoi().cle) ambiance = ambianceDe(image);
      };
      image.src = url;
    });
  });

  return () => ambiance;
}
