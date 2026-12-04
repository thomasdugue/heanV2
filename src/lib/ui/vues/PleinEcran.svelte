<script lang="ts">
  // Le plein écran : la pochette, le titre, la chaîne du signal, et les commandes.
  //
  // **Sans souris, deux choses se passent.** `fullscreen-player.js` de V1 posait `fs-idle` et
  // retirait `fs-active` après un délai mesuré à 3 s dans son code — mais AUCUNE règle CSS ne définissait
  // ces deux classes : zéro occurrence dans les 12 517 lignes de `styles.css`. Le minuteur
  // tournait, les classes changeaient, rien ne bougeait à l'écran. Les règles manquantes sont
  // ici, sur une durée de fondu estimée à 0,6 s : les commandes s'effacent, le curseur aussi.
  //
  // **Et ce qui reste se recentre.** Effacer les commandes ne suffit pas : le bloc est posé
  // en bas parce qu'il leur laisse la place, et une fois parties cette place est un vide. Le
  // procédé compte, parce que la façon naïve ne marche pas : passer `justify-content` de
  // `flex-end` à `center` donne la bonne position mais ne s'anime pas — le bloc saute. Le
  // bloc est donc posé en ABSOLU dans les deux états, et seuls `top` et `transform` changent.
  // Les deux s'interpolent, et le centrage reste exact quelle que soit la hauteur de fenêtre.
  //
  // ⚠️ Ce qui se centre est le bloc ENTIER, pochette comprise : la ligne du titre reste alors
  // 66 px sous le milieu. Centrer la ligne du titre ferait monter la pochette très haut.
  // C'est une question ouverte pour Thomas.
  import ChampParticules from '../composants/ChampParticules.svelte';
  import Pochette from '../composants/Pochette.svelte';
  import VoileParoles from '../composants/VoileParoles.svelte';
  import { demanderLesParoles } from '../paroles.svelte';
  import PlaqueBitPerfect from '../composants/PlaqueBitPerfect.svelte';
  import ControlesTransport from '../coquille/ControlesTransport.svelte';
  import { styleDAmbiance, suivreLAmbiance } from '../ambiance.svelte';
  import type { EtatLecture, Track } from '../../../ipc/client';

  interface Props {
    piste: Track;
    etat: EtatLecture;
    aleatoire: boolean;
    repetition: 'aucune' | 'liste' | 'piste';
    onjouerPause: () => void;
    onprecedent: () => void;
    onsuivant: () => void;
    onviser: (ms: number) => void;
    onaleatoire: () => void;
    onrepetition: () => void;
    onquitter: () => void;
    /** Les paroles de la piste, quand le panneau les a lues. `undefined` = pas encore. */
    paroles?: string | null | undefined;
    /** Ce qui suit dans la file. La planche l'annonce en bas : « Next — … ». */
    suivante?: Track | null;
  }

  let {
    piste,
    etat,
    aleatoire,
    repetition,
    onjouerPause,
    onprecedent,
    onsuivant,
    onviser,
    onaleatoire,
    onrepetition,
    onquitter,
    paroles = undefined,
    suivante = null,
  }: Props = $props();

  /** Le délai d'inactivité avant que les commandes s'effacent. */
  const INACTIVITE_MS = 3000; // mesuré dans `fullscreen-player.js` de V1

  let repos = $state(false);
  let parolesOuvertes = $state(false);

  // ⚠️ Les paroles ne se demandent pas toutes seules : la coquille ne les lit que pour le
  // PANNEAU latéral. Sans cet effet, ouvrir les paroles en plein écran affichait « Looking
  // for lyrics… » indéfiniment, parce que personne n'avait rien demandé. Deux surfaces, un
  // seul fait — c'est ici qu'on le dit.
  $effect(() => {
    if (parolesOuvertes) demanderLesParoles(piste.path);
  });
  const joue = $derived(etat.en_lecture && !etat.en_pause);
  const ambiance = suivreLAmbiance(() => ({ cle: piste.path, genre: 'piste' as const }));

  $effect(() => {
    let minuteur = 0;
    const reveiller = () => {
      repos = false;
      window.clearTimeout(minuteur);
      minuteur = window.setTimeout(() => (repos = true), INACTIVITE_MS);
    };
    const auClavier = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onquitter();
      else reveiller();
    };
    reveiller();
    window.addEventListener('mousemove', reveiller);
    window.addEventListener('keydown', auClavier);
    return () => {
      window.clearTimeout(minuteur);
      window.removeEventListener('mousemove', reveiller);
      window.removeEventListener('keydown', auClavier);
    };
  });
</script>

<div
  class="plein"
  class:repos
  style={styleDAmbiance(ambiance())}
>
  <div class="fond" aria-hidden="true"></div>
  <!-- `?? 0` : `specta` rend un `f32` en `number | null`, parce qu'un NaN ne survit pas à JSON. -->
  <ChampParticules {joue} niveau={etat.niveau ?? 0} />

  <button type="button" class="quitter" aria-label="Exit full screen" onclick={onquitter}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M18 6 6 18" /><path d="m6 6 12 12" />
    </svg>
  </button>

  <div class="bloc">
    <span class="pochette">
      <Pochette cle={piste.path} genre="piste" taille={180} nom={piste.album} rayon="var(--radius-md)" />
    </span>
    <div class="textes">
      <div class="ligne-titre">
        <h1>{piste.titre}</h1>
        <!-- Le bouton de paroles est COLLÉ au titre, pas rangé avec les commandes : il ne
             disparaît donc pas au repos, et on peut les ouvrir sans réveiller la barre. -->
        <button
          type="button"
          class="paroles"
          class:on={parolesOuvertes}
          title="Lyrics"
          aria-label="Lyrics"
          aria-pressed={parolesOuvertes}
          onclick={() => (parolesOuvertes = !parolesOuvertes)}
        >
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M21 2H9v13.56A3.96 3.96 0 0 0 7 15c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V6h8v7.56A3.96 3.96 0 0 0 17 13c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V2z" />
          </svg>
        </button>
      </div>
      <p>{piste.album_artiste?.trim() || piste.artiste}</p>
    </div>
    {#if etat.en_lecture && etat.source_hz > 0}
      <PlaqueBitPerfect
        variante="barre"
        sourceHz={etat.source_hz}
        sourceBits={etat.source_bits}
        sortieHz={etat.sortie_hz}
        bitPerfect={etat.bit_perfect}
        sansReechantillonnage={etat.sans_reechantillonnage}
        traitement={etat.traitement}
      />
    {/if}
  </div>

  <div class="commandes">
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

    {#if suivante}
      <!-- « Next » : ce qui suit dans la file. Sans cette ligne, le plein écran est le seul
           endroit de l'application où l'on ne sait pas ce qui vient — et c'est justement
           celui où l'on ne regarde plus rien d'autre. -->
      <div class="suite">
        <span class="etiquette">Next</span>
        <span class="quoi">{suivante.titre} — {suivante.album_artiste?.trim() || suivante.artiste}</span>
      </div>
    {/if}
  </div>

  {#if parolesOuvertes}
    <VoileParoles {paroles} />
  {/if}
</div>

<style>
  .plein {
    position: fixed;
    inset: 0;
    z-index: 80;
    background: var(--color-bg);
    overflow: hidden;
  }

  .plein.repos {
    cursor: none;
  }

  .fond {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(ellipse 90% 90% at 30% 25%, rgba(var(--color-ambient-r), var(--color-ambient-g), var(--color-ambient-b), 0.22), transparent 70%),
      radial-gradient(ellipse 70% 80% at 75% 75%, rgba(var(--color-ambient-2-r), var(--color-ambient-2-g), var(--color-ambient-2-b), 0.18), transparent 70%);
  }

  /* `--fs-bot` : la hauteur mesurée du bloc de commandes. Elle ne sert qu'à retrouver la
     position de REPOS ; le centrage, lui, est calculé par le navigateur, donc il reste exact
     à n'importe quelle hauteur de fenêtre. */
  .bloc {
    --fs-bot: 129px;
    position: absolute;
    left: 0;
    right: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--sp-base);
    top: calc(100% - 40px - var(--fs-bot) - 30px);
    transform: translateY(-100%);
    transition:
      top 0.6s var(--ease-out-expo),
      transform 0.6s var(--ease-out-expo);
  }

  /* Trois secondes sans souris : les commandes s'effacent, et ce qui reste monte au centre. */
  .plein.repos .bloc {
    top: 50%;
    transform: translateY(-50%);
  }

  /* La pochette flotte : 4 px de va-et-vient sur 6 s, la mesure de la planche. C'est le seul
     mouvement de l'écran en dehors des particules, et il suffit à dire que rien n'est figé. */
  .pochette {
    display: block;
    width: 180px;
    height: 180px;
    flex-shrink: 0;
    border-radius: var(--radius-md);
    box-shadow: 0 8px 40px var(--voile-modale);
    animation: flotter 6s var(--ease-smooth) infinite;
  }

  @keyframes flotter {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-4px); }
  }

  .textes {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--sp-xs);
    text-align: center;
  }

  .ligne-titre {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  h1 {
    margin: 0;
    font-family: var(--font-sans);
    font-size: var(--fs-section-title);
    font-weight: 500;
    line-height: 1.2;
    letter-spacing: -0.02em;
  }

  .textes p {
    margin: 0;
    font-family: var(--font-sans);
    font-size: 16px;
    color: var(--color-text-muted);
    letter-spacing: 0.01em;
  }

  .paroles {
    width: 30px;
    height: 30px;
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    color: var(--color-text-faint);
    transition:
      color var(--transition-normal),
      background-color var(--transition-normal);
  }

  .paroles svg { width: 18px; height: 18px; }

  .paroles:hover {
    color: var(--color-text);
    background: var(--glass-md);
  }

  .paroles.on {
    color: var(--color-text);
    background: var(--glass-hi);
  }

  .suite {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    width: min(600px, 80%);
    margin: var(--sp-md) auto 0;
    padding: 10px 0;
    border-top: 1px solid var(--glass-border);
  }

  .etiquette {
    flex: 0 0 auto;
    font-family: var(--font-mono);
    font-size: 9px;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--color-text-faint);
  }

  .quoi {
    font-size: var(--fs-body);
    color: var(--color-text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }


  .commandes {
    position: absolute;
    z-index: 2;
    bottom: 40px;
    left: 0;
    right: 0;
    display: flex;
    justify-content: center;
    opacity: 1;
    transition: opacity 0.6s var(--ease-out-expo);
  }

  .quitter {
    position: absolute;
    top: var(--l-titre);
    right: var(--sp-xl);
    z-index: 4;
    width: 40px;
    height: 40px;
    background: var(--glass-md);
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    border: 1px solid var(--glass-hi);
    color: var(--color-text-muted);
    opacity: 1;
    transition: opacity 0.6s var(--ease-out-expo);
  }

  .quitter svg { width: 20px; height: 20px; }

  .quitter:hover {
    background: var(--glass-md);
    color: var(--color-text);
  }

  .plein.repos .commandes,
  .plein.repos .quitter {
    opacity: 0;
    pointer-events: none;
  }

  .bloc {
    z-index: 2;
  }

  @media (prefers-reduced-motion: reduce) {
    .bloc,
    .commandes,
    .quitter {
      transition: none;
    }

    .pochette {
      animation: none;
    }
  }
</style>
