<script lang="ts">
  // La grille « Recently Played » de l'accueil : les pistes récemment jouées, en lignes.
  //
  // Elle vit à part de l'accueil pour la raison de taille habituelle — `Accueil.svelte` était
  // à 400 lignes sur les 400 que `./check` autorise, et la prochaine aurait été refusée. C'est
  // le même motif que `CartesMelange`, extrait pour la même raison, et la frontière est la
  // même : **l'accueil décide ce qui s'affiche et ce qu'un clic veut dire ; cette grille-ci ne
  // sait que dessiner des pistes et dire laquelle a été visée.**
  //
  // D'où deux rappels plutôt que l'appel direct au médiateur : « lancer » veut dire ici jouer
  // la piste DANS SON ALBUM, et l'album se retrouve avec le regroupement que l'accueil a déjà
  // en main. Le refaire ici le calculerait deux fois.
  //
  // **La délégation reste de ce côté-ci**, elle : un seul `onclick` sur la grille plutôt que
  // six, et c'est le DOM de ce composant. Les entrées sont de vrais `<button>`, donc Entrée et
  // Espace émettent le `click` que la grille délègue — sans quoi il faudrait un `onkeydown`,
  // et c'est l'accessibilité que V1 perdait.
  import Pochette from './Pochette.svelte';
  import type { Track } from '../../../ipc/client';

  interface Props {
    /** Les pistes à montrer, déjà résolues et plafonnées (six, V002). */
    pistes: readonly Track[];
    /** Clic gauche. L'accueil en fait une lecture dans la file de l'album. */
    onjouer: (piste: Track) => void;
    /** Clic droit. `preventDefault` est déjà fait : le menu natif ne s'ouvrira pas. */
    onmenu: (piste: Track, e: MouseEvent) => void;
  }

  let { pistes, onjouer, onmenu }: Props = $props();

  /** La piste de la ligne sous le curseur, s'il y en a une. */
  function visee(e: MouseEvent): Track | undefined {
    const ligne = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-index]');
    return ligne ? pistes[Number(ligne.dataset.index)] : undefined;
  }

  function auClic(e: MouseEvent): void {
    const piste = visee(e);
    if (piste) onjouer(piste);
  }

  function auMenu(e: MouseEvent): void {
    const piste = visee(e);
    if (!piste) return;
    e.preventDefault();
    onmenu(piste, e);
  }
</script>

<div class="grille" onclick={auClic} oncontextmenu={auMenu} role="presentation">
  {#each pistes as piste, i (piste.path)}
    <button type="button" class="ligne" data-index={i}>
      <span class="vignette">
        <Pochette cle={piste.path} genre="piste" taille={48} nom={piste.album} rayon="var(--radius-sm)" />
      </span>
      <span class="deux">
        <span class="l1">{piste.titre}</span>
        <span class="l2">{piste.artiste}</span>
      </span>
    </button>
  {/each}
</div>

<style>
  /* Trois colonnes, deux, puis une. Les paliers sont ceux de V1 et ils sont vérifiés par le
     contrat anti-régression (V002). */
  .grille {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--sp-base);
    margin-bottom: 48px;
  }

  @media (max-width: 768px) {
    .grille {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 480px) {
    .grille {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .ligne {
    display: flex;
    align-items: center;
    gap: var(--sp-md);
    min-width: 0;
    padding: 10px;
    border-radius: var(--radius-md);
    background: var(--color-bg-lighter);
    border: 1px solid var(--glass-xs);
    text-align: left;
    transition:
      background-color var(--transition-fast),
      border-color var(--transition-fast);
  }

  .ligne:hover {
    background: var(--color-bg-surface);
    border-color: var(--glass-md);
  }

  .vignette {
    flex: 0 0 auto;
    display: block;
    width: 48px;
    height: 48px;
  }

  .deux {
    min-width: 0;
  }

  .l1 {
    display: block;
    font-size: var(--fs-label);
    color: var(--color-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .l2 {
    display: block;
    font-size: var(--fs-small);
    color: var(--color-text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
</style>
