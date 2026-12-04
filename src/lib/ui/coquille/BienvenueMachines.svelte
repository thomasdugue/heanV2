<script lang="ts">
  // Étape 2a — trouver la machine.
  //
  // **Deux pannes vivent ici, et elles ne se ressemblent pas.** `reseau-muet` : la recherche
  // elle-même a échoué, et la cause la plus fréquente sur macOS est la permission « Local
  // Network » — un réglage système, donc une issue hors de l'application. `personne` : la
  // recherche a abouti et personne n'a répondu, ce qui n'est pas la même chose du tout. V1
  // confondait les deux en n'en montrant aucune : « Scanning network… » tournait sans fin,
  // le spinner étant du markup statique que rien ne retirait (écart 16).
  //
  // **La saisie manuelle n'est pas un repli honteux**, c'est la sortie de ces deux pannes. Un
  // NAS dont l'annonce SMB est coupée répond parfaitement bien à son adresse ; l'onglet
  // Manual existait déjà en V1, et rien n'y menait.
  import Bouton from '../composants/Bouton.svelte';
  import BlocErreur from '../composants/BlocErreur.svelte';
  import type { Parcours } from './bienvenue.svelte';

  interface Props {
    parcours: Parcours;
  }

  let { parcours: p }: Props = $props();
</script>

{#if p.dit() !== null}
  <BlocErreur cause={p.dit()?.cause ?? ''} geste={p.dit()?.geste ?? ''} brut={p.brut() ?? ''}>
    {#snippet issue()}
      {#if !p.saisieManuelle()}
        <Bouton onclick={() => p.ouvrirLaSaisie()}>Type the address</Bouton>
      {/if}
      <Bouton onclick={() => void p.chercher()} desactive={p.recherche()}>Search again</Bouton>
    {/snippet}
  </BlocErreur>
{/if}

{#if p.recherche()}
  <p class="aide">
    <span class="pouls" aria-hidden="true"></span>
    Looking for SMB devices on the local network…
  </p>
{:else if p.machines().length > 0}
  <p class="aide">
    {p.machines().length === 1 ? 'One device answered:' : `${p.machines().length} devices answered:`}
  </p>
{/if}

{#if p.machines().length > 0}
  <div class="choix">
    {#each p.machines() as m (m.hote)}
      <button type="button" class="ligne" onclick={() => p.choisirLaMachine(m.adresse)}>
        <span class="nom">{m.nom}</span>
        <span class="detail">{m.adresse}</span>
      </button>
    {/each}
  </div>
{/if}

{#if p.saisieManuelle()}
  <label class="champ">
    <span>Host name or IP address</span>
    <input
      type="text"
      value={p.hote()}
      placeholder="192.168.1.42"
      oninput={(e) => p.direLAdresse(e.currentTarget.value)}
    />
  </label>
{/if}

<style>
  .aide {
    margin: 0;
    display: flex;
    align-items: center;
    gap: var(--sp-sm);
    font-size: var(--fs-body);
    line-height: 1.6;
    color: var(--color-text-muted);
  }

  /* Un point qui bat, et pas un anneau qui tourne : la recherche ne connaît pas sa durée,
     donc rien ne doit suggérer une progression. */
  .pouls {
    width: 6px;
    height: 6px;
    flex: 0 0 auto;
    border-radius: 50%;
    background: var(--color-accent);
    animation: battre 1.4s var(--ease-smooth) infinite;
  }

  @keyframes battre {
    0%, 100% { opacity: 0.25; transform: scale(0.8); }
    50% { opacity: 1; transform: scale(1); }
  }

  .choix {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .ligne {
    display: flex;
    align-items: baseline;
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

  .detail {
    font-family: var(--font-mono);
    font-size: var(--fs-small);
    color: var(--color-text-muted);
    font-variant-numeric: tabular-nums;
  }

  .champ {
    display: flex;
    flex-direction: column;
    gap: var(--sp-xs);
  }

  .champ span {
    font-size: var(--fs-small);
    color: var(--color-text-muted);
  }

  .champ input {
    padding: var(--sp-sm) var(--sp-md);
    border-radius: var(--radius-sm);
    background: var(--color-bg);
    border: 1px solid var(--color-border);
    color: var(--color-text);
    font-size: var(--fs-body);
  }

  .champ input:focus-visible {
    border-color: var(--color-accent);
  }

  @media (prefers-reduced-motion: reduce) {
    .pouls {
      animation: none;
      opacity: 1;
    }
  }
</style>
