<script lang="ts">
  // L'en-tête d'une vue de bibliothèque : un titre, un compte, et ce qui trie.
  //
  // **Aux mesures des planches** (relevées le 2026-12-02) : titre à 28 px en 600 avec un
  // interlettrage de −0,02 em, et le compte SOUS le titre en Geist Mono 11 — pas à côté en
  // 12. Les planches écrivent « 284 albums · sorted by artist » : le tri appliqué fait partie
  // de la phrase, parce qu'une liste triée autrement qu'on ne croit est une liste qu'on lit
  // de travers.
  //
  // **L'interface est en anglais.** Le menu de tri des Albums et des Artistes était en
  // français en V1 — « Artiste A → Z », « Derniers Ajouts » — au milieu d'une application
  // anglaise. Ce n'est pas un écart assumé, c'est une incohérence de V1 qu'on corrige.
  import type { Snippet } from 'svelte';

  interface Props {
    titre: string;
    compte: string;
    /** Les tris possibles, et celui qui est actif. */
    tris?: readonly { id: string; libelle: string; court?: string }[];
    triActif?: string;
    ontrier?: (id: string) => void;
    actions?: Snippet;
  }

  let { titre, compte, tris = [], triActif, ontrier, actions }: Props = $props();

  let ouvert = $state(false);
  const actif = $derived(tris.find((t) => t.id === triActif));
  /** Le sous-titre dit le CRITÈRE, pas le libellé du menu : « sorted by artist » et non
   *  « sorted by artist a → z ». La flèche appartient au menu, où elle montre le sens. */
  const critere = $derived(actif?.court ?? actif?.libelle.replace(/\s*[A-Z] → [A-Z]$/, '').toLowerCase() ?? '');
</script>

<header class="entete">
  <div class="gauche">
    <h1>{titre}</h1>
    <span class="compte">{compte}{#if critere !== ''}{` · sorted by ${critere}`}{/if}</span>
  </div>

  <div class="droite">
    {#if actions}{@render actions()}{/if}

    {#if tris.length > 0}
      <div class="tri">
        <button type="button" class="declencheur" title="Sort" aria-expanded={ouvert} onclick={() => (ouvert = !ouvert)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 6h18" /><path d="M7 12h10" /><path d="M10 18h4" />
          </svg>
          <span>Sort</span>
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
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--sp-base);
  }

  .gauche {
    min-width: 0;
  }

  h1 {
    margin: 0;
    font-family: var(--font-sans);
    font-size: var(--fs-page-title);
    font-weight: 600;
    letter-spacing: -0.02em;
  }

  .compte {
    display: block;
    margin: 6px 0 var(--sp-xl);
    font-family: var(--font-mono);
    font-size: var(--fs-small);
    color: var(--color-text-muted);
    font-variant-numeric: tabular-nums;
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

  /* Le bouton de tri des planches : bordure `color-border-light`, rayon 6, `8px 14px`, et une
     icône de trois traits décroissants plutôt qu'un chevron — elle dit « trier », pas
     « déplier ». */
  .declencheur {
    display: flex;
    align-items: center;
    gap: var(--sp-sm);
    padding: var(--sp-sm) 14px;
    border-radius: 6px;
    border: 1px solid var(--color-border-light);
    background: transparent;
    font-size: var(--fs-body);
    color: var(--color-text-muted);
    transition:
      color var(--transition-fast),
      border-color var(--transition-fast),
      background-color var(--transition-fast);
  }

  .declencheur svg { width: 13px; height: 13px; }

  .declencheur:hover {
    background: var(--glass-lo);
    color: var(--color-text);
    border-color: var(--color-accent);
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
    position: relative;
    width: 100%;
    padding: var(--sp-sm) 14px var(--sp-sm) 30px;
    text-align: left;
    font-size: var(--fs-label);
    color: var(--color-text-muted);
    white-space: nowrap;
    transition:
      color var(--transition-fast),
      background-color var(--transition-fast);
  }

  .choix button:hover {
    background: var(--color-bg-elevated);
    color: var(--color-text);
  }

  /* La coche des planches, posée à gauche. Elle occupe sa gouttière MÊME quand elle est
     absente, donc les libellés ne se décalent pas selon le tri choisi. */
  .choix button.actif {
    color: var(--color-text);
    background: var(--color-bg-active);
  }

  .choix button.actif::before {
    content: '✓';
    position: absolute;
    left: var(--sp-md);
  }
</style>
