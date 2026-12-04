<script lang="ts">
  // Étape 3 — choisir le partage, puis le dossier de musique dedans.
  //
  // **Deux lignes et non une, et c'est l'écart 17.** Celle du haut dit où l'on est, celle du
  // bas ce qui sera ajouté. V1 n'en avait qu'une, et elle montrait l'emplacement parcouru
  // alors que le bouton ajoutait le dossier sélectionné : on pouvait lire `/Music` et ajouter
  // `/Music/FLAC 24-bit`. Un scan de source réseau coûte 36 min, mesurées le 2026-11-25 sur
  // 3 116 pistes : se tromper de dossier coûte ce scan-là, en entier.
  //
  // **Le retour nomme sa destination, et c'est l'écart 18.** V1 écrivait `..` en
  // `--color-text-faint` (#555, soit 2,7:1) : le seul contrôle de navigation de la liste était
  // son élément le moins lisible, et `..` est une convention de terminal. La destination est
  // connue — V1 la calculait déjà pour naviguer — donc elle s'écrit.
  //
  // **Les fichiers sont montrés sans être cliquables** (`ParcoursDistant`) : un dossier qui
  // paraît vide alors qu'il contient trois cents FLAC est un écran qui mentirait sur la seule
  // question posée ici — « est-ce bien celui-là ? ».
  import BlocErreur from '../composants/BlocErreur.svelte';
  import LigneAjout from '../composants/LigneAjout.svelte';
  import Bouton from '../composants/Bouton.svelte';
  import ParcoursDistant from './ParcoursDistant.svelte';
  import type { Parcours } from './bienvenue.svelte';

  interface Props {
    parcours: Parcours;
  }

  let { parcours: p }: Props = $props();
</script>

{#if p.dit() !== null}
  <BlocErreur cause={p.dit()?.cause ?? ''} geste={p.dit()?.geste ?? ''} brut={p.brut() ?? ''}>
    {#snippet issue()}
      {#if p.panne() === 'sans-partage'}
        <Bouton onclick={() => void p.connecter(false)} desactive={p.occupe()}>
          Sign in again
        </Bouton>
      {:else}
        <Bouton onclick={() => void p.remonter()} desactive={p.occupe()}>
          {p.retour() ?? 'Back'}
        </Bouton>
      {/if}
    {/snippet}
  </BlocErreur>
{/if}

{#if p.partage() === ''}
  {#if p.partages().length > 0}
    <p class="aide">Pick the share your music lives on.</p>
    <div class="choix">
      {#each p.partages() as partage (partage)}
        <button type="button" class="ligne" onclick={() => void p.ouvrirLePartage(partage)}>
          <span class="nom">{partage}</span>
          <span class="chevron" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </span>
        </button>
      {/each}
    </div>
  {/if}
{:else}
  <p class="ou" data-selectable>smb://{p.hote()}/{p.partage()}{p.chemin()}</p>

  {#if p.retour() !== null}
    <button type="button" class="retour" onclick={() => void p.remonter()} disabled={p.occupe()}>
      <span class="fleche" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="m15 18-6-6 6-6" />
        </svg>
      </span>
      {p.retour()}
    </button>
  {/if}

  <ParcoursDistant
    entrees={p.entrees()}
    selection={p.selection()}
    onchoisir={(n) => p.choisir(n)}
    onentrer={(n) => void p.entrerDans(n)}
  />

  <p class="aide">Click to select · double-click to open</p>
  <LigneAjout chemin={`//${p.hote()}/${p.partage()}${p.cheminChoisi()}`} />
{/if}

<style>
  .aide {
    margin: 0;
    font-size: var(--fs-small);
    line-height: 1.6;
    color: var(--color-text-muted);
  }

  /* Où l'on est : gris, en mono, non cliquable. La ligne verte du bas dit ce qui sera
     ajouté — les deux ne se confondent que si elles se ressemblent. */
  .ou {
    margin: 0;
    font-family: var(--font-mono);
    font-size: var(--fs-small);
    color: var(--color-text-muted);
    word-break: break-all;
  }

  .choix {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .ligne {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--sp-md);
    padding: var(--sp-sm) var(--sp-md);
    border-radius: var(--radius-sm);
    text-align: left;
    background: var(--color-bg-surface);
    border: 1px solid var(--color-border);
    transition:
      border-color var(--transition-fast),
      background-color var(--transition-fast);
  }

  .ligne:hover {
    border-color: var(--color-accent);
    background: var(--color-bg-hover);
  }

  .nom {
    font-size: var(--fs-body);
    color: var(--color-text);
  }

  .chevron {
    display: flex;
    color: var(--color-text-faint);
  }

  .chevron svg { width: 14px; height: 14px; }

  /* `--color-text-muted` et non `--color-text-faint` : le `..` de V1 était le contrôle de
     navigation le moins lisible de sa liste, à 2,7:1. L'écart 18 prolonge l'écart 10. */
  .retour {
    align-self: flex-start;
    display: flex;
    align-items: center;
    gap: var(--sp-xs);
    padding: var(--sp-xs) var(--sp-sm) var(--sp-xs) var(--sp-xs);
    border-radius: var(--radius-sm);
    font-size: var(--fs-small);
    color: var(--color-text-muted);
    transition:
      color var(--transition-fast),
      background-color var(--transition-fast);
  }

  .retour:hover:not(:disabled) {
    color: var(--color-text);
    background: var(--glass-lo);
  }

  .fleche {
    display: flex;
  }

  .fleche svg { width: 14px; height: 14px; }
</style>
