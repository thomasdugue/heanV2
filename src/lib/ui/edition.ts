// Enregistrer une édition de métadonnées : une piste, un lot, ou un lot à numéroter.
//
// Trois chemins et non un, parce que les trois n'écrivent pas la même chose :
//   - **une piste** → `write_metadata`, la commande la plus simple ;
//   - **un lot** → `bulk_edit`, qui applique la MÊME édition à N fichiers en une transaction ;
//   - **un lot à numéroter** → N éditions DIFFÉRENTES, puisque chaque piste reçoit son propre
//     numéro. `bulk_edit` ne peut pas le faire par construction, et c'est voulu : une commande
//     qui prendrait « la même chose, sauf ce champ-là » serait une commande à deux sens.
//
// Il vit hors de `App.svelte` pour la raison de taille habituelle, et hors de la modale parce
// qu'une modale ne doit pas connaître le dépôt : elle rend une intention, on en fait des
// écritures ici.

import type { Edition, Track } from '../../ipc/client';
import type { Depot } from '../library/repository';

/** Vrai si l'édition ne demande rien — le pendant TypeScript d'`Edition::est_vide`. */
export function neDemandeRien(edition: Edition): boolean {
  return Object.values(edition).every((v) => v === null || v === undefined);
}

/**
 * Écrit l'édition. `numeroter` donne 1, 2, 3… aux pistes **dans l'ordre reçu**, qui est
 * l'ordre affiché : c'est ce que « Auto-number tracks » promet à l'écran.
 *
 * Les écritures sont en SÉRIE. Chacune réécrit un fichier audio, parfois sur un partage SMB,
 * et les lancer en parallèle n'irait pas plus vite — le coût est la latence du partage, pas le
 * processeur — tout en perdant la garantie qu'un échec au milieu laisse un état lisible.
 */
export async function enregistrerLEdition(
  depot: Depot,
  pistes: readonly Track[],
  edition: Edition,
  numeroter: boolean,
): Promise<void> {
  if (numeroter) {
    for (const [i, piste] of pistes.entries()) {
      await depot.editer(piste.path, { ...edition, piste: i + 1 });
    }
    return;
  }
  if (neDemandeRien(edition)) return;
  if (pistes.length > 1) {
    await depot.editerEnLot(pistes.map((p) => p.path), edition);
    return;
  }
  const seule = pistes[0];
  if (seule) await depot.editer(seule.path, edition);
}
