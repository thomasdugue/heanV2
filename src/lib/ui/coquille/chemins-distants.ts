// Les trois opérations de chemin du navigateur de partage : descendre, remonter, retenir.
//
// Elles tiennent en une ligne chacune, et c'est précisément pourquoi elles sont ici : ce sont
// des manipulations de barres obliques, l'endroit exact où se loge un `//` ou un chemin qui
// perd sa racine. Écrites dans la modale, elles n'étaient éprouvées par rien ; ici, les cas
// qui comptent — la racine, la barre finale, le dossier qui en porte une — sont des tests.
//
// Le format attendu est celui de V1 : un chemin absolu dans le partage, commençant par `/`.

/** Descendre d'un cran, sans jamais produire de double barre. */
export function descendre(chemin: string, dossier: string): string {
  return `${chemin.replace(/\/$/, '')}/${dossier}`;
}

/** Remonter d'un cran. La racine reste la racine : il n'y a rien au-dessus d'elle. */
export function remonterDe(chemin: string): string {
  return chemin.replace(/\/[^/]+$/, '') || '/';
}

/** Le chemin qui sera enregistré : le dossier courant, ou celui qui est sélectionné. */
export function cheminRetenu(chemin: string, selection: string | null): string {
  return selection === null ? chemin : descendre(chemin, selection);
}
