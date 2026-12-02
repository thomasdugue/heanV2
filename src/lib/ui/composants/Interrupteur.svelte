<script lang="ts">
  // Un interrupteur : 36 × 20 px, pastille de 14, course de 16.
  //
  // **Le balisage n'est pas négociable.** `<button role="switch" aria-checked>`, la pastille
  // décorative. Les interrupteurs des Réglages de V1 étaient des `<span aria-hidden="true">` :
  // la bonne géométrie, la bonne couleur, et rien derrière. La tabulation les sautait, un
  // lecteur d'écran n'annonçait rien, et ils avaient l'air de marcher.
  //
  // **Cinq choses bougent ensemble** : la bordure du rail, la couleur de la pastille, sa
  // translation, `aria-checked`, et le mot quand il y en a un. Si l'une est oubliée,
  // l'interrupteur ment à l'œil ou à la tabulation.

  interface Props {
    allume: boolean;
    libelle: string;
    /** Le mot à droite — `Enabled` / `Disabled`. Réservé au seul interrupteur qui n'a pas
     *  de libellé à sa gauche pour le porter : celui de l'égaliseur. */
    avecMot?: boolean;
    desactive?: boolean;
    onbascule?: (nouvel: boolean) => void;
  }

  let { allume, libelle, avecMot = false, desactive = false, onbascule }: Props = $props();
</script>

<span class="rangee">
  <button
    type="button"
    role="switch"
    aria-checked={allume}
    aria-label={libelle}
    class="rail"
    disabled={desactive}
    onclick={() => onbascule?.(!allume)}
  >
    <span class="pastille" aria-hidden="true"></span>
  </button>
  {#if avecMot}
    <span class="mot">{allume ? 'Enabled' : 'Disabled'}</span>
  {/if}
</span>

<style>
  .rangee {
    display: inline-flex;
    align-items: center;
    gap: var(--sp-md);
  }

  .rail {
    width: 36px;
    height: 20px;
    border-radius: 10px;
    background: var(--color-bg-light);
    border: 1px solid var(--color-border-light);
    position: relative;
    flex: 0 0 auto;
    transition:
      background-color var(--transition-slow),
      border-color var(--transition-slow);
  }

  .rail[aria-checked='true'] {
    background: var(--color-bg-surface);
    border-color: var(--color-text-faint);
  }

  .rail:disabled {
    opacity: 0.4;
    cursor: default;
  }

  .pastille {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--color-text-muted);
    transition:
      transform var(--transition-slow) var(--ease-smooth),
      background-color var(--transition-slow);
  }

  /* L'état allumé se lit au BLANC de la pastille, pas à la couleur du rail : entre les deux
     fonds il n'y a que deux crans de gris, ce qui ne suffirait pas seul. C'est le choix de
     V1, et il est bon — un interrupteur coloré serait la seule couleur de l'application. */
  .rail[aria-checked='true'] .pastille {
    background: var(--color-accent);
    transform: translateX(16px);
  }

  .mot {
    font-size: var(--fs-body);
    color: var(--color-text-muted);
  }
</style>
