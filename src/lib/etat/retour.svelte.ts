// La modale de retour de bêta est-elle ouverte ?
//
// Un champ d'état et non une propriété, pour la raison qui vaut déjà pour les panneaux : la
// rangée d'outils des planches apparaît sur CINQ écrans, et faire descendre « ouvre le retour »
// jusqu'à chacun d'eux voudrait dire la même propriété traversant trois niveaux, cinq fois.
// C'est le motif du médiateur de V1, et c'est la vue oubliée qui casse.
//
// La modale elle-même est posée par `App.svelte` et par personne d'autre : une surface portant
// `backdrop-filter` devient le bloc conteneur de ses descendants en `position: fixed` (INV-31),
// donc une modale ouverte depuis une zone en verre s'y retrouve enfermée.

let ouvert = $state(false);

export function retourOuvert(): boolean {
  return ouvert;
}

export function ouvrirLeRetour(): void {
  ouvert = true;
}

export function fermerLeRetour(): void {
  ouvert = false;
}
