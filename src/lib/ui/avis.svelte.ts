// Le dernier avis bref de l'application : un seul à la fois, posé puis effacé.
//
// **Il existe parce qu'une action réussie n'avait nulle part où le dire.** Le seul canal de
// l'application était `erreur`, affiché dans le panneau des réglages — c'est-à-dire pas là où
// l'action a eu lieu. Il est ici et non dans `App.svelte` pour que n'importe quel geste puisse
// y poser un mot sans traverser trois niveaux de propriétés : c'est la même raison que
// `gestes.ts`, et la même limite — un seul avis vit à la fois, donc deux actions coup sur coup
// ne laissent voir que la seconde. C'est voulu : une pile d'avis est un écran qu'on ne lit pas.

export interface Avis {
  texte: string;
  /** `erreur` colore le filet de gauche. Le reste de l'avis ne change pas. */
  genre: 'avis' | 'erreur';
}

let courant = $state<Avis | null>(null);

export function avisCourant(): Avis | null {
  return courant;
}

export function poserUnAvis(texte: string, genre: Avis['genre'] = 'avis'): void {
  courant = { texte, genre };
}

export function effacerLAvis(): void {
  courant = null;
}
