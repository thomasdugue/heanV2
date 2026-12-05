<script lang="ts">
  // Le contrôle discret des planches : un libellé en petites capitales mono, pas un bouton.
  //
  // **Pourquoi un composant pour trois usages.** `Reset` de l'égaliseur, `Check` des mises à
  // jour et `Quit Hean` des réglages étaient devenus trois boutons génériques — DM Sans, 12 ou
  // 13 px, rayon 8, une bordure franche. Le glissement s'est produit trois fois séparément,
  // parce que chacun portait sa propre feuille de style et qu'aucune ne nommait le registre.
  // Le quatrième aurait glissé pareil. Ce composant est là pour que « petites capitales mono »
  // soit une chose qu'on prend, et non une chose qu'on réécrit.
  //
  // **Il n'étend pas `Bouton`.** Les planches en font des liens discrets : 10 px, interlettrés
  // à 0,6 px, hauts de 23 px quand ils ont un cadre et de 13 px quand ils n'en ont pas.
  // `Bouton` est à 32 px et 13 px de texte ; tordre ses variantes pour descendre jusque-là
  // aurait rendu ses trois niveaux illisibles.
  import type { Snippet } from 'svelte';

  interface Props {
    /** `cadre` : le libellé dans un cadre de 23 px (`Reset`, `Quit Hean`).
     *  `nu` : le libellé seul, haut de 13 px, sans cadre ni fond (`Check`). */
    variante?: 'cadre' | 'nu';
    /** Une action irréversible. Le rouge atténué a DEUX emplois depuis la vague 1 de
     *  conformité, et celui-ci n'est que le premier : « Not sent » du panneau Confidentialité
     *  le porte aussi, pour dire non pas une action mais ce que Hean NE fait pas. */
    danger?: boolean;
    desactive?: boolean;
    onclick?: (e: MouseEvent) => void;
    /** Le contenu. `children` est le nom que Svelte 5 donne au contenu par défaut. */
    children: Snippet;
  }

  let { variante = 'cadre', danger = false, desactive = false, onclick, children }: Props =
    $props();
</script>

<button
  type="button"
  class="m"
  data-variante={variante}
  class:danger
  disabled={desactive}
  {onclick}
>
  {@render children()}
</button>

<style>
  .m {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    white-space: nowrap;
    background: transparent;
    border: 1px solid transparent;
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.6px;
    text-transform: uppercase;
    color: var(--color-text-muted);
    transition:
      color var(--transition-fast),
      border-color var(--transition-fast),
      background-color var(--transition-fast);
  }

  /* La hauteur est ÉCRITE, comme pour l'en-tête des panneaux. La planche pose `4px 9px`
     autour d'une boîte de ligne de 13 px, ce qui fait 23 avec le filet — mais cette boîte
     dépend des métriques de la fonte, donc la déduire rendrait la hauteur flottante. */
  .m[data-variante='cadre'] {
    height: 23px;
    padding: 0 9px;
    border-radius: var(--radius-sm);
    border-color: var(--glass-hi);
  }

  /* Sans cadre, le libellé fait exactement sa boîte de ligne : 13 px. */
  .m[data-variante='nu'] {
    height: 13px;
    padding: 0;
  }

  .m:disabled {
    opacity: 0.4;
    cursor: default;
  }

  .m:hover:not(:disabled) {
    color: var(--color-text);
  }

  .m[data-variante='cadre']:hover:not(:disabled) {
    background: var(--glass-lo);
  }

  /* Le rouge ne bouge pas au survol : c'est le FOND qui monte. En éclaircissant un rouge au
     survol on en invente un troisième, et `Bouton` tient déjà cette règle. */
  .m.danger {
    color: var(--color-error-muted);
  }

  .m.danger:hover:not(:disabled) {
    color: var(--color-error-muted);
    border-color: var(--color-error-muted);
  }
</style>
