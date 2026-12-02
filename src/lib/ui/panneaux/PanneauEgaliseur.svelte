<script lang="ts">
  // L'égaliseur : huit bandes, un interrupteur, et **rien qui atteigne le son**.
  //
  // ⚠️ **C'est une façade, et l'écran le dit.** Brancher ces curseurs demande de porter les
  // filtres biquad de V1 dans le moteur, c'est-à-dire de modifier la zone audio — ce que la
  // règle de zones interdit pendant un travail d'interface, et pour une bonne raison : un
  // défaut de bit-perfect ne fait échouer aucun test, ça joue un peu moins bien, et l'oreille
  // de Thomas est le seul juge.
  //
  // Un contrôle dessiné doit répondre : les curseurs bougent, ils gardent leur valeur, et le
  // bandeau du haut dit où va cette valeur. Ce qu'on ne fait pas, c'est laisser croire.
  //
  // Les fréquences sont celles de V1. Rappel qui compte pour la plaque bit-perfect : une
  // bande à 0 dB est **bypassée** côté Rust, donc le traitement commence au premier gain qui
  // bouge, pas à l'activation de l'interrupteur.
  import Interrupteur from '../composants/Interrupteur.svelte';
  import Bouton from '../composants/Bouton.svelte';

  const BANDES = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000] as const;

  let actif = $state(false);
  let gains = $state<number[]>(BANDES.map(() => 0));

  const traite = $derived(actif && gains.some((g) => g !== 0));

  function etiquette(hz: number): string {
    return hz >= 1000 ? `${hz / 1000}k` : String(hz);
  }

  function remettreAPlat(): void {
    gains = BANDES.map(() => 0);
  }
</script>

<div class="entete">
  <Interrupteur
    allume={actif}
    libelle="Equalizer"
    avecMot
    onbascule={(v) => (actif = v)}
  />
  <Bouton variante="discret" onclick={remettreAPlat} desactive={gains.every((g) => g === 0)}>Flat</Bouton>
</div>

<!-- Pas un fond rouge, pas une alarme : un fait. Ce bandeau disparaîtra le jour où les
     filtres seront portés dans le moteur. -->
<p class="avis">
  These sliders are not connected to the audio engine yet. Wiring them means touching the
  playback path, which is a separate piece of work.
</p>

<div class="bandes">
  {#each BANDES as hz, i (hz)}
    <label class="bande">
      <input
        type="range"
        min="-12"
        max="12"
        step="0.5"
        value={gains[i]}
        aria-label="{etiquette(hz)} hertz"
        oninput={(e) => {
          const v = Number((e.currentTarget as HTMLInputElement).value);
          gains = gains.map((g, j) => (j === i ? v : g));
        }}
      />
      <span class="db">{(gains[i] ?? 0) > 0 ? '+' : ''}{gains[i]}</span>
      <span class="hz">{etiquette(hz)}</span>
    </label>
  {/each}
</div>

{#if traite}
  <p class="consequence">
    Once wired, this would put a filter in the signal path — and the plate in the player bar
    would stop saying « bit perfect ».
  </p>
{/if}

<style>
  .entete {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--sp-md);
    padding: var(--sp-lg) var(--sp-lg) var(--sp-md);
  }

  .avis {
    margin: 0 var(--sp-lg) var(--sp-base);
    padding: var(--sp-md);
    border-radius: var(--radius-sm);
    background: var(--glass-lo);
    border: 1px solid var(--color-border-light);
    font-size: var(--fs-body);
    line-height: 1.6;
    color: var(--color-text-muted);
  }

  .bandes {
    display: flex;
    justify-content: space-between;
    gap: var(--sp-xs);
    padding: var(--sp-base) var(--sp-lg) var(--sp-lg);
  }

  .bande {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--sp-sm);
  }

  /* Le curseur est vertical : c'est un égaliseur, pas une liste de réglages.
     `writing-mode` et non `appearance: slider-vertical` : la WebView avertit que ce mot-clé
     n'est pas standard et sera retiré. Relevé à la première ouverture du panneau dans la
     console — exactement le genre de chose qu'un rendu réel dit et qu'aucun test ne dira. */
  input[type='range'] {
    writing-mode: vertical-lr;
    direction: rtl;
    width: 6px;
    height: 120px;
    margin: 0;
    background: var(--glass-md);
    border-radius: 3px;
    box-shadow: var(--relief-audio);
  }

  .db,
  .hz {
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    font-variant-numeric: tabular-nums;
    /* Les labels dB et de fréquences de V1 étaient sous le plancher de lisibilité ; la revue
       les a remontés avec les autres. */
    color: var(--color-text-muted);
  }

  .consequence {
    margin: 0 var(--sp-lg) var(--sp-lg);
    font-size: var(--fs-body);
    line-height: 1.6;
    color: var(--color-error-muted);
  }
</style>
