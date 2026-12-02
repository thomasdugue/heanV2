<script lang="ts">
  // Une rangée qui défile, avec l'indicateur de la planche `Main` sous elle.
  //
  // **L'indicateur n'est pas décoratif.** La barre de défilement horizontale est cachée
  // (`[data-carrousel]` dans `base.css`), parce qu'une barre grise sous une rangée de pochettes
  // coupe la rangée suivante. Sans rien à la place, rien ne dit qu'il reste des albums à
  // droite : c'est une rangée qui se termine, pas une rangée qu'on peut faire glisser. Le
  // ruban le dit, et il n'apparaît qu'au survol pour ne pas ajouter une ligne permanente.
  //
  // **Sa largeur et sa position sont MESURÉES**, pas posées. La planche écrit 38 % sur un
  // carrousel et 52 % sur l'autre, ce qui est juste pour ses cinq cartes d'exemple et faux pour
  // une bibliothèque de 284 albums. Ici la largeur est la part visible
  // (`clientWidth / scrollWidth`) et la position celle du défilement : le ruban dit la vérité
  // quel que soit le nombre de cartes.
  import type { Snippet } from 'svelte';

  interface Props {
    /** Ce qu'on fait défiler. */
    enfants: Snippet;
    /** L'écart entre les cartes. 24 px sur la planche. */
    ecart?: number;
  }

  let { enfants, ecart = 24 }: Props = $props();

  let piste: HTMLDivElement | undefined = $state();
  let survol = $state(false);
  let part = $state(1);
  let debut = $state(0);

  function mesurer(): void {
    if (!piste) return;
    const { clientWidth, scrollWidth, scrollLeft } = piste;
    if (scrollWidth <= 0) return;
    part = Math.min(1, clientWidth / scrollWidth);
    // La course du ruban est la largeur restante, donc sa position est la part du
    // défilement accompli — pas `scrollLeft / scrollWidth`, qui le ferait sortir à droite.
    const course = scrollWidth - clientWidth;
    debut = course <= 0 ? 0 : (scrollLeft / course) * (1 - part);
  }

  $effect(() => {
    if (!piste) return;
    mesurer();
    // `ResizeObserver` et pas seulement `window.resize` : la rangée change aussi de largeur
    // quand la barre latérale se replie ou qu'un panneau s'ouvre, sans que la fenêtre bouge.
    const oeil = new ResizeObserver(mesurer);
    oeil.observe(piste);
    return () => oeil.disconnect();
  });

  /** Rien à faire défiler : pas de ruban. Un ruban pleine largeur ne dirait rien. */
  const utile = $derived(part < 0.999);
</script>

<div
  class="enveloppe"
  style:--c-ecart="{ecart}px"
  onmouseenter={() => (survol = true)}
  onmouseleave={() => (survol = false)}
  role="presentation"
>
  <div class="piste" data-carrousel bind:this={piste} onscroll={mesurer}>
    {@render enfants()}
  </div>

  <div class="indicateur" aria-hidden="true" style:opacity={utile && survol ? 1 : 0}>
    <span class="ruban" style:width="{part * 100}%" style:left="{debut * 100}%"></span>
  </div>
</div>

<style>
  .enveloppe {
    margin-bottom: 48px;
  }

  /* `gap: 24px` et `padding-bottom: 10px` : les mesures de la planche. L'écart arrive en
     propriété parce que la grille de reprise, elle, en demande 16. */
  .piste {
    display: flex;
    gap: var(--c-ecart, 24px);
    overflow-x: auto;
    padding-bottom: 10px;
    scroll-snap-type: x proximity;
  }

  .piste > :global(*) {
    scroll-snap-align: start;
    flex-shrink: 0;
  }

  .indicateur {
    position: relative;
    height: 4px;
    border-radius: 2px;
    background: var(--glass-lo);
    transition: opacity 180ms var(--ease-smooth);
  }

  .ruban {
    position: absolute;
    top: 0;
    height: 4px;
    border-radius: 2px;
    background: var(--ruban-carrousel);
    display: block;
    transition: left 120ms linear;
  }

  @media (prefers-reduced-motion: reduce) {
    .indicateur,
    .ruban {
      transition: none;
    }
  }
</style>
