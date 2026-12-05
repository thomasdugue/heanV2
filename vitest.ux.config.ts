import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

// Les 24 comportements de bootstrap/01-produit/UX-ANTI-REGRESSION.md.
// Ils échouent tous aujourd'hui, et c'est VOULU : chacun est une feature à porter.
// Le compte vert/rouge est le tableau de bord de la reconstruction.
export default defineConfig({
  // Le plugin Svelte sert à UNE chose ici : compiler les modules `.svelte.ts`, qui portent
  // des runes et que `node` ne sait pas lire. `src/lib/library/etat.svelte.ts` en est un
  // depuis que la bibliothèque est réactive, et tout test qui touche au dépôt passe par lui.
  plugins: [svelte()],
  test: {
    environment: 'node',
    include: ['tests/ux/**/*.test.ts'],
    reporters: ['default'],
  },
});
