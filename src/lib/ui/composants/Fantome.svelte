<script lang="ts">
  // L'étiquette qui suit le curseur pendant un glissement.
  //
  // Elle existe pour une raison précise : le glissement est manuel (PLAT-4), donc le navigateur
  // ne dessine AUCUN retour visuel — ni image fantôme, ni curseur « copier ». Sans cette
  // étiquette, on tient quelque chose d'invisible, et l'on ne sait ni qu'on glisse ni quoi.
  //
  // `pointer-events: none` est obligatoire : posée sous le curseur, elle intercepterait les
  // `mouseenter` des cibles, et plus rien ne serait survolable.
  import { glissement } from '../glisser.svelte';
  import { compte } from '../affichage';

  const ou = $derived(glissement());
  const quoi = $derived.by(() => {
    const g = ou;
    if (!g) return '';
    const premiere = g.pistes[0];
    return g.pistes.length === 1 ? (premiere?.titre ?? '') : compte(g.pistes.length, 'track');
  });
</script>

{#if ou}
  <!-- 14 px à droite et en bas du curseur : collée, elle passe sous la pointe de la flèche. -->
  <div class="fantome" style:left="{ou.x + 14}px" style:top="{ou.y + 14}px">{quoi}</div>
{/if}

<style>
  .fantome {
    position: fixed;
    /* 300 : au-dessus du menu contextuel (200) et des modales (100) — rien ne doit
       recouvrir ce qu'on tient. Les trois valeurs sont écrites en clair dans leurs
       composants respectifs ; il n'y a pas de jeton d'empilement dans le système. */
    z-index: 300;
    max-width: 240px;
    padding: 5px var(--sp-md);
    border-radius: var(--radius-md);
    border: 1px solid var(--glass-border);
    background: var(--color-bg-elevated);
    box-shadow: 0 10px 28px var(--fond-plaque);
    color: var(--color-text);
    font-size: var(--fs-small);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    pointer-events: none;
  }

  /* Pendant le geste, plus de sélection de texte et le curseur dit qu'on tient quelque chose.
     C'est global parce que le geste, lui, est suivi sur la fenêtre. */
  :global(body.en-glissement) {
    user-select: none;
    cursor: grabbing;
  }
</style>
