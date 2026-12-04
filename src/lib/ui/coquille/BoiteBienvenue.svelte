<script lang="ts">
  // La boîte du premier lancement : le voile, l'arête, les trois traits, le titre, le pied.
  //
  // **Elle existe pour que les six écrans soient le MÊME écran.** La planche `Onboard` ne
  // dessine pas six boîtes : elle dessine une boîte dont le contenu change, et dont les trois
  // traits avancent. Si chaque étape portait sa propre boîte, les six divergeraient — un
  // padding ici, une hauteur là — et le parcours se mettrait à sauter d'une étape à l'autre.
  // C'est le motif de `Modale.svelte`, pour la même raison.
  //
  // **La hauteur plancher est la boîte entière, pas son contenu.** 440 px tiennent le cadre
  // immobile pendant que la liste des machines se remplit : sans elle, la boîte grandit à
  // chaque appareil trouvé et le bouton qu'on visait se déplace sous le curseur.
  import type { Snippet } from 'svelte';

  interface Props {
    /** 1, 2 ou 3 — ou 0 pour les écrans d'après, qui ne sont pas une question de plus. */
    etape: number;
    /** La surtitre en capitales espacées. Vide pour n'en pas mettre. */
    sur?: string;
    titre: string;
    sous?: string;
    children: Snippet;
    pied?: Snippet;
  }

  let { etape, sur = '', titre, sous = '', children, pied }: Props = $props();

  const PAS = [1, 2, 3];
</script>

<div class="voile">
  <div class="boite" role="dialog" aria-modal="true" aria-label="Set up your library">
    {#if etape > 0}
      <div class="pas" role="group" aria-label="Step {etape} of 3">
        {#each PAS as n (n)}
          <span class="point" class:actif={n === etape} class:fait={n < etape}></span>
        {/each}
      </div>
    {/if}

    <div class="mots">
      {#if sur !== ''}<span class="sur">{sur}</span>{/if}
      <h1>{titre}</h1>
      {#if sous !== ''}<p>{sous}</p>{/if}
    </div>

    <div class="corps">{@render children()}</div>

    {#if pied}<div class="pied">{@render pied()}</div>{/if}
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
    max-height: calc(100vh - var(--sp-2xl));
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
     l'avancement même sans couleur — et les traits franchis restent clairs, ce qui dit
     combien il en reste. */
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
    transition:
      width 0.3s var(--ease-out-expo),
      background-color 0.3s ease;
  }

  .point.fait {
    background: var(--color-text-faint);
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

  /* Le corps défile, la boîte non : c'est le seul moyen qu'un partage de quarante dossiers
     ne pousse pas le pied hors de l'écran. */
  .corps {
    display: flex;
    flex-direction: column;
    gap: var(--sp-md);
    min-height: 0;
    overflow-y: auto;
  }

  .pied {
    margin-top: auto;
    padding-top: var(--sp-xl);
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: var(--sp-sm);
    flex-wrap: wrap;
  }

  @media (prefers-reduced-motion: reduce) {
    .boite {
      animation: none;
    }

    .point {
      transition: none;
    }
  }
</style>
