<script lang="ts">
  // La BOÎTE du parcours de premier lancement : le voile, la fenêtre, les trois traits
  // d'avancement et le bloc de titres. Les trois étapes vivent dedans.
  //
  // Elle est sortie de `PremierLancement` le jour où les étapes 2 et 3 sont arrivées : les
  // mesures de la planche `Onboard` — 480 × 440, rayon 16, voile à 80 % et flou de 20,
  // l'arête claire en haut — n'ont pas à être recopiées trois fois. Recopiées, elles
  // divergent : c'est ce qui s'est passé en V1, où les six étapes d'un même prototype avaient
  // fini par trois largeurs différentes.
  import type { Snippet } from 'svelte';

  interface Props {
    /** L'étape courante, de 1 à 3 : ce que les trois traits disent. */
    etape: 1 | 2 | 3;
    /** La sur-ligne en petites capitales, quand il y en a une. */
    sur?: string;
    titre: string;
    sous: string;
    enfants: Snippet;
    /** Le bas de la boîte : il est collé en bas, quelle que soit la hauteur du contenu. */
    pied?: Snippet;
  }

  let { etape, sur, titre, sous, enfants, pied }: Props = $props();
</script>

<div class="voile">
  <div class="boite" role="dialog" aria-modal="true" aria-label={titre}>
    <div class="pas" role="group" aria-label={`Step ${etape} of 3`}>
      {#each [1, 2, 3] as n (n)}
        <span class="point" class:actif={n === etape}></span>
      {/each}
    </div>

    <div class="mots">
      {#if sur}<span class="sur">{sur}</span>{/if}
      <h1>{titre}</h1>
      <p>{sous}</p>
    </div>

    {@render enfants()}

    {#if pied}
      <div class="pied">{@render pied()}</div>
    {/if}
  </div>
</div>

<style>
  /* 80 % de noir et un flou de 20 : les valeurs de V1, que la planche reprend. */
  .voile {
    position: fixed;
    inset: 0;
    z-index: 120;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--voile-bienvenue);
    backdrop-filter: blur(20px);
  }

  /* 480 × 440 au minimum, rayon 16 : les mesures de la planche. L'arête claire en haut est
     un dégradé qui s'éteint sur les bords — une ligne pleine ferait une barre. */
  .boite {
    position: relative;
    width: 480px;
    max-width: calc(100vw - var(--sp-2xl));
    min-height: 440px;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    padding: var(--sp-2xl);
    background: var(--color-bg-light);
    border: 1px solid var(--color-border);
    border-radius: 16px;
    overflow: hidden;
    box-shadow: var(--shadow-modale);
    animation: entrer 0.6s var(--ease-out-expo) both;
  }

  .boite::before {
    content: '';
    position: absolute;
    top: 0;
    left: 20%;
    right: 20%;
    height: 1px;
    background: linear-gradient(90deg, transparent, var(--arete-boite), transparent);
  }

  @keyframes entrer {
    from { opacity: 0; transform: translateY(16px) scale(0.98); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }

  /* Trois traits et non trois ronds : la planche. Le trait actif est plus long, ce qui dit
     l'avancement même sans couleur. */
  .pas {
    display: flex;
    gap: var(--sp-sm);
    margin-bottom: var(--sp-xl);
  }

  .point {
    width: 16px;
    height: 2px;
    border-radius: 1px;
    background: var(--color-border-light);
  }

  .point.actif {
    width: 28px;
    background: var(--color-accent);
  }

  .mots {
    margin-bottom: var(--sp-xl);
  }

  .sur {
    display: block;
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  h1 {
    margin: var(--sp-sm) 0 var(--sp-sm);
    font-family: var(--font-sans);
    font-size: var(--fs-page-title);
    font-weight: 600;
    letter-spacing: -0.02em;
  }

  .mots p {
    margin: 0;
    font-size: var(--fs-subheading);
    color: var(--color-text-muted);
  }

  .pied {
    margin-top: auto;
    padding-top: var(--sp-xl);
    text-align: center;
  }

  @media (prefers-reduced-motion: reduce) {
    .boite {
      animation: none;
    }
  }
</style>
