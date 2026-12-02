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
  import Pochette from '../composants/Pochette.svelte';
  import PlaqueBitPerfect from '../composants/PlaqueBitPerfect.svelte';
  import ControlesTransport from '../coquille/ControlesTransport.svelte';
  import { ambianceDe, variablesDAmbiance, SANS_POCHETTE, type Ambiance } from '../couleur';
  import { pochetteDePiste } from '../../library/pochettes';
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
  }: Props = $props();

  /** Le délai d'inactivité avant que les commandes s'effacent. */
  const INACTIVITE_MS = 3000; // mesuré dans `fullscreen-player.js` de V1

  let repos = $state(false);
  let ambiance = $state<Ambiance>(SANS_POCHETTE);

  $effect(() => {
    const attendu = piste.path;
    ambiance = SANS_POCHETTE;
    void pochetteDePiste(attendu).then((url) => {
      if (url === null || attendu !== piste.path) return;
      const image = new Image();
      image.onload = () => {
        if (attendu === piste.path) ambiance = ambianceDe(image);
      };
      image.src = url;
    });
  });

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
  style={Object.entries(variablesDAmbiance(ambiance)).map(([k, v]) => `${k}:${v}`).join(';')}
>
  <div class="fond" aria-hidden="true"></div>

  <button type="button" class="quitter" aria-label="Exit full screen" onclick={onquitter}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M18 6 6 18" /><path d="m6 6 12 12" />
    </svg>
  </button>

  <div class="bloc">
    <Pochette cle={piste.path} genre="piste" taille={180} nom={piste.album} />
    <div class="textes">
      <h1>{piste.titre}</h1>
      <p>{piste.album_artiste?.trim() || piste.artiste} — {piste.album}</p>
    </div>
    {#if etat.en_lecture}
      <PlaqueBitPerfect
        sourceHz={etat.source_hz}
        sourceBits={etat.source_bits}
        sortieHz={etat.sortie_hz}
        bitPerfect={etat.bit_perfect}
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
  </div>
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

  .textes {
    text-align: center;
  }

  h1 {
    margin: 0;
    font-size: var(--fs-section-title);
    font-weight: 600;
  }

  .textes p {
    margin: var(--sp-xs) 0 0;
    font-size: var(--fs-subheading);
    color: var(--color-text-muted);
  }

  .commandes {
    position: absolute;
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
    right: var(--sp-lg);
    z-index: 2;
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    border: 1px solid var(--glass-hi);
    color: var(--color-text-muted);
    opacity: 1;
    transition: opacity 0.6s var(--ease-out-expo);
  }

  .quitter svg { width: 16px; height: 16px; }

  .quitter:hover {
    background: var(--glass-md);
    color: var(--color-text);
  }

  .plein.repos .commandes,
  .plein.repos .quitter {
    opacity: 0;
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .bloc,
    .commandes,
    .quitter {
      transition: none;
    }
  }
</style>
