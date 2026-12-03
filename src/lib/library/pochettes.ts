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

import { coverForAlbum, coverForTrack, urlDeFichier } from '../../ipc/client';

/** Ce qu'on sait d'une clé : l'URL de son image, ou `null` pour « cherché, il n'y en a pas ». */
const connues = new Map<string, string | null>();
/** Les demandes en vol, par clé : vingt cartes du même album ne font qu'un appel. */
const enVol = new Map<string, Promise<string | null>>();

const PARALLELE = 4;
let enCours = 0;
const attente: (() => void)[] = [];

/** Prend un jeton de la file. Rend la fonction à appeler pour le rendre. */
async function jeton(): Promise<() => void> {
  if (enCours >= PARALLELE) {
    await new Promise<void>((suite) => attente.push(suite));
  }
  enCours += 1;
  let rendu = false;
  return () => {
    if (rendu) return;
    rendu = true;
    enCours -= 1;
    attente.shift()?.();
  };
}

async function demander(cle: string, appel: () => Promise<string | null>): Promise<string | null> {
  const deja = connues.get(cle);
  if (deja !== undefined) return deja;
  const enRoute = enVol.get(cle);
  if (enRoute) return enRoute;

  const promesse = (async () => {
    const rendre = await jeton();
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
  return demander(`album:${cleAlbum}`, () => coverForAlbum(cleAlbum, [...candidats]));
}

/**
 * La pochette d'une piste précise — ce que le lecteur et le plein écran affichent. Indexée
 * par chemin : deux pistes d'une compilation peuvent porter deux images différentes.
 */
export function pochetteDePiste(chemin: string): Promise<string | null> {
  return demander(`piste:${chemin}`, () => coverForTrack(chemin));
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
  attente.length = 0;
  enCours = 0;
}
