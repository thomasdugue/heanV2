import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

// Tests d'architecture + unitaires. Ce sont ceux qui DOIVENT être verts.
// Les 24 comportements UX sont dans vitest.ux.config.ts : ils sont rouges par construction
// en phase 0 (tableau de bord du projet), et `./check` ne les compte pas dans son verdict.
//
// L'environnement reste `node` : le plugin Svelte n'est là que pour les modules `.svelte.ts`,
// et en mode serveur une rune redevient une variable ordinaire — sémantique identique pour
// une lecture, mais aucun signal à observer. Un test d'exécution de la réactivité mesurerait
// donc la version qui ne tourne jamais dans l'application ; c'est pourquoi
// `tests/architecture/bibliotheque-reactive.test.ts` lit le code émis en mode client plutôt
// que de l'exécuter. jsdom entrerait s'il fallait monter de vrais composants ; pas avant.
export default defineConfig({
  // Le plugin Svelte sert à UNE chose ici : compiler les modules `.svelte.ts`, qui portent
  // des runes et que `node` ne sait pas lire. `src/lib/library/etat.svelte.ts` en est un
  // depuis que la bibliothèque est réactive, et tout test qui touche au dépôt passe par lui.
  plugins: [svelte()],
  test: {
    environment: 'node',
    // `tests/ux/contrat-complet.test.ts` est ici EN PLUS d'être dans la suite UX, et c'est
    // un correctif de phase 2 : c'est le test qui empêche le tableau de bord de mentir
    // (aucun comportement perdu, aucun test orphelin), et il ne tournait que dans la suite
    // UX — donc hors du verdict de `./check`. Le garde-fou du tableau de bord était lui-même
    // hors garde-fou : un comportement supprimé par mégarde aurait fait baisser le compte
    // sans rendre `./check` rouge.
    include: [
      'tests/architecture/**/*.test.ts',
      'tests/unit/**/*.test.ts',
      'tests/ux/contrat-complet.test.ts',
    ],
    reporters: ['default'],
  },
});
