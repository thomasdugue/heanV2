<script lang="ts">
  // La colonne de détails des planches `Album` et `Artiste` : deux sections de paires
  // « libellé / valeur », sur une surface en verre.
  //
  // **Elle n'existait pas, et c'est elle qui rend la page d'album utile à qui achète un DAC.**
  // Savoir qu'un disque est en 24/192 ne suffit pas : on veut voir si les douze pistes le
  // sont, quel codec, quel débit. La planche pose « Album » puis « Files », et c'est cette
  // seconde liste qui répond.
  //
  // **Une valeur absente ne devient PAS un tiret.** Elle retire sa ligne : une fiche de douze
  // lignes dont huit disent « — » est une fiche qu'on arrête de lire. C'est à l'appelant de
  // ne pas passer ce qu'il ne sait pas.
  interface Section {
    titre: string;
    paires: readonly { cle: string; valeur: string }[];
  }

  interface Props {
    sections: readonly Section[];
  }

  let { sections }: Props = $props();
</script>

<aside class="fiche" aria-label="Details">
  {#each sections as s, i (s.titre)}
    {#if s.paires.length > 0}
      <span class="legende" class:suivante={i > 0}>{s.titre}</span>
      {#each s.paires as p (p.cle)}
        <div class="paire">
          <span class="cle">{p.cle}</span>
          <span class="valeur" data-selectable>{p.valeur}</span>
        </div>
      {/each}
    {/if}
  {/each}
</aside>

<style>
  /* `flex: 1 1 260px`, rembourrage 20, rayon 8 : les mesures des planches. Le fond est le
     verre le plus marqué de la page — la fiche doit se détacher du bandeau coloré. */
  .fiche {
    flex: 1 1 260px;
    min-width: 0;
    box-sizing: border-box;
    padding: var(--sp-lg);
    background: var(--glass-hi);
    border: 1px solid var(--glass-border);
    border-radius: var(--radius-md);
  }

  .legende {
    display: block;
    margin-bottom: 14px;
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  .legende.suivante {
    margin-top: 22px;
  }

  .paire {
    display: flex;
    justify-content: space-between;
    gap: var(--sp-md);
    padding: 7px 0;
    border-bottom: 1px solid var(--glass-xs);
  }

  .cle {
    flex: 0 0 auto;
    font-size: var(--fs-small);
    color: var(--color-text-muted);
  }

  .valeur {
    min-width: 0;
    font-size: var(--fs-small);
    color: var(--color-text);
    text-align: right;
    overflow-wrap: anywhere;
  }
</style>
