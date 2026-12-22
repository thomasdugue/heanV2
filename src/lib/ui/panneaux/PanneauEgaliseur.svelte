<script lang="ts">
  // L'égaliseur : huit bandes, onze préréglages, et **la courbe atteint le son** depuis le
  // 2026-12-04 (`src-tauri/src/audio/egaliseur.rs`).
  //
  // Le bandeau « not connected to the audio engine » qui vivait ici n'a plus d'objet et a
  // été retiré avec le branchement : un écran qui annonce une limite levée est un écran qui
  // ment, exactement comme celui qui annonce une fonction absente.
  //
  // **Huit bandes et non dix** : ce sont celles de la planche `PanEq`, qui sont aussi celles
  // des onze préréglages de V1 — un tableau de dix valeurs pour huit curseurs ne se poserait
  // nulle part. Elles sont vérifiées côté Rust (`les_bandes_sont_celles_du_panneau`).
  //
  // Rappel qui compte pour la plaque bit-perfect : une bande à 0 dB est **bypassée** côté
  // Rust, donc le traitement commence au premier gain qui bouge, pas à l'activation de
  // l'interrupteur. C'est pourquoi `traite` exige les deux.
  import BoutonMono from '../composants/BoutonMono.svelte';
  import CourbeEgaliseur from './CourbeEgaliseur.svelte';
  import Interrupteur from '../composants/Interrupteur.svelte';
  import { reglerLEgaliseur } from '../../etat/lecture.svelte';
  import { changerUnePreference, preferences } from '../../etat/preferences.svelte';

  const BANDES = [32, 64, 250, 1000, 2000, 4000, 8000, 16000] as const;

  /** Les onze préréglages de V1, dans son ordre. `Flat` est le premier et remet tout à plat. */
  const PRESETS: readonly { nom: string; gains: readonly number[] }[] = [
    { nom: 'Flat', gains: [0, 0, 0, 0, 0, 0, 0, 0] },
    { nom: 'Bass Boost', gains: [6, 5, 3, 0, 0, 0, 0, 0] },
    { nom: 'Treble Boost', gains: [0, 0, 0, 0, 1, 3, 5, 6] },
    { nom: 'Loudness', gains: [4, 3, 0, -1, -1, 0, 3, 4] },
    { nom: 'Vocal', gains: [-2, -1, 0, 3, 4, 2, 0, -1] },
    { nom: 'Rock', gains: [4, 3, 1, 0, -1, 1, 3, 4] },
    { nom: 'Jazz', gains: [3, 2, 0, 1, -1, -1, 1, 3] },
    { nom: 'Classical', gains: [0, 0, 0, 0, 0, -1, -2, -3] },
    { nom: 'Electronic', gains: [5, 4, 1, 0, 0, 1, 3, 5] },
    { nom: 'Hip-Hop', gains: [5, 4, 2, 0, -1, 1, 0, 2] },
    { nom: 'Late Night', gains: [3, 2, 0, -2, -2, 0, 1, 2] },
  ];

  // Repris des préférences : une courbe qu'on refait à chaque lancement n'est pas un réglage.
  let actif = $state(preferences().egaliseurActif);
  let gains = $state<number[]>([...preferences().egaliseurGains]);
  let listeOuverte = $state(false);

  const traite = $derived(actif && gains.some((g) => g !== 0));

  // Un seul endroit qui pousse vers le moteur et qui garde — y compris quand le curseur est
  // tiré, parce que `CourbeEgaliseur` lie `gains` dans les deux sens et n'appelle personne.
  //
  // **Les deux moitiés n'ont pas la même urgence**, et les confondre faisait accrocher le
  // geste. L'ordre vers le moteur est un envoi d'atomiques : le tirer à chaque demi-décibel
  // ne coûte rien, et c'est ce qui fait que la courbe s'entend pendant qu'on la tire plutôt
  // qu'au relâchement. La garde, elle, est un `JSON.stringify` suivi d'une écriture
  // `localStorage` SYNCHRONE : la tenir au même rythme, c'était deux sérialisations par
  // mousemove sur le fil qui dessine. On la retarde donc d'un quart de seconde, remis à zéro
  // à chaque mouvement — personne ne relit ce réglage avant le prochain lancement, donc le
  // seul moment où il doit être écrit est quand la courbe s'arrête de bouger. Pas de
  // nettoyage au démontage : le dernier compte à rebours doit aboutir même si on ferme le
  // panneau juste après avoir lâché le point.
  let attente: ReturnType<typeof setTimeout> | undefined;
  const DELAI_DE_GARDE = 250;

  $effect(() => {
    const courbe = [...gains];
    const allume = actif;
    void reglerLEgaliseur(allume, courbe);
    clearTimeout(attente);
    attente = setTimeout(() => {
      changerUnePreference('egaliseurActif', allume);
      changerUnePreference('egaliseurGains', courbe);
    }, DELAI_DE_GARDE);
  });

  /** Le préréglage courant, ou « Custom » dès qu'un point bouge. Comparé valeur par valeur :
   *  c'est ce qui fait repasser à « Custom » au premier demi-décibel. */
  const preset = $derived(
    PRESETS.find((p) => p.gains.every((g, i) => g === gains[i]))?.nom ?? 'Custom',
  );

  function choisir(p: (typeof PRESETS)[number]): void {
    gains = [...p.gains];
    listeOuverte = false;
  }
</script>

<div class="entete">
  <Interrupteur allume={actif} libelle="Equalizer" avecMot onbascule={(v) => (actif = v)} />
</div>

<div class="rangee">
  <div class="choix">
    <button
      type="button"
      class="bouton"
      aria-haspopup="listbox"
      aria-expanded={listeOuverte}
      onclick={() => (listeOuverte = !listeOuverte)}
    >
      <span>{preset}</span>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>
    {#if listeOuverte}
      <div class="liste" role="listbox" aria-label="Presets">
        {#each PRESETS as p (p.nom)}
          <button
            type="button"
            role="option"
            aria-selected={preset === p.nom}
            class:actif={preset === p.nom}
            onclick={() => choisir(p)}
          >
            {p.nom}
          </button>
        {/each}
      </div>
    {/if}
  </div>

  <BoutonMono onclick={() => (gains = BANDES.map(() => 0))}>Reset</BoutonMono>
</div>

<CourbeEgaliseur bind:gains {actif} bandes={BANDES} />

<p class="mode-emploi">
  Drag a point to change its band. Eight bands, −12 to +12 dB, in half-steps — the preset
  becomes Custom as soon as you move one.
</p>

<!-- Pas un fond rouge, pas une alarme : un fait, et il est maintenant vrai au présent. -->
{#if traite}
  <p class="consequence">
    A filter is in the signal path — the plate in the player bar no longer says « bit perfect ».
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

  .rangee {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--sp-sm);
    padding: 0 var(--sp-lg) var(--sp-base);
  }

  .choix {
    position: relative;
  }

  .bouton {
    display: flex;
    align-items: center;
    gap: var(--sp-sm);
    padding: var(--sp-sm) var(--sp-md);
    border-radius: 6px;
    border: 1px solid var(--color-border-light);
    font-size: var(--fs-body);
    color: var(--color-text-muted);
    transition:
      color var(--transition-fast),
      border-color var(--transition-fast),
      background-color var(--transition-fast);
  }

  .bouton svg { width: 13px; height: 13px; }

  .bouton:hover {
    color: var(--color-text);
    border-color: var(--color-accent);
    background: var(--glass-lo);
  }

  .liste {
    position: absolute;
    left: 0;
    top: calc(100% + 4px);
    z-index: 40;
    min-width: 170px;
    max-height: 260px;
    overflow-y: auto;
    padding: var(--sp-xs) 0;
    background: var(--color-bg-surface);
    border: 1px solid var(--color-border-light);
    border-radius: 6px;
    box-shadow: var(--shadow-menu);
  }

  .liste button {
    position: relative;
    width: 100%;
    padding: var(--sp-sm) 14px var(--sp-sm) 30px;
    text-align: left;
    font-size: var(--fs-label);
    color: var(--color-text-muted);
    white-space: nowrap;
  }

  .liste button:hover {
    background: var(--color-bg-elevated);
    color: var(--color-text);
  }

  .liste button.actif {
    background: var(--color-bg-active);
    color: var(--color-text);
  }

  .liste button.actif::before {
    content: '✓';
    position: absolute;
    left: var(--sp-md);
  }

  .mode-emploi {
    margin: var(--sp-base) var(--sp-lg);
    font-size: var(--fs-small);
    line-height: 1.5;
    color: var(--color-text-muted);
  }

  .consequence {
    margin: 0 var(--sp-lg) var(--sp-lg);
    font-size: var(--fs-body);
    line-height: 1.6;
    color: var(--color-error-muted);
  }
</style>
