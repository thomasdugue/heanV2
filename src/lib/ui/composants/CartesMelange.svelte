<script lang="ts">
  // Les trois cartes « Mixes » de la planche `Main`.
  //
  // Elles vivent à part de l'accueil pour la raison de taille habituelle — l'accueil
  // franchissait les 400 lignes que `./check` refuse — et la frontière est juste : l'accueil
  // décide QUELLES sections s'affichent, cette grille-ci ne sait que dessiner un mélange.
  //
  // **Le voile est dégradé, pas uniforme.** La planche part de 88 % d'opacité à gauche pour
  // finir transparent à droite : le texte se lit sur du noir, et la pochette reste visible là
  // où aucun mot ne passe. Un assombrissement général aurait rendu les trois cartes
  // interchangeables.
  import Pochette from './Pochette.svelte';
  import type { Melange } from '../../library/melanges';

  interface Props {
    melanges: readonly Melange[];
    onjouer: (m: Melange) => void;
  }

  let { melanges, onjouer }: Props = $props();
</script>

<div class="melanges">
  {#each melanges as m (m.id)}
    <button type="button" class="carte" onclick={() => onjouer(m)} title="Play {m.nom}">
      <span class="fond">
        <Pochette cle={m.chemin} genre="piste" taille={320} nom={m.nom} rayon="var(--radius-md)" />
      </span>
      <span class="voile" aria-hidden="true"></span>
      <span class="mots">
        <span class="genre">{m.genre}</span>
        <span class="nom">{m.nom}</span>
        <span class="combien">{m.combien}</span>
      </span>
    </button>
  {/each}
</div>

<style>
  .melanges {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--sp-base);
  }

  @media (max-width: 768px) {
    .melanges {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 480px) {
    .melanges {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  /* 120 px de haut, rayon 8, bordure à 4 % : les mesures de la planche. */
  .carte {
    position: relative;
    display: block;
    height: 120px;
    border-radius: var(--radius-md);
    border: 1px solid var(--glass-lo);
    overflow: hidden;
    text-align: left;
    transition: border-color var(--transition-fast);
  }

  .carte:hover {
    border-color: var(--glass-md);
  }

  .fond {
    position: absolute;
    inset: 0;
    display: block;
  }

  .fond :global(img) {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .voile {
    position: absolute;
    inset: 0;
    background: var(--voile-carte);
  }

  .mots {
    position: absolute;
    left: var(--sp-base);
    bottom: 14px;
    right: var(--sp-base);
  }

  .genre {
    display: block;
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  .nom {
    display: block;
    margin-top: var(--sp-xs);
    font-family: var(--font-sans);
    font-size: var(--fs-heading);
    font-weight: 600;
    color: var(--color-text);
  }

  /* Le nombre que la carte annonce. La planche ne le montre pas : elle n'a que deux lignes,
     parce que ses mélanges sont des exemples et n'ont pas de taille. Un vrai mélange en a
     une, et « Audiophile » sans « 1 119 tracks » ne dit pas ce qu'on va écouter. */
  .combien {
    display: block;
    margin-top: 2px;
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    color: var(--color-text-muted);
    font-variant-numeric: tabular-nums;
  }
</style>
