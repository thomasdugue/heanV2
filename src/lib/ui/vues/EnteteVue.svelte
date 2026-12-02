<script lang="ts">
  // L'en-tête d'une vue de bibliothèque : un titre, un compte, et ce qui trie.
  //
  // **L'interface est en anglais.** Le menu de tri des Albums et des Artistes était en
  // français en V1 — « Artiste A → Z », « Derniers Ajouts » — au milieu d'une application
  // anglaise. Ce n'est pas un écart assumé, c'est une incohérence de V1 qu'on corrige.
  import type { Snippet } from 'svelte';

  interface Props {
    titre: string;
    compte: string;
    /** Les tris possibles, et celui qui est actif. */
    tris?: readonly { id: string; libelle: string }[];
    triActif?: string;
    ontrier?: (id: string) => void;
    actions?: Snippet;
  }

  let { titre, compte, tris = [], triActif, ontrier, actions }: Props = $props();

  let ouvert = $state(false);
  const libelleActif = $derived(tris.find((t) => t.id === triActif)?.libelle ?? '');
</script>

<header class="entete">
  <div class="gauche">
    <h1>{titre}</h1>
    <span class="compte">{compte}</span>
  </div>

  <div class="droite">
    {#if actions}{@render actions()}{/if}

    {#if tris.length > 0}
      <div class="tri">
        <button type="button" class="declencheur" aria-expanded={ouvert} onclick={() => (ouvert = !ouvert)}>
          <span>{libelleActif}</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
        {#if ouvert}
          <ul class="choix" role="listbox" aria-label="Sort by">
            {#each tris as t (t.id)}
              <li>
                <button
                  type="button"
                  role="option"
                  aria-selected={t.id === triActif}
                  class:actif={t.id === triActif}
                  onclick={() => {
                    ontrier?.(t.id);
                    ouvert = false;
                  }}
                >
                  {t.libelle}
                </button>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    {/if}
  </div>
</header>

<style>
  .entete {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: var(--sp-base);
    padding: var(--sp-xl) var(--sp-xl) var(--sp-base);
  }

  .gauche {
    display: flex;
    align-items: baseline;
    gap: var(--sp-md);
    min-width: 0;
  }

  h1 {
    margin: 0;
    font-size: var(--fs-page-title);
    font-weight: 500;
    letter-spacing: -0.01em;
  }

  .compte {
    font-family: var(--font-mono);
    font-size: var(--fs-body);
    color: var(--color-text-muted);
  }

  .droite {
    display: flex;
    align-items: center;
    gap: var(--sp-sm);
    flex: 0 0 auto;
  }

  .tri {
    position: relative;
  }

  .declencheur {
    height: 28px;
    padding: 0 var(--sp-md);
    display: flex;
    align-items: center;
    gap: var(--sp-sm);
    border-radius: var(--radius-md);
    border: 1px solid var(--glass-hi);
    font-size: var(--fs-body);
    color: var(--color-text-muted);
  }

  .declencheur svg { width: 14px; height: 14px; }

  .declencheur:hover {
    background: var(--glass-md);
    color: var(--color-text);
  }

  .choix {
    position: absolute;
    right: 0;
    top: calc(100% + 4px);
    z-index: 40;
    min-width: 200px;
    margin: 0;
    padding: var(--sp-xs) 0;
    list-style: none;
    background: var(--surface-flottante);
    backdrop-filter: blur(24px) saturate(1.3);
    border: 1px solid var(--glass-border);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-menu);
  }

  .choix button {
    width: 100%;
    padding: var(--sp-sm) var(--sp-base);
    text-align: left;
    font-size: var(--fs-label);
    color: var(--color-text);
    white-space: nowrap;
  }

  .choix button:hover {
    background: var(--glass-md);
  }

  .choix button.actif {
    color: var(--color-accent);
  }
</style>
