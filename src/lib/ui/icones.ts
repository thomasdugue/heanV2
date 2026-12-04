// Les tracés d'icônes, en un seul endroit.
//
// Le système de design dit qu'il n'a pas de jeu d'icônes : celles de V1 sont des SVG écrits
// en ligne dans `index.html` et `views.js`, jamais extraits en fichiers. Ce module est le
// début de l'extraction, et il tient la règle de la revue : **une seule famille, `feather`**
// — trait de 1,6 à 1,8, bouts arrondis, grille de 24. V1 posait des CARACTÈRES typographiques
// pour le reste (`⤮`, `⟳`, `⏮`, `⏸`, `⏭`) : un glyphe de police n'est pas une icône, il ne
// s'accorde avec rien.
//
// Les tracés qui restent en ligne dans un composant sont ceux qu'un seul composant emploie.
// Ceux-ci sont ici parce qu'ils sont choisis par une table — la navigation latérale et les
// boutons de panneaux — et une table de tracés dans un composant est illisible.

/** Les quatre vues de la navigation latérale. */
export const NAVIGATION: Record<string, string> = {
  accueil: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5',
  albums: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 6.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
  artistes: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1',
  pistes: 'M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
};

/** Les boutons de panneaux de la barre de lecture. */
export const PANNEAUX: Record<string, string> = {
  file: 'M3 6h13M3 12h13M3 18h9M19 6v12M19 18l3-3M19 18l-3-3',
  paroles: 'M4 6h10M4 11h16M4 16h7M18 6l3 3-3 3',
  // Trois curseurs verticaux, chacun avec sa poignée à une hauteur différente : le glyphe
  // d'égaliseur que tout le monde reconnaît. Dessiné dans la grille de 24 des autres, trait
  // de 1,7 — les planches ne portent pas cette icône (voir l'écart déclaré plus bas).
  egaliseur: 'M5 20V14M5 10V4M12 20v-8M12 8V4M19 20v-4M19 12V4M3 12h4M10 10h4M17 14h4',
  reglages:
    'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.65 1.65 0 0 0 15 19.4a1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6 1.65 1.65 0 0 0 10 3.09V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z',
};
