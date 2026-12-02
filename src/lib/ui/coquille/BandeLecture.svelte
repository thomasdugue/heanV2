<script lang="ts">
  // La bande de lecture en tête de l'accueil : l'écran d'ouverture de Hean.
  //
  // **C'est la seule surface où la couleur entre**, et elle n'est pas choisie : le fond et le
  // halo sont extraits de la pochette en cours. Quatre dégradés superposés, trois ellipses et
  // une diagonale, tous construits sur les mêmes trois composantes à des opacités de 22, 18,
  // 12 et 10 %.
  //
  // **Le titre affiché en grand est le nom de l'ALBUM**, pas celui de la piste : la piste est
  // écrite au-dessus, en 10 px. C'est volontaire, et c'est l'inverse de ce que font la plupart
  // des lecteurs — ce produit s'écoute par disque.
  //
  // ⚠️ **Il n'y a PAS de canvas de particules sur cette bande.** Il y en a eu un : il
  // provoquait une boucle de rendu. Ne pas le réintroduire.
  import Pochette from '../composants/Pochette.svelte';
  import type { EtatLecture, Track } from '../../../ipc/client';
  import { ambianceDe, variablesDAmbiance, SANS_POCHETTE, type Ambiance } from '../couleur';
  import { pochetteDePiste } from '../../library/pochettes';
  import { frequence } from '../affichage';

  interface Props {
    piste: Track;
    etat: EtatLecture;
    /** `Now playing` pendant la lecture, le libellé de reprise à l'arrêt. */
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

  /** Les quatre cellules de mesure : ce que l'application sait du fichier, sans emphase.
   *  Une donnée absente retire sa cellule — jamais un tiret. */
  const cellules = $derived.by(() => {
    const out: { lab: string; val: string }[] = [];
    if (piste.bits !== null && piste.bits > 0) out.push({ lab: 'Bit depth', val: `${piste.bits} bit` });
    if (piste.echantillonnage !== null && piste.echantillonnage > 0) {
      out.push({ lab: 'Sample', val: frequence(piste.echantillonnage) });
    }
    out.push({ lab: 'Format', val: piste.format });
    if (etat.en_lecture) out.push({ lab: 'Bit perfect', val: etat.bit_perfect ? 'Yes' : 'No' });
    return out;
  });

  const joue = $derived(etat.en_lecture && !etat.en_pause);
</script>

<section class="bande" style={Object.entries(variablesDAmbiance(ambiance)).map(([k, v]) => `${k}:${v}`).join(';')}>
  <div class="fond" aria-hidden="true"></div>
  <div class="halo" aria-hidden="true"></div>

  <Pochette cle={piste.path} genre="piste" taille={200} nom={piste.album} />

  <div class="textes">
    <span class="entete">
      {#if joue}
        <!-- Quatre barres animées pendant la lecture, un point lumineux à l'arrêt. -->
        <span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
      {:else}
        <span class="point" aria-hidden="true"></span>
      {/if}
      {entete}
    </span>
    <span class="piste">{piste.titre}</span>
    <h1>{piste.album}</h1>
    <span class="artiste">{piste.album_artiste?.trim() || piste.artiste}</span>

    <div class="mesures">
      {#each cellules as c (c.lab)}
        <span class="cellule">
          <span class="lab">{c.lab}</span>
          <span class="val">{c.val}</span>
        </span>
      {/each}
    </div>
  </div>

  <button type="button" class="rond" aria-label={joue ? 'Pause' : 'Play'} onclick={onjouerPause}>
    {#if joue}
      <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
        <rect x="7" y="5" width="3.5" height="14" rx="1" /><rect x="13.5" y="5" width="3.5" height="14" rx="1" />
      </svg>
    {:else}
      <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>
    {/if}
  </button>
</section>

<style>
  .bande {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--sp-xl);
    margin: var(--sp-lg) var(--sp-xl) var(--sp-xl);
    padding: var(--sp-xl);
    border-radius: var(--radius-lg);
    overflow: hidden;
    isolation: isolate;
  }

  .fond {
    position: absolute;
    inset: 0;
    z-index: -2;
    background:
      radial-gradient(ellipse 80% 120% at 10% 20%, rgba(var(--color-ambient-r), var(--color-ambient-g), var(--color-ambient-b), 0.22), transparent 70%),
      radial-gradient(ellipse 60% 100% at 70% 80%, rgba(var(--color-ambient-2-r), var(--color-ambient-2-g), var(--color-ambient-2-b), 0.18), transparent 70%),
      radial-gradient(ellipse 100% 70% at 50% 0%, rgba(var(--color-ambient-r), var(--color-ambient-g), var(--color-ambient-b), 0.12), transparent 70%),
      linear-gradient(135deg, rgba(var(--color-ambient-2-r), var(--color-ambient-2-g), var(--color-ambient-2-b), 0.1), transparent 60%);
    /* Pendant la lecture, le fond dérive lentement : 18 s, aller-retour. */
    animation: derive 18s var(--ease-smooth) infinite alternate;
  }

  .halo {
    position: absolute;
    top: 50%;
    right: -120px;
    z-index: -1;
    width: 600px;
    height: 600px;
    transform: translateY(-50%);
    border-radius: 50%;
    filter: blur(120px);
    background: rgba(var(--color-ambient-r), var(--color-ambient-g), var(--color-ambient-b), 0.1);
    pointer-events: none;
  }

  @keyframes derive {
    from { transform: scale(1) translateX(0); }
    to { transform: scale(1.06) translateX(-14px); }
  }

  .textes {
    display: flex;
    flex-direction: column;
    gap: var(--sp-xs);
    min-width: 0;
    flex: 1 1 auto;
  }

  .entete {
    display: flex;
    align-items: center;
    gap: var(--sp-sm);
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  .piste {
    font-size: var(--fs-caption);
    color: var(--color-text-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  h1 {
    margin: 0;
    font-size: var(--fs-hero);
    font-weight: 700;
    line-height: 1.02;
    letter-spacing: -0.02em;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .artiste {
    font-size: var(--fs-subheading);
    color: var(--color-accent-hover);
  }

  .mesures {
    display: flex;
    gap: var(--sp-sm);
    margin-top: var(--sp-md);
    flex-wrap: wrap;
  }

  .cellule {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: var(--sp-sm) var(--sp-md);
    border-radius: var(--radius-sm);
    border: 1px solid var(--glass-md);
    background: var(--glass-xs);
  }

  .lab {
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  .val {
    font-family: var(--font-mono);
    font-size: var(--fs-label);
    font-variant-numeric: tabular-nums;
    color: var(--color-text);
  }

  .rond {
    width: 56px;
    height: 56px;
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    background: var(--color-accent);
    color: var(--color-bg);
    transition:
      background-color var(--transition-fast),
      transform 0.15s var(--ease-spring);
  }

  .rond svg { width: 22px; height: 22px; }

  .rond:hover { background: var(--color-accent-hover); }
  .rond:active { transform: scale(0.92); }

  .eq {
    display: inline-flex;
    align-items: flex-end;
    gap: 2px;
    height: 10px;
  }

  .eq i {
    width: 2px;
    height: 10px;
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

  @media (prefers-reduced-motion: reduce) {
    .fond,
    .eq i {
      animation: none;
    }

    .rond:active { transform: none; }
  }
</style>
