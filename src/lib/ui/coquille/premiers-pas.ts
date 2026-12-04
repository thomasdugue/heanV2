// Les deux chemins du premier lancement, de bout en bout.
//
// « Local folder » : ouvrir le sélecteur du système, déclarer le dossier, le scanner, dire ce
// qu'on a trouvé. « Network drive » : la modale `SourceNAS` fait son aller-retour SMB, et
// c'est ICI que la suite se passe — scanner la source qu'elle vient d'enregistrer.
//
// Les deux sont des fonctions et non des méthodes de composant pour une raison simple : ce
// sont des ENCHAÎNEMENTS, pas de l'affichage. Quatre appels dans un ordre qui compte, deux
// changements d'étape, un rapport à faire remonter — relu dans un fichier, ça se vérifie ;
// réparti dans deux composants et une coquille, ça se devine.

import { choisirUnDossier, type RapportDeScan, type SourceReseau } from '../../../ipc/client';
import { indexer, terminerLIndexation, uneSourceEstAttendue } from '../../etat/parcours.svelte';
import type { Depot } from '../../library/repository';

/** L'enveloppe « occupé / erreur affichée » de la coquille. */
type Enveloppe = <T>(action: () => Promise<T>) => Promise<T | null>;

/**
 * « Local folder » : le sélecteur natif, puis le scan.
 *
 * Une annulation ne fait RIEN — elle ne doit pas faire avancer le parcours. C'est pourquoi
 * l'étape 2 n'est posée qu'après avoir un chemin : poser l'étape avant, puis revenir en
 * arrière, ferait clignoter un écran d'indexation pour un geste que l'utilisateur a annulé.
 */
export async function parDossierLocal(
  depot: Depot,
  avec: Enveloppe,
  ondossiers: (liste: readonly string[]) => void,
  onrapport: (rapport: RapportDeScan) => void,
): Promise<void> {
  const chemin = await avec(() => choisirUnDossier());
  if (!chemin) return;
  indexer(chemin, false);
  const liste = await avec(() => depot.ajouterUnDossier(chemin));
  if (liste) ondossiers(liste);
  // `scanner()` ne rend la main qu'à la fin et n'émet rien pendant : l'étape 2 reste donc
  // affichée tout du long, et c'est ce qui la rend indéterminée (voir `ParcoursIndexation`).
  const rapport = await avec(() => depot.scanner());
  if (rapport) onrapport(rapport);
  terminerLIndexation(rapport);
}

/**
 * « Network drive », après que la modale a enregistré la source : la retrouver par son nom,
 * puis la scanner.
 *
 * Par son NOM et non par le dernier élément de la liste : rien ne garantit l'ordre de ce que
 * le backend rend, et prendre « le dernier » marcherait jusqu'au jour où il trie par nom.
 */
export async function parSourceReseau(
  depot: Depot,
  avec: Enveloppe,
  sources: readonly SourceReseau[],
  nom: string,
  onrapport: (rapport: RapportDeScan) => void,
): Promise<void> {
  // Hors parcours — une source ajoutée depuis les réglages — on ne montre aucun écran : le
  // scan est lancé depuis la liste des sources, à la main, et il y a sa propre indication.
  if (!uneSourceEstAttendue()) return;
  const source = sources.find((s) => s.nom === nom);
  if (!source) return;
  indexer(nom, true);
  const rapport = await avec(() => depot.scannerUneSourceReseau(source.id));
  if (rapport) onrapport(rapport);
  terminerLIndexation(rapport);
}
