<script lang="ts">
  // Lyrics : le seul écran dont la fonction est de LIRE DU TEXTE.
  //
  // **Le plancher de lisibilité vaut surtout ici.** Les lignes non chantées de V1 étaient en
  // `#444` — 1,9:1, le pire contraste de toute l'application, sur l'écran fait pour lire.
  // Un gris sous le seuil ne devient pas acceptable parce que l'élément est « secondaire » :
  // une ligne pas encore chantée est du texte qu'on lit à l'avance.
  //
  // Les paroles viennent des TAGS du fichier, et de nulle part ailleurs — aucun appel réseau
  // n'est fait. Le pourquoi est dans `src-tauri/src/library/paroles.rs`.
  import EtatVide from '../composants/EtatVide.svelte';

  interface Props {
    /** `undefined` pendant la lecture du fichier, `null` quand il n'en porte pas. */
    paroles: string | null | undefined;
    titre: string;
  }

  let { paroles, titre }: Props = $props();

  const lignes = $derived(paroles ? paroles.split('\n') : []);
</script>

{#if paroles === undefined}
  <p class="attente">Reading tags…</p>
{:else if paroles === null}
  <EtatVide
    titre="No lyrics in this file"
    cause="Hean reads lyrics written in the file's own tags. Nothing is fetched from the internet — « {titre} » simply doesn't carry any."
  />
{:else}
  <div class="texte" data-selectable>
    {#each lignes as ligne, i (i)}
      {#if ligne.trim() === ''}
        <span class="saut"></span>
      {:else}
        <p>{ligne}</p>
      {/if}
    {/each}
  </div>
{/if}

<style>
  .attente {
    margin: 0;
    padding: var(--sp-lg);
    font-size: var(--fs-body);
    color: var(--color-text-muted);
  }

  .texte {
    padding: var(--sp-lg);
    display: flex;
    flex-direction: column;
  }

  p {
    margin: 0;
    font-size: var(--fs-subheading);
    /* 1,8 d'interligne : c'est du texte suivi, pas une liste de données. */
    line-height: 1.8;
    /* `color-text-muted` au minimum, et ici on va plus haut : rien ne justifie de rendre
       difficile à lire le texte que l'écran existe pour lire. */
    color: var(--color-accent-hover);
  }

  .saut {
    height: var(--sp-base);
  }
</style>
