<script lang="ts">
  // Les boutons d'action d'une page. Trois niveaux, et pas un de plus.
  //
  // **Les valeurs viennent de V1, la hauteur descend de deux pixels.** V1 posait
  // `8px 20px`, 13 px de texte, rayon 8 — soit 34 px de haut. Retenu : 32 px de haut,
  // 13 px de texte, rayon 8, 18 px de marge. Le bouton est plus bas, plus rond, plus aéré —
  // et son texte reste à 13 px, parce que « plus élégant » ne se paie pas en lisibilité.
  //
  // **Un contrôle répond sur trois états, pas un.** Repos, survol, appui. V1 les avait tous
  // les trois ; une première reproduction du design ne les avait pas reprise, et les boutons
  // étaient branchés mais muets. Deux rythmes mesurés sur V1 : la couleur en 0,15 s, et la
  // transformation en 0,1 s, mesurée de même. Le mouvement finit avant la couleur, sinon le
  // bouton a l'air mou.
  import type { Snippet } from 'svelte';

  interface Props {
    /** `primaire` : une seule action pleine par écran. `fantome` : tout le reste.
     *  `danger` : une action irréversible. `discret` : un contrôle qu'on n'encourage pas. */
    variante?: 'primaire' | 'fantome' | 'danger' | 'discret';
    desactive?: boolean;
    titre?: string;
    onclick?: (e: MouseEvent) => void;
    /** Le contenu. `children` est le nom que Svelte 5 donne au contenu par défaut. */
    children: Snippet;
  }

  let { variante = 'fantome', desactive = false, titre, onclick, children }: Props = $props();
</script>

<button type="button" class="b" data-variante={variante} disabled={desactive} title={titre} {onclick}>
  {@render children()}
</button>

<style>
  .b {
    height: 32px;
    padding: 0 18px;
    border-radius: var(--radius-md);
    font-size: var(--fs-label);
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    gap: var(--sp-sm);
    white-space: nowrap;
    border: 1px solid transparent;
    transition:
      background-color var(--transition-fast),
      border-color var(--transition-fast),
      color var(--transition-fast),
      box-shadow var(--transition-fast),
      transform 0.1s var(--ease-smooth);
  }

  .b:disabled {
    opacity: 0.4;
    cursor: default;
  }

  .b[data-variante='primaire'] {
    background: var(--color-accent);
    color: var(--color-bg);
    font-weight: 600;
  }

  .b[data-variante='primaire']:hover:not(:disabled) {
    background: var(--color-accent-hover);
    transform: translateY(-1px);
    box-shadow: 0 2px 12px var(--glass-hi);
  }

  .b[data-variante='fantome'],
  .b[data-variante='danger'],
  .b[data-variante='discret'] {
    background: transparent;
    border-color: var(--glass-hi);
    color: var(--color-text-muted);
  }

  .b[data-variante='fantome']:hover:not(:disabled),
  .b[data-variante='discret']:hover:not(:disabled) {
    background: var(--glass-md);
    border-color: var(--glass-hi);
    color: var(--color-accent);
  }

  /* Le troisième niveau : la bordure seule, plus bas, texte plus petit. Il existe parce
     qu'un contrôle en texte nu, posé sous une légende grise de même taille, est
     indiscernable d'une phrase — mesuré sur « I'll do this later » du premier lancement. */
  .b[data-variante='discret'] {
    height: 28px;
    padding: 0 14px;
    font-size: var(--fs-small);
  }

  /* Le seul rouge de l'application, et il ne dit qu'une chose : c'est irréversible.
     Un survol monte le FOND, jamais la teinte — c'est en éclaircissant un rouge au survol
     qu'on en invente un troisième. */
  .b[data-variante='danger'] {
    color: var(--color-error-muted);
    border-color: var(--glass-hi);
  }

  .b[data-variante='danger']:hover:not(:disabled) {
    background: var(--glass-md);
    border-color: var(--color-error-muted);
  }

  .b:active:not(:disabled) {
    transform: scale(0.97);
    box-shadow: none;
  }

  /* Sans mouvement, la couleur est le seul retour qui reste : on retire le soulèvement et
     l'appui, jamais le changement de couleur. */
  @media (prefers-reduced-motion: reduce) {
    .b:hover:not(:disabled),
    .b:active:not(:disabled) {
      transform: none;
    }
  }
</style>
