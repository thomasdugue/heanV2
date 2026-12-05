<script lang="ts">
  // La page d'un artiste : sa discographie, puis ses pistes isolées.
  //
  // **Pas de bandeau dégradé ici** : la page a déjà sa signature par le filigrane, et le
  // bandeau est réservé aux albums.
  //
  // **La section des pistes isolées fait toute la largeur** (V010). En V1 elle héritait d'une
  // grille et se retrouvait coincée dans une colonne.
  import BarreOutils from '../coquille/BarreOutils.svelte';
  import CarteAlbum from '../composants/CarteAlbum.svelte';
  import Pochette from '../composants/Pochette.svelte';
  import LignePiste from '../composants/LignePiste.svelte';
  import Bouton from '../composants/Bouton.svelte';
  import EtatVide from '../composants/EtatVide.svelte';
  import { toutesLesPistes } from '../../library/etat.svelte';
  import { estFavorite } from '../../library/collections.svelte';
  import { grouperParArtiste } from '../../library/groupement';
  import { allerALAlbum, peutRevenir, revenir } from '../../etat/vue.svelte';
  import { ouvrirLePanneau } from '../../etat/panneau.svelte';
  import { ouvrirLeRetour } from '../../etat/retour.svelte';
  import { gestes } from '../gestes';
  import { saisir } from '../glisser.svelte';
  import { cibleDAlbum, cibleDArtiste } from '../cibles';
  import { duree } from '../affichage';

  interface Props {
    artiste: string;
    enLecture: string | null;
  }

  let { artiste, enLecture }: Props = $props();

  let saisie = $state('');

  const trouve = $derived(grouperParArtiste(toutesLesPistes()).find((a) => a.nom === artiste));
  const albums = $derived(trouve?.albums ?? []);
  /** Les pistes dont l'album ne compte qu'un morceau : elles n'ont pas de disque à elles. */
  const isolees = $derived(albums.filter((a) => a.pistes.length === 1).flatMap((a) => a.pistes));
  const vrais = $derived(albums.filter((a) => a.pistes.length > 1));
  const total = $derived((trouve?.pistes ?? []).reduce((n, p) => n + p.duree_ms, 0));

  /** Les trois nombres de la planche, en colonnes : la valeur au-dessus, l'unité dessous. */
  const chiffres = $derived([
    { v: vrais.length.toLocaleString('en-US'), u: vrais.length === 1 ? 'album' : 'albums' },
    { v: (trouve?.pistes.length ?? 0).toLocaleString('en-US'), u: 'tracks' },
    { v: duree(total), u: 'total' },
  ]);

  function auClicAlbum(e: MouseEvent): void {
    const album = albumSousLePointeur(e);
    if (album) allerALAlbum(album);
  }

  /** Une carte de la discographie ouvre le menu d'ALBUM, comme dans la grille des albums. */
  function auMenuAlbum(e: MouseEvent): void {
    const album = albumSousLePointeur(e);
    if (!album) return;
    e.preventDefault();
    gestes.ouvrirLeMenu(cibleDAlbum(album), e);
  }

  function albumSousLePointeur(e: MouseEvent): (typeof vrais)[number] | undefined {
    const carte = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-index]');
    return carte ? vrais[Number(carte.dataset.index)] : undefined;
  }

  /** L'en-tête porte le menu de l'ARTISTE — « Play all », « Add to queue » : celui de V1. */
  function auMenuArtiste(e: MouseEvent): void {
    if (!trouve) return;
    e.preventDefault();
    gestes.ouvrirLeMenu(cibleDArtiste(trouve), e);
  }

  /** Un `mousedown` sur une ligne arme le glissement vers une playlist (V005, PLAT-4). */
  function auPresse(e: MouseEvent): void {
    const ligne = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-index]');
    const piste = ligne ? isolees[Number(ligne.dataset.index)] : undefined;
    if (piste) saisir([piste], e);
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

    <div class="outils">
      <BarreOutils
        id="q-artiste"
        invite="Search tracks, albums, artists"
        bind:valeur={saisie}
        onreglages={() => ouvrirLePanneau('reglages')}
        onretour={ouvrirLeRetour}
      />
    </div>

    {#if peutRevenir()}
      <button type="button" class="retour" title="Back" aria-label="Back" onclick={revenir}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m15 18-6-6 6-6" />
        </svg>
      </button>
    {/if}

    <header oncontextmenu={auMenuArtiste} role="presentation">
      <!-- Le rond de la planche : la pochette du premier album, faute de photo d'artiste —
           rien dans la bibliothèque n'en porte, et V1 faisait déjà ainsi. -->
      <span class="rond">
        <Pochette
          cle={vrais[0]?.cle ?? trouve.nom}
          genre="album"
          chemins={vrais[0]?.pistes.map((p) => p.path) ?? []}
          taille={160}
          nom={trouve.nom}
          rayon="50%"
        />
      </span>
      <div class="textes">
        <span class="sur">Artist</span>
        <h1>{trouve.nom}</h1>
        <div class="chiffres">
          {#each chiffres as c (c.u)}
            <span class="chiffre"><span class="v">{c.v}</span> <span class="u">{c.u}</span></span>
          {/each}
        </div>
      <div class="actions">
        <Bouton variante="primaire" onclick={() => gestes.jouer(trouve.pistes, 0, trouve.nom)}>
          <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>
          Play all
        </Bouton>
        <Bouton onclick={() => gestes.jouer(trouve.pistes, Math.floor(Math.random() * trouve.pistes.length), trouve.nom)}>Shuffle</Bouton>
        <Bouton onclick={() => gestes.ajouterALaFile(trouve.pistes)}>Add to queue</Bouton>
      </div>
      </div>
    </header>

    {#if vrais.length > 0}
      <h2>Albums</h2>
      <div class="grille" onclick={auClicAlbum} oncontextmenu={auMenuAlbum} role="presentation">
        {#each vrais as album, i (album.cle)}
          <CarteAlbum {album} index={i} taille={160} />
        {/each}
      </div>
    {/if}

    {#if isolees.length > 0}
      <h2>Single tracks</h2>
      <div class="liste" onclick={auGeste} onmousedown={auPresse} role="presentation">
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

  .outils {
    padding: var(--sp-lg) 30px 0;
  }

  .retour {
    position: absolute;
    top: 76px;
    left: 30px;
    z-index: 2;
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-sm);
    border: 1px solid var(--glass-border);
    color: var(--color-text-muted);
    transition:
      color var(--transition-fast),
      border-color var(--transition-fast),
      background-color var(--transition-fast);
  }

  .retour svg { width: 16px; height: 16px; }

  .retour:hover {
    color: var(--color-text);
    background: var(--glass-md);
    border-color: var(--glass-hi);
  }

  header {
    display: flex;
    align-items: flex-end;
    gap: var(--sp-xl);
    padding: 64px 30px var(--sp-xl);
  }

  .rond {
    display: block;
    width: 160px;
    height: 160px;
    flex: 0 0 auto;
    border-radius: 50%;
    overflow: hidden;
  }

  .textes {
    display: flex;
    flex-direction: column;
    gap: var(--sp-sm);
    min-width: 0;
  }

  .sur {
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  h1 {
    margin: 0;
    font-family: var(--font-sans);
    font-size: var(--fs-page-title);
    font-weight: 600;
    letter-spacing: -0.02em;
  }

  /* Les trois nombres de la planche : la valeur en clair, l'unité en gris à côté. Ils
     remplacent la phrase « 18 albums · 214 tracks » parce qu'un nombre qu'on cherche se
     trouve plus vite dans une colonne que dans une phrase. */
  .chiffres {
    display: flex;
    gap: var(--sp-lg);
    flex-wrap: wrap;
  }

  .chiffre .v {
    font-family: var(--font-mono);
    font-size: var(--fs-subheading);
    font-weight: 600;
    color: var(--color-text);
    font-variant-numeric: tabular-nums;
  }

  .chiffre .u {
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.02em;
    text-transform: uppercase;
    color: var(--color-text-muted);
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
