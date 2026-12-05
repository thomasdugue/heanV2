<script lang="ts">
  // Les quatre glyphes de la navigation latérale, **tels que les planches les dessinent**.
  //
  // Ils ne viennent pas de `icones.ts`, et c'est une correction assumée. Ce module-là disait
  // « une seule famille, feather — trait 1,6 à 1,8, grille de 24 », et il avait raison pour
  // les icônes de l'application. Mais les planches n'emploient pas feather pour ces quatre-ci :
  // elles les dessinent sur une grille de 14, au trait 1,2, et « Tracks » est une note PLEINE
  // et non un contour. Trois différences mesurables, pas une impression.
  //
  // Un tableau de tracés ne pouvait plus les porter : trois des quatre sont faits de plusieurs
  // éléments, et le quatrième mélange `fill` et `stroke`. D'où ce composant, qui est le prix
  // exact de la fidélité.
  interface Props {
    /** Laquelle des quatre. Le nom est celui de la vue, donc il ne peut pas dériver. */
    vue: 'accueil' | 'albums' | 'artistes' | 'pistes';
  }

  let { vue }: Props = $props();
</script>

{#if vue === 'accueil'}
  <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">
    <path d="M1.5 6 7 1.5 12.5 6v6.5h-4v-4h-3v4h-4z" />
  </svg>
{:else if vue === 'albums'}
  <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">
    <rect x="1.5" y="1.5" width="11" height="11" rx="1.5" />
    <circle cx="7" cy="7" r="2.5" />
  </svg>
{:else if vue === 'artistes'}
  <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">
    <circle cx="7" cy="4.5" r="2.5" />
    <path d="M2 12.5c0-2.5 2.2-4 5-4s5 1.5 5 4" />
  </svg>
{:else}
  <svg viewBox="0 0 14 14" aria-hidden="true">
    <circle cx="5.5" cy="10.5" r="2.4" fill="currentColor" />
    <rect x="7.4" y="1.6" width="1.3" height="8.9" rx="0.6" fill="currentColor" />
    <path d="M8.7 1.6c1.6.5 2.8 1.3 3.3 2.6-.9-.9-2-1.3-3.3-1.4z" fill="currentColor" />
  </svg>
{/if}

<style>
  svg {
    width: 14px;
    height: 14px;
    flex: 0 0 auto;
  }
</style>
