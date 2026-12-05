<script lang="ts">
  // Le rail alphabétique des planches `Albums` et `Artists` : une colonne de lettres à droite,
  // qui amène à la première entrée de chaque initiale.
  //
  // **Il n'existait pas, et il manque surtout sur une grande bibliothèque.** 284 albums font
  // une quinzaine d'écrans de défilement ; sans rail, atteindre les T demande de descendre
  // à l'aveugle. C'est la fonction que les planches posent et que rien ne remplaçait.
  //
  // **Seules les initiales PRÉSENTES sont montrées.** Un alphabet complet avec vingt lettres
  // mortes donne un rail où quatre clics sur cinq ne font rien — et on cesse de s'en servir
  // au troisième. Les lettres viennent donc de la liste, pas de l'alphabet.
  interface Props {
    /** Les initiales présentes, dans l'ordre de la liste. */
    lettres: readonly string[];
    onaller: (lettre: string) => void;
  }

  let { lettres, onaller }: Props = $props();
</script>

{#if lettres.length > 1}
  <nav class="rail" aria-label="Jump to letter">
    {#each lettres as l (l)}
      <button type="button" onclick={() => onaller(l)}>{l}</button>
    {/each}
  </nav>
{/if}

<style>
  /* `top: 120px; right: 8px`, mono 9 px, écart de 1 : les mesures des planches. Le rail est
     posé en absolu dans la zone de contenu, donc il ne défile pas avec elle. */
  .rail {
    position: absolute;
    top: 120px;
    right: 8px;
    z-index: 5;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  button {
    font-family: var(--font-mono);
    font-size: 9px;
    letter-spacing: 0.05em;
    line-height: 1.4;
    padding: 0 3px;
    border-radius: 2px;
    color: var(--color-text-muted);
    transition:
      color var(--transition-fast),
      background-color var(--transition-fast);
  }

  button:hover {
    color: var(--color-text);
    background: var(--glass-md);
  }
</style>
