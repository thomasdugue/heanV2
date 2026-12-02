<script lang="ts">
  // La bande « Now Playing » de l'accueil : l'écran d'ouverture de Hean.
  //
  // **À la géométrie de la planche `Main`**, relevée le 2026-12-02 : une grille
  // `200px 1fr auto` et non une rangée flexible, écart de 28, rembourrage de 24, rayon de 8,
  // titre à 44 px et bouton de 44 — la version d'avant avait 48 et 56, et surtout un bloc de
  // quatre cellules de mesure que la planche ne pose pas. Ce bloc disait la même chose que la
  // plaque, deux fois, en moins bien.
  //
  // **C'est la seule surface où la couleur entre**, et elle n'est pas choisie : le fond et le
  // halo sont extraits de la pochette en cours. Quatre dégradés superposés, trois ellipses et
  // une diagonale, tous construits sur les mêmes trois composantes à 22, 18, 12 et 10 %.
  //
  // **Le titre affiché en grand est le nom de l'ALBUM**, pas celui de la piste : la piste est
  // écrite au-dessus, en 10 px. C'est volontaire, et c'est l'inverse de ce que font la plupart
  // des lecteurs — ce produit s'écoute par disque. Les deux lignes sont des liens, parce que
  // la planche les fait cliquables : « Go to album », « Go to artist ».
  //
  // ⚠️ **Il n'y a PAS de canvas de particules sur cette bande.** Il y en a eu un : il
  // provoquait une boucle de rendu. Ne pas le réintroduire.
  import PlaqueBitPerfect from '../composants/PlaqueBitPerfect.svelte';
  import Pochette from '../composants/Pochette.svelte';
  import type { EtatLecture, Track } from '../../../ipc/client';
  import { ambianceDe, variablesDAmbiance, SANS_POCHETTE, type Ambiance } from '../couleur';
  import { pochetteDePiste } from '../../library/pochettes';
  import { aller } from '../../etat/vue.svelte';

  interface Props {
    piste: Track;
    etat: EtatLecture;
    /** `Now Playing` pendant la lecture, le libellé de reprise à l'arrêt. */
    entete: string;
    onjouerPause: () => void;
  }

  let { piste, etat, entete, onjouerPause }: Props = $props();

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

  const joue = $derived(etat.en_lecture && !etat.en_pause);
  const artiste = $derived(piste.album_artiste?.trim() || piste.artiste);
  /** La plaque ne se montre que si le moteur parle de CETTE piste. Hors lecture, ou sur une
   *  autre piste, ses chiffres portent l'état du morceau précédent : une plaque fausse, même
   *  brièvement, est pire qu'une plaque absente. Et les chiffres montrés sont ceux du
   *  MOTEUR, pas ceux des tags du fichier — c'est la sortie réelle qu'on vérifie. */
  const avecPlaque = $derived(etat.en_lecture && etat.piste === piste.path && etat.source_hz > 0);
</script>

<section
  class="bande"
  aria-label="Now playing"
  style={Object.entries(variablesDAmbiance(ambiance)).map(([k, v]) => `${k}:${v}`).join(';')}
>
  <div class="fond" aria-hidden="true"></div>
  <div class="halo" aria-hidden="true"></div>

  <span class="pochette">
    <Pochette cle={piste.path} genre="piste" taille={200} nom={piste.album} rayon="var(--radius-md)" />
  </span>

  <div class="textes">
    <div class="rangee">
      <span class="entete">
        {#if joue}
          <!-- Quatre barres animées pendant la lecture, un point lumineux à l'arrêt. -->
          <span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
        {:else}
          <span class="point" aria-hidden="true"></span>
        {/if}
        <span>{entete}</span>
      </span>

      {#if avecPlaque}
        <PlaqueBitPerfect
          variante="hero"
          format={piste.format}
          sourceHz={etat.source_hz}
          sourceBits={etat.source_bits}
          sortieHz={etat.sortie_hz}
          bitPerfect={etat.bit_perfect}
        />
      {/if}
    </div>

    <span class="titre-piste">{piste.titre}</span>

    <h1>
      <button type="button" class="lien" title="Go to album" onclick={() => aller({ nom: 'album', cle: piste.cle_album })}>
        {piste.album}
      </button>
    </h1>

    <span class="artiste">
      <button type="button" class="lien" title="Go to artist" onclick={() => aller({ nom: 'artiste', artiste })}>
        {artiste}
      </button>
    </span>
  </div>

  <div class="commande">
    <button type="button" class="rond" aria-label={joue ? 'Pause' : 'Play'} title={joue ? 'Pause' : 'Play'} onclick={onjouerPause}>
      {#if joue}
        <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
          <rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" />
        </svg>
      {:else}
        <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>
      {/if}
    </button>
  </div>
</section>

<style>
  /* `200px 1fr auto`, écart 28, rembourrage 24, rayon 8, marge basse 56 : les mesures de la
     planche. Le fond est `glass-xs` et la bordure `glass-lo` — la surface la plus discrète du
     système, parce que c'est la couleur de la pochette qui doit porter le bloc, pas le verre. */
  .bande {
    position: relative;
    display: grid;
    grid-template-columns: 200px 1fr auto;
    gap: 28px;
    align-items: center;
    padding: var(--sp-xl);
    margin-bottom: 56px;
    background: var(--glass-xs);
    border: 1px solid var(--glass-lo);
    border-radius: var(--radius-md);
    overflow: hidden;
    isolation: isolate;
  }

  .fond {
    position: absolute;
    inset: 0;
    z-index: 0;
    border-radius: var(--radius-md);
    filter: saturate(1.1);
    background:
      radial-gradient(ellipse 80% 100% at 20% 30%, rgba(var(--color-ambient-r), var(--color-ambient-g), var(--color-ambient-b), 0.22) 0%, transparent 60%),
      radial-gradient(ellipse 70% 90% at 80% 70%, rgba(var(--color-ambient-2-r), var(--color-ambient-2-g), var(--color-ambient-2-b), 0.18) 0%, transparent 65%),
      radial-gradient(ellipse 100% 60% at 50% 100%, rgba(var(--color-ambient-r), var(--color-ambient-g), var(--color-ambient-b), 0.12) 0%, transparent 70%),
      linear-gradient(135deg, rgba(var(--color-ambient-2-r), var(--color-ambient-2-g), var(--color-ambient-2-b), 0.1) 0%, var(--color-bg) 100%);
    /* Pendant la lecture, le fond dérive lentement : 18 s, aller-retour. */
    animation: derive 18s var(--ease-smooth) infinite alternate;
  }

  .halo {
    position: absolute;
    top: 50%;
    right: -120px;
    z-index: 0;
    width: 600px;
    height: 600px;
    transform: translateY(-50%);
    border-radius: 50%;
    filter: blur(120px);
    opacity: 0.55;
    background: radial-gradient(circle at center, rgba(var(--color-ambient-r), var(--color-ambient-g), var(--color-ambient-b), 0.55) 0%, transparent 70%);
    pointer-events: none;
  }

  @keyframes derive {
    from { transform: scale(1) translateX(0); }
    to { transform: scale(1.06) translateX(-14px); }
  }

  /* L'arête claire en haut de la pochette et l'ombre interne : la planche les pose, et c'est
     ce qui détache une pochette sombre d'un fond sombre sans lui ajouter de bordure. */
  .pochette {
    position: relative;
    z-index: 1;
    display: block;
    width: 200px;
    height: 200px;
    border-radius: var(--radius-md);
    box-shadow: var(--pochette-relief);
  }

  .textes {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    gap: var(--sp-md);
    min-width: 0;
  }

  .rangee {
    display: flex;
    align-items: center;
    gap: 14px;
    flex-wrap: wrap;
  }

  .entete {
    display: flex;
    align-items: center;
    gap: var(--sp-md);
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.28em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  .titre-piste {
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.05em;
    color: var(--color-text-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* 44 px et non 48 : la mesure de la planche. L'interlettrage négatif de 0,035 em est ce qui
     tient un titre de quatre mots sur une ligne à cette taille. */
  h1 {
    margin: 0;
    font-family: var(--font-sans);
    font-size: 44px;
    font-weight: 700;
    letter-spacing: -0.035em;
    line-height: 1;
    min-width: 0;
  }

  .artiste {
    font-family: var(--font-sans);
    font-size: var(--fs-subheading);
    font-weight: 500;
    letter-spacing: -0.005em;
    min-width: 0;
  }

  /* Un bouton et non un `<a>` : l'application n'a pas d'URL, et un lien sans `href` n'est pas
     focalisable. Il se présente comme du texte, parce que c'en est. */
  .lien {
    display: block;
    max-width: 100%;
    font: inherit;
    letter-spacing: inherit;
    text-align: left;
    color: var(--color-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    transition: color var(--transition-fast);
  }

  .artiste .lien {
    color: var(--color-text-muted);
  }

  .lien:hover {
    color: var(--color-text);
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .commande {
    position: relative;
    z-index: 1;
  }

  .rond {
    width: 44px;
    height: 44px;
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    background: var(--color-accent);
    color: var(--color-bg);
    box-shadow: var(--ombre-bouton-rond);
    transition:
      background-color var(--transition-fast),
      transform 0.15s var(--ease-spring);
  }

  .rond svg { width: 15px; height: 15px; }

  .rond:hover { background: var(--color-accent-hover); }
  .rond:active { transform: scale(0.92); }

  /* Les quatre barres font 11 px et la boîte 14 de large : les mesures de la planche. */
  .eq {
    display: inline-flex;
    align-items: flex-end;
    gap: 2px;
    width: 14px;
    height: 11px;
    flex: 0 0 auto;
  }

  .eq i {
    display: block;
    width: 2px;
    height: 11px;
    background: var(--color-accent);
    border-radius: 1px;
    transform-origin: bottom;
    animation: eq 1.05s cubic-bezier(0.42, 0, 0.58, 1) infinite;
  }

  .eq i:nth-child(1) { animation-delay: -0.1s; }
  .eq i:nth-child(2) { animation-delay: -0.45s; }
  .eq i:nth-child(3) { animation-delay: -0.7s; }
  .eq i:nth-child(4) { animation-delay: -0.25s; }

  @keyframes eq {
    0%, 100% { transform: scaleY(0.3); }
    50% { transform: scaleY(1); }
  }

  .point {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--color-accent);
    box-shadow: 0 0 8px var(--glass-hi);
  }

  /* Sous 900 px la pochette de 200 px et un titre de 44 px ne tiennent plus côte à côte :
     la grille passe en une colonne, ce que la planche prévoit avec son `flex-wrap`. */
  @media (max-width: 900px) {
    .bande {
      grid-template-columns: minmax(0, 1fr);
      gap: var(--sp-base);
    }

    h1 {
      font-size: 32px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .fond,
    .eq i {
      animation: none;
    }

    .rond:active { transform: none; }
  }
</style>
