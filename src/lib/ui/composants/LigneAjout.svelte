<script lang="ts">
  // « Will add //nas.local/Music/FLAC 24-bit » — ce qui sera ajouté, et non où l'on se trouve.
  //
  // **C'est l'écart 17, et il corrige une ambiguïté mesurée.** V1 n'affichait qu'une ligne de
  // chemin, et elle montrait l'EMPLACEMENT parcouru (`updateBrowsePath`), tandis que le
  // bouton « Add this folder » ajoutait le dossier SÉLECTIONNÉ. Les deux diffèrent dès qu'on
  // clique un sous-dossier sans y descendre : on pouvait être dans `/Music`, avoir choisi
  // `/Music/FLAC 24-bit`, et lire une ligne qui annonçait `/Music`. Se tromper de source
  // réseau coûte un scan complet — 36 min mesurées le 2026-11-25 sur 3 116 pistes.
  //
  // **La coche est en `--color-green` et non en `--color-success`.** Le second vaut `#fff`
  // dans les tokens de V1 — un « succès » blanc, c'est-à-dire pas une couleur de statut du
  // tout. Le vert est l'une des deux seules couleurs que le système permet hors erreur, et
  // elle ne décore pas ici : elle dit que la cible est résolue, par opposition à la ligne
  // grise du dessus qui ne fait que situer.
  interface Props {
    /** Le chemin complet, tel qu'il sera enregistré. */
    chemin: string;
  }

  let { chemin }: Props = $props();
</script>

<p class="ligne">
  <span class="coche" aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  </span>
  <span class="mot">Will add</span>
  <span class="cible" data-selectable>{chemin}</span>
</p>

<style>
  .ligne {
    margin: 0;
    display: flex;
    align-items: baseline;
    gap: var(--sp-sm);
    font-size: var(--fs-small);
    color: var(--color-text-muted);
  }

  .coche {
    align-self: center;
    display: flex;
    color: var(--color-green);
  }

  .coche svg {
    width: 13px;
    height: 13px;
  }

  .mot {
    flex: 0 0 auto;
  }

  .cible {
    font-family: var(--font-mono);
    color: var(--color-text);
    word-break: break-all;
  }
</style>
