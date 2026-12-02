<script lang="ts">
  // La partie basse de la barre latérale : les playlists, et l'indexation quand un scan tourne.
  //
  // Elle vit à part de `BarreLaterale` pour une raison mécanique — la barre franchissait les
  // 400 lignes que `./check` refuse — et la frontière est juste : la barre décide de sa
  // largeur et de son repli, cette liste-ci ne connaît que des playlists.
  //
  // **Ce qui peut grandir sans limite est ce qui doit défiler.** La navigation et le bloc
  // d'indexation gardent leur taille ; cette liste prend la place libre. En V1, le bloc
  // d'indexation posé en bas avec `margin-top: auto`, sans rien au-dessus pour absorber la
  // place, se faisait tronquer — défaut mesuré en revue.
  import MosaiquePochettes from '../composants/MosaiquePochettes.svelte';
  import { favorisChemins, playlists } from '../../library/collections.svelte';
  import { aller, vue } from '../../etat/vue.svelte';
  import { compte } from '../affichage';

  interface Props {
    repliee: boolean;
    scanEnCours?: string | null;
    onnouvellePlaylist: () => void;
    onmenuPlaylist: (id: number, e: MouseEvent) => void;
  }

  let { repliee, scanEnCours = null, onnouvellePlaylist, onmenuPlaylist }: Props = $props();

  const courante = $derived(vue());
  const lesPlaylists = $derived(playlists());
  const nombreDeFavoris = $derived(favorisChemins().size);
</script>

<div class="section">
  <span class="titre-section">
    <span class="libelle">Playlists</span>
    <button type="button" class="plus" aria-label="New playlist" onclick={onnouvellePlaylist}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 5v14M5 12h14" />
      </svg>
    </button>
  </span>
</div>

<ul class="playlists">
  <!-- Les favoris sont la PREMIÈRE ligne de la liste, pas une cinquième entrée de navigation :
       c'est la place que leur donne le canevas, et elle dit la bonne chose — une collection
       que l'on remplit soi-même, comme les playlists, et non une vue de la bibliothèque.
       La vue existait déjà et n'était atteignable par aucun clic. -->
  <li>
    <button
      type="button"
      class="entree"
      class:active={courante.nom === 'favoris'}
      title={repliee ? 'Favorites' : undefined}
      onclick={() => aller({ nom: 'favoris' })}
    >
      <span class="coeur" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
      </span>
      <span class="libelle deux">
        <span class="nom">Favorites</span>
        <span class="compte">{compte(nombreDeFavoris, 'track')}</span>
      </span>
    </button>
  </li>

  {#each lesPlaylists as p (p.id)}
    <li>
      <button
        type="button"
        class="entree"
        class:active={courante.nom === 'playlist' && courante.id === p.id}
        title={repliee ? p.nom : undefined}
        onclick={() => aller({ nom: 'playlist', id: p.id })}
        oncontextmenu={(e) => {
          e.preventDefault();
          onmenuPlaylist(p.id, e);
        }}
      >
        <MosaiquePochettes chemins={p.pistes} taille={28} />
        <span class="libelle deux">
          <span class="nom">{p.nom}</span>
          <span class="compte">{compte(p.pistes.length, 'track')}</span>
        </span>
      </button>
    </li>
  {/each}
  {#if lesPlaylists.length === 0}
    <li class="aucune"><span class="libelle">No playlists yet</span></li>
  {/if}
</ul>

{#if scanEnCours}
  <div class="indexation">
    <span class="libelle">
      <span class="pouls" aria-hidden="true"></span>
      Indexing
    </span>
    <span class="libelle quoi">{scanEnCours}</span>
  </div>
{/if}

<style>
  ul {
    list-style: none;
    margin: 0;
    padding: 0 var(--sp-sm) var(--sp-sm);
    overflow-y: auto;
    flex: 1 1 auto;
    min-height: 0;
  }

  .entree {
    position: relative;
    width: 100%;
    display: flex;
    align-items: center;
    gap: var(--sp-md);
    padding: var(--sp-sm) var(--sp-md);
    border-radius: var(--radius-md);
    color: var(--color-text-muted);
    font-size: var(--fs-label);
    text-align: left;
    transition:
      background-color var(--transition-fast),
      color var(--transition-fast);
  }

  .entree:hover {
    background: var(--glass-lo);
    color: var(--color-text);
  }

  .entree.active {
    background: var(--glass-md);
    color: var(--color-text);
  }

  .entree.active::before {
    content: '';
    position: absolute;
    left: -12px;
    top: 50%;
    transform: translateY(-50%);
    width: 2px;
    height: 14px;
    background: var(--color-accent);
    border-radius: 1px;
  }

  .libelle {
    max-width: 240px;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    transition: max-width var(--transition-slow) var(--ease-smooth);
  }

  .libelle.deux {
    display: flex;
    flex-direction: column;
    gap: 1px;
    line-height: 1.3;
  }

  .nom {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .compte {
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    color: var(--color-text-muted);
  }

  /* Le cœur occupe la MÊME case de 28 px que la mosaïque d'une playlist : deux largeurs
     d'icône dans une liste décalent tous les libellés d'une ligne à l'autre. */
  .coeur {
    width: 28px;
    height: 28px;
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .coeur svg {
    width: 15px;
    height: 15px;
  }

  .section {
    padding: var(--sp-md) var(--sp-base) var(--sp-xs);
  }

  .titre-section {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--sp-sm);
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  .plus {
    width: 20px;
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-sm);
    color: var(--color-text-muted);
    flex: 0 0 auto;
  }

  .plus svg { width: 14px; height: 14px; }

  .plus:hover {
    background: var(--glass-md);
    color: var(--color-text);
  }

  .aucune {
    padding: var(--sp-sm) var(--sp-base);
    font-size: var(--fs-body);
    color: var(--color-text-muted);
  }

  .indexation {
    flex: 0 0 auto;
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: var(--sp-md) var(--sp-base);
    border-top: 1px solid var(--glass-border);
    font-size: var(--fs-small);
    color: var(--color-text-muted);
  }

  .indexation .libelle {
    display: flex;
    align-items: center;
    gap: var(--sp-sm);
  }

  .indexation .quoi {
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
  }

  .pouls {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--color-accent);
    animation: pouls 1.6s var(--ease-smooth) infinite;
  }

  @keyframes pouls {
    0%, 100% { opacity: 0.25; }
    50% { opacity: 1; }
  }

  @media (prefers-reduced-motion: reduce) {
    .libelle {
      transition: none;
    }

    .pouls {
      animation: none;
      opacity: 1;
    }
  }
</style>
