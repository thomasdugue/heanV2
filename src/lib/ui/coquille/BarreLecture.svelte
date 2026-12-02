<script lang="ts">
  // La barre de lecture : 92 px, en verre à 0,82, posée AU-DESSUS du contenu qui défile.
  //
  // « Le verre dépoli n'existe que sur une surface qui en recouvre une autre » : une barre
  // posée à côté du contenu ne floute rien, elle délave. Celle-ci flotte, donc ses valeurs de
  // verre disent la vérité.
  //
  // Elle porte, de gauche à droite : ce qui joue, les commandes, et ce que la machine mesure.
  // La plaque bit-perfect est à droite parce que c'est la colonne de la mesure — et c'est le
  // seul endroit où l'information est complète.
  import ControlesTransport from './ControlesTransport.svelte';
  import PlaqueBitPerfect from '../composants/PlaqueBitPerfect.svelte';
  import Pochette from '../composants/Pochette.svelte';
  import { PANNEAUX } from '../icones';
  import { basculerLePanneau, panneauOuvert, type Panneau } from '../../etat/panneau.svelte';
  import type { EtatLecture, Track } from '../../../ipc/client';

  interface Props {
    etat: EtatLecture;
    piste: Track | null;
    aleatoire: boolean;
    repetition: 'aucune' | 'liste' | 'piste';
    onjouerPause: () => void;
    onprecedent: () => void;
    onsuivant: () => void;
    onviser: (ms: number) => void;
    onvolume: (v: number) => void;
    onaleatoire: () => void;
    onrepetition: () => void;
    onpleinEcran: () => void;
  }

  let {
    etat,
    piste,
    aleatoire,
    repetition,
    onjouerPause,
    onprecedent,
    onsuivant,
    onviser,
    onvolume,
    onaleatoire,
    onrepetition,
    onpleinEcran,
  }: Props = $props();

  const ouvert = $derived(panneauOuvert());

  const BOUTONS: readonly { id: Panneau; libelle: string }[] = [
    { id: 'file', libelle: 'Queue' },
    { id: 'paroles', libelle: 'Lyrics' },
    { id: 'reglages', libelle: 'Settings' },
  ];
</script>

<footer class="barre">
  <div class="quoi">
    {#if piste}
      <button type="button" class="vignette" aria-label="Full screen" title="Full screen" onclick={onpleinEcran}>
        <Pochette cle={piste.path} genre="piste" taille={56} nom={piste.album} rayon="var(--radius-sm)" />
      </button>
      <span class="textes">
        <span class="titre">{piste.titre}</span>
        <span class="artiste">{piste.artiste}</span>
      </span>
    {:else}
      <span class="textes">
        <span class="titre rien">Nothing playing</span>
        <span class="artiste">Pick a track to start</span>
      </span>
    {/if}
  </div>

  <ControlesTransport
    enLecture={etat.en_lecture}
    enPause={etat.en_pause}
    positionMs={etat.position_ms}
    dureeMs={etat.duree_ms}
    {aleatoire}
    {repetition}
    {onjouerPause}
    {onprecedent}
    {onsuivant}
    {onviser}
    {onaleatoire}
    {onrepetition}
  />

  <div class="mesure">
    {#if etat.en_lecture}
      <PlaqueBitPerfect
        sourceHz={etat.source_hz}
        sourceBits={etat.source_bits}
        sortieHz={etat.sortie_hz}
        bitPerfect={etat.bit_perfect}
        onouvrir={() => basculerLePanneau('egaliseur')}
      />
    {/if}

    <span class="volume">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M11 5 6 9H3v6h3l5 4z" /><path d="M16 9a3.5 3.5 0 0 1 0 6" />
      </svg>
      <input
        type="range"
        min="0"
        max="100"
        value={Math.round((etat.volume ?? 1) * 100)}
        aria-label="Volume"
        oninput={(e) => onvolume(Number((e.currentTarget as HTMLInputElement).value) / 100)}
      />
    </span>

    <span class="panneaux">
      {#each BOUTONS as b (b.id)}
        <button
          type="button"
          class="pan"
          class:actif={ouvert === b.id}
          aria-label={b.libelle}
          aria-pressed={ouvert === b.id}
          title={b.libelle}
          onclick={() => basculerLePanneau(b.id)}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d={PANNEAUX[b.id]} />
          </svg>
        </button>
      {/each}
    </span>
  </div>
</footer>

<style>
  .barre {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: var(--l-player);
    z-index: 20;
    display: grid;
    grid-template-columns: minmax(200px, 1fr) auto minmax(200px, 1fr);
    align-items: center;
    gap: var(--sp-lg);
    padding: 0 var(--sp-lg);
    background: var(--surface-player);
    backdrop-filter: blur(24px) saturate(1.3);
    border-top: 1px solid var(--glass-border);
    box-shadow: var(--shadow-inset);
  }

  .quoi {
    display: flex;
    align-items: center;
    gap: var(--sp-md);
    min-width: 0;
  }

  .vignette {
    border-radius: var(--radius-sm);
    overflow: hidden;
    flex: 0 0 auto;
    transition: transform var(--transition-fast);
  }

  .vignette:hover {
    transform: scale(1.04);
  }

  .textes {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .titre {
    font-size: var(--fs-label);
    font-weight: 500;
    color: var(--color-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .titre.rien {
    color: var(--color-text-muted);
    font-weight: 400;
  }

  .artiste {
    font-size: var(--fs-body);
    color: var(--color-text-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .mesure {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: var(--sp-base);
    min-width: 0;
  }

  .volume {
    display: flex;
    align-items: center;
    gap: var(--sp-sm);
    color: var(--color-text-muted);
  }

  .volume svg { width: 16px; height: 16px; flex: 0 0 auto; }

  .volume input[type='range'] {
    width: 72px;
    height: 4px;
    margin: 0;
    appearance: none;
    border-radius: 2px;
    background: var(--glass-md);
    box-shadow: var(--relief-audio);
  }

  .volume input[type='range']::-webkit-slider-thumb {
    appearance: none;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--color-accent);
  }

  .panneaux {
    display: flex;
    align-items: center;
    gap: var(--sp-xs);
  }

  .pan {
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-sm);
    color: var(--color-text-muted);
    transition:
      background-color var(--transition-fast),
      color var(--transition-fast);
  }

  .pan svg { width: 16px; height: 16px; }

  .pan:hover {
    background: var(--glass-md);
    color: var(--color-text);
  }

  /* Le bouton qui ouvre se lit comme actif : blanc sur `glass-hi` tant que son panneau est
     ouvert. C'est la règle « un état se lit sans la souris ». */
  .pan.actif {
    background: var(--glass-hi);
    color: var(--color-accent);
  }
</style>
