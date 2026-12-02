<script lang="ts">
  // La page d'un artiste : sa discographie, puis ses pistes isolées.
  //
  // **Pas de bandeau dégradé ici** : la page a déjà sa signature par le filigrane, et le
  // bandeau est réservé aux albums.
  //
  // **La section des pistes isolées fait toute la largeur** (V010). En V1 elle héritait d'une
  // grille et se retrouvait coincée dans une colonne.
  import CarteAlbum from '../composants/CarteAlbum.svelte';
  import LignePiste from '../composants/LignePiste.svelte';
  import Bouton from '../composants/Bouton.svelte';
  import EtatVide from '../composants/EtatVide.svelte';
  import { bibliotheque } from '../../library/etat';
  import { estFavorite } from '../../library/collections.svelte';
  import { grouperParArtiste } from '../../library/groupement';
  import { allerALAlbum } from '../../etat/vue.svelte';
  import { gestes } from '../gestes';
  import { compte } from '../affichage';

  interface Props {
    artiste: string;
    enLecture: string | null;
  }

  let { artiste, enLecture }: Props = $props();

  const trouve = $derived(grouperParArtiste(bibliotheque.pistes).find((a) => a.nom === artiste));
  const albums = $derived(trouve?.albums ?? []);
  /** Les pistes dont l'album ne compte qu'un morceau : elles n'ont pas de disque à elles. */
  const isolees = $derived(albums.filter((a) => a.pistes.length === 1).flatMap((a) => a.pistes));
  const vrais = $derived(albums.filter((a) => a.pistes.length > 1));

  function auClicAlbum(e: MouseEvent): void {
    const carte = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-index]');
    if (!carte) return;
    const album = vrais[Number(carte.dataset.index)];
    if (album) allerALAlbum(album);
  }

  function auGeste(e: MouseEvent): void {
    const cible = e.target as HTMLElement | null;
    const porteur = cible?.closest<HTMLElement>('[data-action]');
    const ligne = cible?.closest<HTMLElement>('[data-index]');
    if (!porteur || !ligne) return;
    const index = Number(ligne.dataset.index);
    const piste = isolees[index];
    if (!piste) return;
    const action = porteur.dataset.action;
    if (action === 'favori') gestes.basculerFavori(piste.path);
    else if (action === 'file') gestes.ajouterALaFile([piste]);
    else if (action === 'menu') gestes.ouvrirLeMenu({ genre: 'piste', pistes: [piste], index }, e);
    else if (e.detail >= 2) gestes.jouer(isolees, index, artiste);
  }
</script>

{#if !trouve}
  <EtatVide titre="This artist is gone" cause="They may have left the library with their files." />
{:else}
  <div class="page">
    <span class="filigrane" aria-hidden="true">{trouve.nom}</span>

    <header>
      <h1>{trouve.nom}</h1>
      <p class="meta">
        {compte(vrais.length, 'album')}
        <span class="pt">·</span>
        {compte(trouve.pistes.length, 'track')}
      </p>
      <div class="actions">
        <Bouton variante="primaire" onclick={() => gestes.jouer(trouve.pistes, 0, trouve.nom)}>
          <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>
          Play all
        </Bouton>
        <Bouton onclick={() => gestes.ajouterALaFile(trouve.pistes)}>Add to queue</Bouton>
      </div>
    </header>

    {#if vrais.length > 0}
      <h2>Albums</h2>
      <div class="grille" onclick={auClicAlbum} role="presentation">
        {#each vrais as album, i (album.cle)}
          <CarteAlbum {album} index={i} taille={160} />
        {/each}
      </div>
    {/if}

    {#if isolees.length > 0}
      <h2>Single tracks</h2>
      <div class="liste" onclick={auGeste} role="presentation">
        {#each isolees as piste, i (piste.path)}
          <LignePiste
            {piste}
            numero={i + 1}
            index={i}
            enLecture={piste.path === enLecture}
            favorite={estFavorite(piste.path)}
          />
        {/each}
      </div>
    {/if}
  </div>
{/if}

<style>
  .page {
    position: relative;
    padding-bottom: var(--sp-3xl);
    isolation: isolate;
  }

  .filigrane {
    position: absolute;
    top: 0;
    left: var(--sp-xl);
    right: var(--sp-xl);
    z-index: -1;
    font-size: clamp(140px, 22vw, 260px);
    font-weight: 700;
    line-height: 0.82;
    text-transform: uppercase;
    letter-spacing: -0.03em;
    white-space: nowrap;
    overflow: hidden;
    pointer-events: none;
    /* Sans photo d'artiste, la couleur de repli est le gris du système : le filigrane se lit
       comme un relief, pas comme une couleur. */
    background: linear-gradient(135deg, var(--glass-hi), var(--glass-xs));
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
  }

  header {
    display: flex;
    flex-direction: column;
    gap: var(--sp-sm);
    padding: 140px var(--sp-xl) var(--sp-xl);
  }

  h1 {
    margin: 0;
    font-size: var(--fs-page-title);
    font-weight: 600;
  }

  h2 {
    margin: 0;
    padding: var(--sp-lg) var(--sp-xl) var(--sp-md);
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.18em;
    text-transform: uppercase;
    font-weight: 500;
    color: var(--color-text-muted);
  }

  .meta {
    margin: 0;
    display: flex;
    gap: var(--sp-sm);
    font-size: var(--fs-body);
    color: var(--color-text-muted);
  }

  .pt { color: var(--color-text-faint); }

  .actions {
    display: flex;
    gap: var(--sp-sm);
    margin-top: var(--sp-sm);
  }

  .actions :global(svg) { width: 12px; height: 12px; }

  .grille {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
    gap: var(--sp-xl) var(--sp-base);
    padding: 0 var(--sp-xl);
    justify-items: start;
  }

  /* La section des pistes isolées fait toute la largeur : elle n'hérite d'aucune grille. */
  .liste {
    padding: 0;
    width: 100%;
  }
</style>
