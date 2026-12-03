// Les pochettes, vues du frontend : un cache mémoire, une file d'attente bornée, et une
// seule demande par clé même si vingt cartes la réclament en même temps.
//
// **Pourquoi borner.** 91 % de la bibliothèque de Thomas est sur un NAS, et `libsmbclient`
// est un singleton de process : toutes les lectures distantes se sérialisent sur un mutex
// unique. Une grille de trois cents albums qui demanderait tout d'un coup remplirait cette
// file de trois cents attentes, et la pochette de l'album qu'on regarde arriverait en
// dernier. Quatre à la fois, dans l'ordre des demandes, et ce qui est visible est demandé en
// premier parce que c'est le composant qui déclenche — pas le code d'ici.
//
// **Pourquoi un cache mémoire alors que le backend a déjà un cache disque.** Parce qu'un
// aller-retour IPC par carte à chaque défilement coûte, et surtout parce que la réponse
// « il n'y en a pas » doit être aussi rapide que l'image : sans elle, chaque remontée dans
// la grille rouvre le même album sans pochette.

import { coverForAlbum, coverForTrack, estDistant, urlDeFichier } from '../../ipc/client';

/** Ce qu'on sait d'une clé : l'URL de son image, ou `null` pour « cherché, il n'y en a pas ». */
const connues = new Map<string, string | null>();
/** Les demandes en vol, par clé : vingt cartes du même album ne font qu'un appel. */
const enVol = new Map<string, Promise<string | null>>();

/** Une file bornée : au plus `largeur` demandes en vol, les autres attendent leur tour. */
function file(largeur: number): { jeton: () => Promise<() => void>; vider: () => void } {
  let enCours = 0;
  const attente: (() => void)[] = [];
  return {
    async jeton() {
      if (enCours >= largeur) await new Promise<void>((suite) => attente.push(suite));
      enCours += 1;
      let rendu = false;
      return () => {
        if (rendu) return;
        rendu = true;
        enCours -= 1;
        attente.shift()?.();
      };
    },
    vider() {
      enCours = 0;
      attente.length = 0;
    },
  };
}

// **DEUX files, et pas une.** Une seule file bornée à quatre fait attendre une pochette
// LOCALE derrière quatre lectures distantes — mesuré le 2026-12-03 sur la file d'alors :
// quatre demandes `smb://` qui ne répondent pas, et la cinquième, purement locale, ne part
// jamais. Sur un NAS muet la lecture d'un fichier peut prendre dix secondes (chiffre du
// commentaire de `commands::pochettes`, estimé), et 91 % de la bibliothèque de Thomas est
// distante : la file est donc distante presque tout le temps, et les albums du disque
// héritaient d'une lenteur qui n'était pas la leur.
//
// La borne de quatre protège le mutex de `libsmbclient`, qui sérialise toutes les lectures
// distantes dans le process. Une lecture locale ne le touche pas : sa file n'existe que pour
// garder l'ORDRE des demandes — ce qui est visible d'abord — et pour ne pas confier mille
// tâches bloquantes d'un coup au runtime. Huit est donc un choix, pas une mesure : assez pour
// qu'une rangée visible ne fasse jamais la queue.
const DISTANTE = file(4);
const LOCALE = file(8);

async function demander(
  cle: string,
  distante: boolean,
  appel: () => Promise<string | null>,
): Promise<string | null> {
  const deja = connues.get(cle);
  if (deja !== undefined) return deja;
  const enRoute = enVol.get(cle);
  if (enRoute) return enRoute;

  const promesse = (async () => {
    const rendre = await (distante ? DISTANTE : LOCALE).jeton();
    try {
      const chemin = await appel();
      const url = chemin === null ? null : urlDeFichier(chemin);
      connues.set(cle, url);
      return url;
    } catch {
      // Une erreur IPC n'est pas « pas de pochette » : on ne met rien en cache, pour que la
      // prochaine demande réessaie. Un NAS qui revient doit pouvoir rendre ses images.
      //
      // Ce `catch` manquait, et le commentaire ci-dessus disait pourtant déjà la règle : la
      // commande ne pouvait alors pas échouer, donc l'oubli ne coûtait rien. Depuis qu'elle
      // est `async`, elle le peut, et une promesse rejetée sans preneur remonterait jusqu'à
      // la console — pour une case d'album sans image, ce qui n'est pas un échec d'écran.
      return null;
    } finally {
      rendre();
      enVol.delete(cle);
    }
  })();
  enVol.set(cle, promesse);
  return promesse;
}

/**
 * La pochette d'un album. La clé du cache est la **clé d'album** venue du backend, jamais
 * recalculée ici (INV-01) : un album de douze pistes ne coûte donc qu'une extraction.
 */
export function pochetteDAlbum(cleAlbum: string, chemins: readonly string[]): Promise<string | null> {
  // Au plus huit candidats : si huit pistes d'un même album n'ont pas d'image intégrée, la
  // neuvième ne l'aura pas davantage, et chaque essai distant coûte un aller-retour.
  const candidats = chemins.slice(0, 8);
  return demander(`album:${cleAlbum}`, candidats.some(estDistant), () =>
    coverForAlbum(cleAlbum, [...candidats]),
  );
}

/**
 * La pochette d'une piste précise — ce que le lecteur et le plein écran affichent. Indexée
 * par chemin : deux pistes d'une compilation peuvent porter deux images différentes.
 */
export function pochetteDePiste(chemin: string): Promise<string | null> {
  return demander(`piste:${chemin}`, estDistant(chemin), () => coverForTrack(chemin));
}

/** Ce qu'on sait déjà, sans rien demander. Sert au premier rendu : une carte dont la
 *  pochette est connue ne doit pas clignoter en attendant une promesse déjà résolue. */
export function pochetteConnue(cleOuChemin: string, genre: 'album' | 'piste'): string | null | undefined {
  return connues.get(`${genre}:${cleOuChemin}`);
}

/** Oublie tout. Réservé aux tests. */
export function reinitialiserPourTest(): void {
  connues.clear();
  enVol.clear();
  DISTANTE.vider();
  LOCALE.vider();
}
