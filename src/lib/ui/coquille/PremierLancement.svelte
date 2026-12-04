<script lang="ts">
  // Le premier lancement : la planche `Onboard`.
  //
  // **Il n'existait rien.** Une bibliothèque vide affichait un état vide avec un bouton « Add
  // music » — correct, mais muet sur l'essentiel : d'où vient la musique. 91 % de celle de
  // Thomas est sur un NAS, et rien à l'écran ne disait que Hean savait en lire un.
  //
  // **C'est l'ÉTAPE 1 sur 3**, la porte du parcours : elle pose la question, et elle ouvre la
  // route. Les étapes 2 et 3 — l'indexation, puis le résumé — sont `ParcoursIndexation` et
  // `ParcoursFini`, et `Parcours.svelte` les enchaîne.
  //
  // **Elle ne refait pas le chemin du NAS.** Les six étapes de V1 en consacraient trois à
  // trouver la machine, s'y connecter et choisir le partage : c'est exactement la modale
  // `SourceNAS`, qui existe. Les reporter ici en ferait deux implémentations du même
  // aller-retour SMB, donc deux endroits où corriger le cas du partage vide.
  //
  // **Il ne revient pas.** « I'll do this later » le referme pour de bon sur cette machine :
  // un écran de bienvenue qui réapparaît à chaque lancement cesse d'être une bienvenue.
  import BoiteParcours from './BoiteParcours.svelte';

  interface Props {
    onlocal: () => void;
    onreseau: () => void;
    onplusTard: () => void;
  }

  let { onlocal, onreseau, onplusTard }: Props = $props();
</script>

<BoiteParcours etape={1} sur="Welcome to Hean" titre="Where is your music?" sous="Point Hean to your library and start listening.">
  {#snippet enfants()}
    <div class="cartes">
      <button type="button" class="carte" onclick={onlocal}>
        <span class="balai" aria-hidden="true"></span>
        <span class="ico" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          </svg>
        </span>
        <span class="deux">
          <span class="l1">Local folder</span>
          <span class="l2">Import from your Mac's internal or external drive</span>
        </span>
      </button>

      <button type="button" class="carte" onclick={onreseau}>
        <span class="balai" aria-hidden="true"></span>
        <span class="ico" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <rect x="2" y="3" width="20" height="7" rx="2" /><rect x="2" y="14" width="20" height="7" rx="2" />
            <path d="M6 6.5h.01" /><path d="M6 17.5h.01" />
          </svg>
        </span>
        <span class="deux">
          <span class="l1">Network drive</span>
          <span class="l2">Connect to a NAS or shared SMB server</span>
        </span>
      </button>
    </div>
  {/snippet}

  {#snippet pied()}
    <p class="indice">You can always add more sources later in <kbd>Settings</kbd></p>
    <button type="button" class="plus-tard" onclick={onplusTard}>I'll do this later</button>
  {/snippet}
</BoiteParcours>

<style>
  .cartes {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--sp-md);
  }

  .carte {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: var(--sp-base);
    padding: var(--sp-xl) var(--sp-lg);
    box-sizing: border-box;
    background: var(--color-bg-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    overflow: hidden;
    transition:
      border-color 0.25s ease,
      background-color 0.25s ease,
      transform 0.25s var(--ease-out-expo),
      box-shadow 0.25s ease;
  }

  .carte:hover {
    border-color: var(--color-border-light);
    background: var(--color-bg-hover);
    transform: translateY(-2px);
    box-shadow: var(--shadow-md);
  }

  .carte:active {
    transform: translateY(0);
    transition-duration: 0.1s;
  }

  /* Le balayage : une ligne claire qui descend la carte au survol. C'est le seul ornement de
     l'écran, et il dit « ça cherche » — ce qui est exactement ce que le clic déclenche. */
  .balai {
    position: absolute;
    left: 4px;
    right: 4px;
    height: 1px;
    opacity: 0;
    pointer-events: none;
    background: linear-gradient(90deg, transparent, var(--arete-boite), transparent);
  }

  .carte:hover .balai {
    animation: balayer 1.5s var(--ease-smooth) infinite;
  }

  @keyframes balayer {
    0% { top: 0; opacity: 0; }
    20% { opacity: 1; }
    80% { opacity: 1; }
    100% { top: 100%; opacity: 0; }
  }

  .ico {
    width: 56px;
    height: 56px;
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 14px;
    background: var(--color-bg);
    border: 1px solid var(--color-border);
    color: var(--color-text-muted);
    transition:
      border-color 0.25s ease,
      background-color 0.25s ease,
      color 0.25s ease;
  }

  .ico svg { width: 26px; height: 26px; }

  .carte:hover .ico {
    border-color: var(--color-border-light);
    background: var(--color-bg-light);
    color: var(--color-text);
  }

  .l1 {
    display: block;
    font-size: var(--fs-subheading);
    font-weight: 500;
    color: var(--color-text);
  }

  .l2 {
    display: block;
    margin-top: var(--sp-xs);
    font-size: var(--fs-small);
    line-height: 1.45;
    color: var(--color-text-muted);
  }

  .indice {
    margin: 0;
    font-size: var(--fs-small);
    color: var(--color-text-muted);
  }

  kbd {
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    padding: 2px 6px;
    border-radius: 3px;
    background: var(--color-bg-surface);
    border: 1px solid var(--color-border);
    color: var(--color-text);
  }

  .plus-tard {
    margin-top: var(--sp-md);
    padding: var(--sp-xs) var(--sp-md);
    border-radius: var(--radius-sm);
    font-size: var(--fs-small);
    letter-spacing: 0.5px;
    color: var(--color-text-muted);
    transition: color var(--transition-fast);
  }

  .plus-tard:hover {
    color: var(--color-text);
  }

  @media (prefers-reduced-motion: reduce) {
    .carte:hover .balai {
      animation: none;
    }

    .carte:hover {
      transform: none;
    }
  }
</style>
