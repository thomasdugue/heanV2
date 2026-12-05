// La largeur de la barre latérale : la lire, la borner, la garder.
//
// Elle vit à part du composant pour une raison de taille — `BarreLaterale.svelte` franchissait
// les 400 lignes que `./check` refuse après le passage à la géométrie des planches — et la
// frontière est juste : le composant décide de ce qu'il MONTRE, ce module-ci sait seulement ce
// qu'une largeur a le droit de valoir et où elle est rangée.
//
// **Un réglage de fenêtre, pas une donnée de bibliothèque.** Il est propre à cette machine et
// n'a rien à faire dans la base. Un stockage illisible ou bloqué — fenêtre privée, données
// effacées — retombe sur le défaut sans rien casser : on perd un réglage d'affichage, pas une
// piste.

const CLE = 'hean.sidebar.largeur';

/** Les bornes du glissement. 280 px est la mesure de la planche `Main`. */
export const MIN = 180;
export const MAX = 400;
export const DEFAUT = 280;

export function lire(): number {
  try {
    const lu = Number(localStorage.getItem(CLE));
    return Number.isFinite(lu) && lu >= MIN && lu <= MAX ? lu : DEFAUT;
  } catch {
    return DEFAUT;
  }
}

/** Borne la valeur, puis l'écrit. Rend ce qui a été retenu, jamais ce qui a été demandé. */
export function ecrire(valeur: number): number {
  const borne = Math.max(MIN, Math.min(MAX, Math.round(valeur)));
  try {
    localStorage.setItem(CLE, String(borne));
  } catch {
    // La largeur vit alors le temps de la session, et c'est tout ce qu'on perd.
  }
  return borne;
}
