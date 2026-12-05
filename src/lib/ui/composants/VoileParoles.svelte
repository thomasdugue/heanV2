<script lang="ts">
  // Les paroles par-dessus le plein écran, telles que la planche `Plein` les pose.
  //
  // Elles vivent à part pour la raison de taille habituelle — le plein écran franchissait les
  // 400 lignes que `./check` refuse — et la frontière tient : le plein écran décide QUAND on
  // les montre, ce composant-ci sait ce qu'un texte de paroles est.
  //
  // **Trois états, trois phrases.** `undefined` veut dire « on cherche encore », `null` et le
  // vide veulent dire « il n'y en a pas ». Les confondre afficherait « aucune parole » pendant
  // la lecture du fichier, sur une piste qui en a — un écran qui ment le temps d'un aller-retour.
  interface Props {
    /** `undefined` = pas encore lues. `null` ou vide = il n'y en a pas. */
    paroles: string | null | undefined;
  }

  let { paroles }: Props = $props();

  /** Les lignes vides sont retirées : un `.lrc` en compte beaucoup, et un trou dans une
   *  colonne centrée se lit comme une fin de texte. */
  const lignes = $derived(
    (paroles ?? '').split(/\r?\n/).map((l) => l.trim()).filter((l) => l !== ''),
  );
</script>

<div class="voile">
  <div class="lignes">
    {#if paroles === undefined}
      <p class="attente">Looking for lyrics…</p>
    {:else if lignes.length === 0}
      <p class="attente">No lyrics for this track.</p>
    {:else}
      {#each lignes as l, i (i)}
        <span>{l}</span>
      {/each}
    {/if}
  </div>
</div>

<style>
  /* Les paroles recouvrent tout, verre compris : c'est le seul moment où l'on regarde le
     texte plutôt que la pochette. */
  .voile {
    position: absolute;
    inset: 0;
    z-index: 3;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--surface-modale);
    backdrop-filter: blur(24px);
  }

  .lignes {
    max-width: 720px;
    max-height: 80%;
    overflow-y: auto;
    padding: 0 var(--sp-3xl);
    text-align: center;
    display: flex;
    flex-direction: column;
    gap: 18px;
    font-size: var(--fs-heading);
    line-height: 1.4;
    color: var(--color-text-muted);
  }

  .attente {
    margin: 0;
    font-size: var(--fs-subheading);
    color: var(--color-text-muted);
  }
</style>
