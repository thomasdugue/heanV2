<script lang="ts">
  // Une boîte de dialogue au centre, par-dessus tout — barre de lecture comprise.
  //
  // Les valeurs sont la cascade gagnante de V1. Le voile est DOUBLE — une teinte noire et un
  // flou — parce qu'une seule des deux laisse lire la grille de pochettes derrière.
  //
  // **Échap ferme.** C'est l'un des 14 raccourcis de V1, et la seule chose que les maquettes
  // ne pouvaient pas montrer : leur format interdit les gestionnaires clavier globaux. C'est
  // donc ici que ça se vérifie, et nulle part ailleurs.
  //
  // **Trois largeurs, pas plus** : une décision (360), un formulaire (460), un parcours
  // (520). Au-delà, ce n'est plus une modale, c'est un écran.
  import type { Snippet } from 'svelte';

  interface Props {
    titre: string;
    largeur?: 360 | 460 | 520;
    onfermer: () => void;
    /** Le contenu. `children` est le nom que Svelte 5 donne au contenu par défaut. */
    children: Snippet;
    /** Les boutons du bas. Séparés du corps pour qu'ils restent visibles quand le corps
     *  défile — l'arborescence d'un NAS n'a pas de fin connue. */
    pied?: Snippet;
  }

  let { titre, largeur = 360, onfermer, children, pied }: Props = $props();

  let boite: HTMLDivElement | undefined = $state();

  $effect(() => {
    const auClavier = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onfermer();
      }
    };
    window.addEventListener('keydown', auClavier);
    // Le focus part dans la boîte : sans ça, la tabulation continue derrière la modale, sur
    // des contrôles que l'utilisateur ne voit plus.
    boite?.focus();
    return () => window.removeEventListener('keydown', auClavier);
  });
</script>

<div class="couche">
  <!-- Le voile est un vrai bouton : au clavier, la tabulation doit l'atteindre. Un div avec
       un onclick est invisible pour elle. -->
  <button type="button" class="voile" aria-label="Close" onclick={onfermer}></button>
  <div
    class="boite"
    style:--m-largeur="{largeur}px"
    role="dialog"
    aria-modal="true"
    aria-label={titre}
    tabindex="-1"
    bind:this={boite}
  >
    <header>
      <h2>{titre}</h2>
      <button type="button" class="x" aria-label="Close" onclick={onfermer}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M18 6 6 18" /><path d="m6 6 12 12" />
        </svg>
      </button>
    </header>
    <div class="corps">{@render children()}</div>
    {#if pied}<footer>{@render pied()}</footer>{/if}
  </div>
</div>

<style>
  .couche {
    position: fixed;
    inset: 0;
    z-index: 100;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--sp-xl);
  }

  .voile {
    position: absolute;
    inset: 0;
    background: var(--voile-modale);
    backdrop-filter: blur(8px);
    cursor: default;
  }

  .boite {
    position: relative;
    width: var(--m-largeur, 360px);
    max-width: 100%;
    max-height: 660px;
    display: flex;
    flex-direction: column;
    background: var(--surface-modale);
    border: 1px solid var(--glass-border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-modale);
    animation: entree 0.18s var(--ease-smooth);
  }

  @keyframes entree {
    from { opacity: 0; transform: translateY(6px); }
    to { opacity: 1; transform: translateY(0); }
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--sp-base);
    padding: var(--sp-xl) var(--sp-xl) var(--sp-md);
    flex: 0 0 auto;
  }

  h2 {
    margin: 0;
    font-size: var(--fs-subheading);
    font-weight: 500;
  }

  .x {
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-sm);
    color: var(--color-text-muted);
  }

  .x svg { width: 16px; height: 16px; }

  .x:hover {
    background: var(--glass-md);
    color: var(--color-text);
  }

  .corps {
    padding: 0 var(--sp-xl);
    overflow-y: auto;
    flex: 1 1 auto;
  }

  footer {
    display: flex;
    justify-content: flex-end;
    gap: var(--sp-sm);
    padding: var(--sp-base) var(--sp-xl) var(--sp-xl);
    flex: 0 0 auto;
  }
</style>
