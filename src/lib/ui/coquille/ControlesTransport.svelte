<script lang="ts">
  // Les commandes de transport et la barre de position.
  //
  // **Trois niveaux dans une rangée de contrôles**, et c'est la règle de la revue de design :
  // une seule action pleine par écran — le disque blanc de lecture ; les commandes de
  // transport sont des cercles à bordure fine ; les bascules (aléatoire, répétition) n'ont
  // pas de cercle du tout, parce que ce ne sont pas des commandes.
  //
  // **L'icône d'aléatoire ne bouge pas quand le mode change** (W004). En V1, l'icône elle-même
  // changeait de dessin selon le mode, ce qui faisait sauter la rangée ; le statut s'affiche
  // dans un badge à côté.
  //
  // La barre de position porte le seul relief physique de l'interface : un enfoncement très
  // faible. C'est le seul endroit où Hean imite une matière.
  import { duree } from '../affichage';

  interface Props {
    enLecture: boolean;
    enPause: boolean;
    positionMs: number;
    dureeMs: number;
    aleatoire: boolean;
    repetition: 'aucune' | 'liste' | 'piste';
    onjouerPause: () => void;
    onprecedent: () => void;
    onsuivant: () => void;
    onviser: (ms: number) => void;
    onaleatoire: () => void;
    onrepetition: () => void;
  }

  let {
    enLecture,
    enPause,
    positionMs,
    dureeMs,
    aleatoire,
    repetition,
    onjouerPause,
    onprecedent,
    onsuivant,
    onviser,
    onaleatoire,
    onrepetition,
  }: Props = $props();

  /** La position pendant qu'on tire le curseur : l'affichage suit la main, pas le moteur,
   *  sinon la poignée recule sous le doigt à chaque tour de sondage — 100 ms, cadence estimée. */
  let tiree = $state<number | null>(null);
  const position = $derived(tiree ?? positionMs);
  const fraction = $derived(dureeMs > 0 ? Math.min(1, position / dureeMs) : 0);
</script>

<div class="bloc">
  <div class="rangee">
    <button
      type="button"
      class="bascule"
      class:actif={aleatoire}
      aria-pressed={aleatoire}
      aria-label="Shuffle"
      title="Shuffle"
      onclick={onaleatoire}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M16 3h5v5" /><path d="M4 20 21 3" /><path d="M21 16v5h-5" /><path d="m15 15 6 6" /><path d="M4 4l5 5" />
      </svg>
    </button>

    <button type="button" class="cercle" aria-label="Previous" title="Previous" onclick={onprecedent}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M19 20 9 12l10-8z" /><path d="M5 19V5" />
      </svg>
    </button>

    <!-- La seule action pleine de l'écran. -->
    <button
      type="button"
      class="disque"
      aria-label={enLecture && !enPause ? 'Pause' : 'Play'}
      onclick={onjouerPause}
    >
      {#if enLecture && !enPause}
        <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
          <rect x="7" y="5" width="3.5" height="14" rx="1" /><rect x="13.5" y="5" width="3.5" height="14" rx="1" />
        </svg>
      {:else}
        <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
          <path d="M8 5.5v13l11-6.5z" />
        </svg>
      {/if}
    </button>

    <button type="button" class="cercle" aria-label="Next" title="Next" onclick={onsuivant}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="m5 4 10 8-10 8z" /><path d="M19 5v14" />
      </svg>
    </button>

    <button
      type="button"
      class="bascule"
      class:actif={repetition !== 'aucune'}
      aria-label="Repeat"
      title={repetition === 'piste' ? 'Repeat one' : repetition === 'liste' ? 'Repeat all' : 'Repeat off'}
      onclick={onrepetition}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="m17 2 4 4-4 4" /><path d="M3 11v-1a4 4 0 0 1 4-4h14" /><path d="m7 22-4-4 4-4" /><path d="M21 13v1a4 4 0 0 1-4 4H3" />
      </svg>
      {#if repetition === 'piste'}<span class="badge" aria-hidden="true">1</span>{/if}
    </button>
  </div>

  <div class="position">
    <span class="t">{duree(position)}</span>
    <span class="piste-barre">
      <span class="remplie" style:width="{fraction * 100}%"></span>
      <input
        type="range"
        min="0"
        max={Math.max(1, dureeMs)}
        value={position}
        aria-label="Seek"
        oninput={(e) => (tiree = Number((e.currentTarget as HTMLInputElement).value))}
        onchange={(e) => {
          const ms = Number((e.currentTarget as HTMLInputElement).value);
          tiree = null;
          onviser(ms);
        }}
      />
    </span>
    <span class="t">{duree(dureeMs)}</span>
  </div>
</div>

<style>
  .bloc {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--sp-sm);
    min-width: 0;
  }

  .rangee {
    display: flex;
    align-items: center;
    gap: var(--sp-md);
  }

  /* Une bascule n'a pas de cercle : ce n'est pas une commande. */
  .bascule {
    position: relative;
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--color-text-muted);
    border-radius: var(--radius-sm);
    transition: color var(--transition-fast);
  }

  .bascule svg { width: 16px; height: 16px; }

  .bascule:hover { color: var(--color-text); }
  .bascule.actif { color: var(--color-accent); }

  .badge {
    position: absolute;
    right: 0;
    bottom: 0;
    font-family: var(--font-mono);
    font-size: 8px;
    line-height: 1;
    padding: 1px 2px;
    border-radius: 2px;
    background: var(--color-accent);
    color: var(--color-bg);
  }

  .cercle {
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    border: 1px solid var(--glass-hi);
    color: var(--color-text);
    transition:
      background-color var(--transition-fast),
      border-color var(--transition-fast),
      transform 0.1s var(--ease-smooth);
  }

  .cercle svg { width: 15px; height: 15px; }

  .cercle:hover {
    background: var(--glass-md);
    border-color: var(--glass-hi);
  }

  .disque {
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    background: var(--color-accent);
    color: var(--color-bg);
    transition:
      background-color var(--transition-fast),
      transform 0.15s var(--ease-spring);
  }

  .disque svg { width: 18px; height: 18px; }

  .disque:hover { background: var(--color-accent-hover); }

  .disque:active,
  .cercle:active {
    transform: scale(0.92);
  }

  .position {
    display: flex;
    align-items: center;
    gap: var(--sp-md);
    width: min(520px, 46vw);
  }

  .t {
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    font-variant-numeric: tabular-nums;
    color: var(--color-text-muted);
    width: 40px;
    flex: 0 0 auto;
  }

  .t:last-child { text-align: right; }

  .piste-barre {
    position: relative;
    flex: 1 1 auto;
    height: 4px;
    border-radius: 2px;
    background: var(--glass-md);
    /* Le seul relief physique de l'interface. */
    box-shadow: var(--relief-audio);
  }

  .remplie {
    position: absolute;
    inset: 0 auto 0 0;
    border-radius: 2px;
    background: var(--color-accent);
    pointer-events: none;
  }

  /* Un vrai `<input type="range">`, rendu transparent par-dessus la barre dessinée : c'est
     ce qui donne le clavier, le glissement et le lecteur d'écran sans les réécrire. Un
     contrôle dessiné doit répondre. */
  input[type='range'] {
    position: absolute;
    inset: -8px 0;
    width: 100%;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }

  @media (prefers-reduced-motion: reduce) {
    .disque:active,
    .cercle:active {
      transform: none;
    }
  }
</style>
