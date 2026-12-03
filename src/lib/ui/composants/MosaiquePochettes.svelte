<script lang="ts">
  // La vignette d'une playlist : une pochette, deux côte à côte, ou une mosaïque 2×2.
  //
  // **La déduplication se fait sur la CLÉ D'ALBUM**, celle que le backend a produite — jamais
  // sur un nom normalisé ici. Deux raisons, et la première est une règle : INV-01 veut une
  // seule normalisation dans tout le projet, et elle est en Rust ; un test d'architecture
  // refuse un `.normalize()` côté frontend, et il a eu raison de m'arrêter. La seconde est que
  // cette clé est exactement ce qu'il faut — elle ignore l'artiste, donc les variations
  // « feat. » ne créent pas de faux doublons et la même pochette n'apparaît pas quatre fois.
  // C'est le défaut W003, et il se présente exactement ici.
  //
  // ⚠️ **Positionnement absolu, jamais CSS Grid** (INV-13). Dans une grille de 28×28 px, une
  // cellule vide résout `height: 100%` contre le conteneur et non contre son aire : bug
  // WebKit, corrigé quatre fois en V1 avant d'abandonner Grid. La même grille en 96×96 ne
  // pose aucun problème — ce qui est exactement ce qui rend le défaut si long à retrouver.
  import Pochette from './Pochette.svelte';
  import { indexParChemin } from '../../library/etat.svelte';
  import { albumsDeLaMosaique, casesDeLaMosaique } from '../mosaique';

  interface Props {
    chemins: readonly string[];
    taille?: number;
  }

  let { chemins, taille = 28 }: Props = $props();

  const albums = $derived(albumsDeLaMosaique(chemins, indexParChemin()));
  const cases = $derived(casesDeLaMosaique(albums));
  const moitie = $derived(`calc(50% - 0.5px)`);
</script>

<div class="mosaique" style:--m-taille="{taille}px" data-n={cases.length}>
  {#if cases.length === 0}
    <span class="vide" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" />
      </svg>
    </span>
  {:else if cases.length === 1}
    <Pochette cle={cases[0]!.cle} genre="album" chemins={cases[0]!.chemins} {taille} nom={cases[0]!.nom} rayon="var(--radius-sm)" />
  {:else}
    {#each cases as c, i (c.cle + i)}
      <span
        class="case"
        style:left={cases.length === 2 ? (i === 0 ? '0' : moitie) : i % 2 === 0 ? '0' : moitie}
        style:top={cases.length === 2 ? '0' : i < 2 ? '0' : moitie}
        style:width={moitie}
        style:height={cases.length === 2 ? '100%' : moitie}
      >
        <Pochette
          cle={c.cle}
          genre="album"
          chemins={c.chemins}
          taille={cases.length === 2 ? Math.floor(taille / 2) : Math.floor(taille / 2)}
          nom={c.nom}
          rayon="0"
        />
      </span>
    {/each}
  {/if}
</div>

<style>
  .mosaique {
    position: relative;
    width: var(--m-taille, 28px);
    height: var(--m-taille, 28px);
    flex: 0 0 auto;
    border-radius: var(--radius-sm);
    overflow: hidden;
    background: var(--color-bg-lighter);
  }

  .case {
    position: absolute;
    overflow: hidden;
  }

  .vide {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--color-text-faint);
  }

  .vide svg {
    width: 55%;
    height: 55%;
  }
</style>
