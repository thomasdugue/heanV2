<script lang="ts">
  // La barre de lecture, **à la grille de la planche `Main`** : `auto 220px 1fr auto`.
  //
  // « Le verre dépoli n'existe que sur une surface qui en recouvre une autre » : une barre
  // posée à côté du contenu ne floute rien, elle délave. Celle-ci flotte, donc ses valeurs de
  // verre disent la vérité.
  //
  // Ce qui a changé le 2026-12-02 : la planche donne une largeur FIXE de 220 px à ce qui joue,
  // et `1fr` aux commandes. La version d'avant partageait la barre en trois tiers, donc la
  // rangée de transport se décentrait dès qu'un titre était long. La pochette passe à 60 px,
  // les boutons de paroles et de file descendent à côté du temps écoulé, et le choix de la
  // sortie audio apparaît — il n'existait que dans les réglages.
  import ControlesTransport from './ControlesTransport.svelte';
  import PlaqueBitPerfect from '../composants/PlaqueBitPerfect.svelte';
  import Pochette from '../composants/Pochette.svelte';
  import SortieAudio from './SortieAudio.svelte';
  import { PANNEAUX } from '../icones';
  import { basculerLePanneau, panneauOuvert, type Panneau } from '../../etat/panneau.svelte';
  import { aller } from '../../etat/vue.svelte';
  import { gestes } from '../gestes';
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
    onperipherique: (id: number) => void;
    onexclusif: (actif: boolean) => void;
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
    onperipherique,
    onexclusif,
  }: Props = $props();

  const ouvert = $derived(panneauOuvert());
  let sortieOuverte = $state(false);

  /** Les deux boutons que la planche pose à gauche du temps. Les réglages restent dans la
   *  barre : la planche les met dans l'en-tête de l'accueil, mais l'accueil n'est pas toujours
   *  à l'écran — et c'est exactement le cul-de-sac qu'on vient de corriger. */
  // Trois boutons, comme la planche `Main` les dessine. L'égaliseur n'en fait PAS partie :
  // sa porte est dans le menu de sortie audio, là où V1 la posait (décidé par Thomas le
  // 2026-12-04, après qu'un quatrième bouton y a été essayé puis retiré). Le raisonnement
  // tient : on ouvre ce menu pour décider ce qui sort — périphérique, mode exclusif,
  // égaliseur sont la même décision.
  const BOUTONS: readonly { id: Panneau; libelle: string }[] = [
    { id: 'paroles', libelle: 'Lyrics' },
    { id: 'file', libelle: 'Queue' },
    { id: 'reglages', libelle: 'Settings' },
  ];
</script>

<footer class="barre">
  {#if piste}
    <!-- V1 posait le menu de piste sur la pochette du lecteur : c'est le seul endroit où la
         piste en cours est atteignable quand elle n'est plus visible dans aucune liste. -->
    <button
      type="button"
      class="vignette"
      aria-label="Full screen"
      title="Full screen"
      onclick={onpleinEcran}
      oncontextmenu={(e) => {
        e.preventDefault();
        if (piste) gestes.ouvrirLeMenu({ genre: 'piste', pistes: [piste] }, e);
      }}
    >
      <Pochette cle={piste.path} genre="piste" taille={60} nom={piste.album} rayon="var(--radius-md)" />
    </button>
  {:else}
    <span class="vignette vide" aria-hidden="true"></span>
  {/if}

  <!-- Le menu vit aussi sur le titre : la pochette seule ne suffit pas, c'est le nom que
       l'on vise. Les deux ouvrent le même menu de piste. -->
  <div
    class="quoi"
    role="presentation"
    oncontextmenu={(e) => {
      if (!piste) return;
      e.preventDefault();
      gestes.ouvrirLeMenu({ genre: 'piste', pistes: [piste] }, e);
    }}
  >
    {#if piste}
      <span class="titre">{piste.titre}</span>
      <button
        type="button"
        class="artiste"
        title="Go to artist"
        onclick={() => aller({ nom: 'artiste', artiste: piste.album_artiste?.trim() || piste.artiste })}
      >
        {piste.artiste}
      </button>
    {:else}
      <span class="titre rien">Nothing playing</span>
      <span class="artiste">Pick a track to start</span>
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
  >
    {#snippet avant()}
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
    {/snippet}
  </ControlesTransport>

  <div class="mesure">
    {#if etat.en_lecture && etat.source_hz > 0}
      <PlaqueBitPerfect
        variante="barre"
        sourceHz={etat.source_hz}
        sourceBits={etat.source_bits}
        sortieHz={etat.sortie_hz}
        bitPerfect={etat.bit_perfect}
        sansReechantillonnage={etat.sans_reechantillonnage}
        traitement={etat.traitement}
        onouvrir={() => basculerLePanneau('egaliseur')}
      />
    {:else}
      <!-- La place est GARDÉE : sans elle, la rangée du volume remonte dès que la lecture
           s'arrête, et toute la colonne de droite saute de vingt pixels. -->
      <span class="place" aria-hidden="true"></span>
    {/if}

    <div class="volume">
      <button type="button" class="pan" aria-label="Volume" title="Volume">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M11 5 6 9H3v6h3l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M18.5 5.5a9 9 0 0 1 0 13" />
        </svg>
      </button>
      <input
        type="range"
        min="0"
        max="100"
        value={Math.round((etat.volume ?? 1) * 100)}
        aria-label="Volume"
        oninput={(e) => onvolume(Number((e.currentTarget as HTMLInputElement).value) / 100)}
      />
      <button
        type="button"
        class="pan"
        class:actif={sortieOuverte}
        aria-label="Audio output"
        aria-expanded={sortieOuverte}
        title="Audio output"
        onclick={() => (sortieOuverte = !sortieOuverte)}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="5" y="2" width="14" height="20" rx="2" /><circle cx="12" cy="15" r="4" /><circle cx="12" cy="6.5" r="1" />
        </svg>
      </button>
    </div>
  </div>

  {#if sortieOuverte}
    <SortieAudio
      {etat}
      {onperipherique}
      {onexclusif}
      onegaliseur={() => {
        sortieOuverte = false;
        basculerLePanneau('egaliseur');
      }}
      onfermer={() => (sortieOuverte = false)}
    />
  {/if}
</footer>

<style>
  /* `auto 220px 1fr auto`, écart de 24, rembourrage `10px 20px` : les mesures de la planche. */
  .barre {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: var(--l-player);
    z-index: 20;
    box-sizing: border-box;
    display: grid;
    grid-template-columns: auto 220px 1fr auto;
    column-gap: var(--sp-xl);
    align-items: center;
    padding: 10px var(--sp-lg);
    background: var(--surface-player);
    backdrop-filter: blur(24px) saturate(1.3);
    border-top: 1px solid var(--glass-border);
    box-shadow: var(--shadow-inset);
  }

  .vignette {
    width: 60px;
    height: 60px;
    flex: 0 0 auto;
    border-radius: var(--radius-md);
    overflow: hidden;
    transition: transform var(--transition-fast);
  }

  .vignette.vide {
    display: block;
    background: var(--glass-xs);
  }

  .vignette:hover {
    transform: scale(1.04);
  }

  .quoi {
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 2px;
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
    font-size: var(--fs-small);
    color: var(--color-text-muted);
    text-align: left;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    transition: color var(--transition-fast);
  }

  button.artiste:hover {
    color: var(--color-text);
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  .mesure {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    justify-content: flex-end;
    gap: var(--sp-sm);
    height: 72px;
  }

  .place {
    display: block;
    height: 20px;
  }

  .volume {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 26px;
  }

  .volume input[type='range'] {
    width: 104px;
    height: 3px;
    margin: 0;
    flex: 0 0 auto;
    appearance: none;
    border-radius: 2px;
    background: var(--color-bg-elevated);
    box-shadow: var(--relief-audio);
  }

  .volume input[type='range']::-webkit-slider-thumb {
    appearance: none;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--color-accent);
  }

  .pan {
    width: 26px;
    height: 26px;
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-sm);
    color: var(--color-text-muted);
    transition:
      background-color var(--transition-fast),
      color var(--transition-fast);
  }

  .pan svg { width: 17px; height: 17px; }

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

  /* Sous 1 100 px, la colonne de mesure passe derrière les commandes : une plaque de 190 px
     et un volume de 104 ne tiennent plus à côté d'une rangée de transport centrée. */
  @media (max-width: 1100px) {
    .barre {
      grid-template-columns: auto 180px 1fr auto;
      column-gap: var(--sp-base);
    }

    .mesure .place,
    .mesure :global(.plaque) {
      display: none;
    }
  }
</style>
