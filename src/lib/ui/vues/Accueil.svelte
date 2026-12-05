<script lang="ts">
  // L'accueil, **à la structure de la planche `Main`**.
  //
  // Ce qui a changé le 2026-12-02 : la planche pose SIX blocs — la rangée de recherche, la
  // bande « Now Playing », puis quatre sections. La version d'avant en avait deux, et aucun
  // des deux ne portait le nom de la planche : « Jump back in » et « From your library » au
  // lieu de « Recently Added », « Recently Played », « Top Artists » et « Mixes ».
  //
  // **Les quatre sections sont des questions différentes posées à la même bibliothèque**, et
  // c'est ce qui justifie qu'il y en ait quatre plutôt qu'une grille :
  //   Recently Added  — ce que le dernier scan a trouvé. Vient de la base (`ajoutee_le`).
  //   Recently Played — ce qu'on a lancé ici. Vient du relevé local (`ui/ecoutes`).
  //   Top Artists     — qui occupe le plus de place. Vient du regroupement.
  //   Mixes           — trois sélections calculées (`library/melanges`).
  //
  // **La home s'affiche complète, sans flash ni état partiel** (V001). En V1, le scan
  // déclenchait un rechargement inconditionnel qui entrait en course avec le premier rendu.
  // Ici le rechargement est conditionnel côté dépôt (V004), et l'écran attend que la
  // bibliothèque soit chargée avant de choisir entre « vide » et « remplie ».
  import BandeLecture from '../coquille/BandeLecture.svelte';
  import BlocErreur from '../composants/BlocErreur.svelte';
  import Bouton from '../composants/Bouton.svelte';
  import Carrousel from '../composants/Carrousel.svelte';
  import CarteAlbum from '../composants/CarteAlbum.svelte';
  import CartesMelange from '../composants/CartesMelange.svelte';
  import EnteteAccueil from '../coquille/EnteteAccueil.svelte';
  import EtatVide from '../composants/EtatVide.svelte';
  import Pochette from '../composants/Pochette.svelte';
  import { toutesLesPistes, estChargee } from '../../library/etat.svelte';
  import { grouperEnAlbums, grouperParArtiste, type Album, type Artiste } from '../../library/groupement';
  import { melangesDe } from '../../library/melanges';
  import { albumsRecents } from '../ecoutes.svelte';
  import { aller, allerALAlbum } from '../../etat/vue.svelte';
  import { ouvrirLePanneau } from '../../etat/panneau.svelte';
  import { ouvrirLeRetour } from '../../etat/retour.svelte';
  import { gestes } from '../gestes';
  import { cibleDAlbum, cibleDArtiste } from '../cibles';
  import type { EtatLecture, Track } from '../../../ipc/client';

  interface Props {
    etat: EtatLecture;
    piste: Track | null;
    /** Ce qui a empêché la bibliothèque de se charger, s'il y a eu quelque chose. */
    erreur?: string | null;
    /** Les clés d'album les plus récemment entrées en bibliothèque, venues de la base. */
    recemment?: readonly string[];
    onjouerPause: () => void;
  }

  let { etat, piste, erreur = null, recemment = [], onjouerPause }: Props = $props();

  const albums = $derived(grouperEnAlbums(toutesLesPistes()));
  const parCle = $derived(new Map(albums.map((a) => [a.cle, a])));

  /** Ce que le dernier scan a trouvé. L'ordre vient de la base (`ajoutee_le DESC`) : le
   *  frontend ne le recalcule pas, il ne pourrait pas — la date n'est pas sur la piste. */
  const ajoutes = $derived(
    recemment.map((cle) => parCle.get(cle)).filter((a) => a !== undefined).slice(0, 12),
  );

  /** Ce qu'on a lancé sur cette machine, le plus récent d'abord. Six au plus : la planche en
   *  met six dans sa grille de trois colonnes. */
  const joues = $derived(
    albumsRecents().map((cle) => parCle.get(cle)).filter((a) => a !== undefined).slice(0, 6),
  );

  /** Les artistes qui occupent le plus de place, mesurée en albums puis en pistes. Dix : de
   *  quoi remplir la rangée sans qu'elle devienne la vue « Artistes ». */
  const tetes = $derived(
    [...grouperParArtiste(toutesLesPistes())]
      .sort((a, b) => b.albums.length - a.albums.length || b.pistes.length - a.pistes.length)
      .slice(0, 10),
  );

  const melanges = $derived(melangesDe(albums, toutesLesPistes(), new Set(albumsRecents())));

  /** Le clic du carrousel « Recently Added » : OUVRIR. Ce qui vient d'arriver se regarde
   *  avant de s'écouter, et c'est ce que V1 faisait de ses cartes d'album. */
  function auClic(liste: readonly { cle: string }[], e: MouseEvent): void {
    const carte = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-index]');
    if (!carte) return;
    const album = liste[Number(carte.dataset.index)];
    if (album) allerALAlbum(album);
  }

  /**
   * **« Recently Played » LANCE, elle ne navigue pas.** C'est le comportement de V1 : là-bas
   * la section listait des PISTES et son délégué de clic appelait `app.playTrack(...)`
   * (`noir-tauri/src/views.js`, grille `.recent-track-item`). L'ouverture de la page album
   * était un défaut d'ici, pas un choix repris.
   *
   * La nuance qui reste : ici l'entrée est un ALBUM et non une piste, donc « lancer » veut
   * dire démarrer à sa première piste. L'ordre est celui que le backend sert
   * (`ORDER BY cle_album, disque, piste, path`, `library/repository.rs`), que `grouperEnAlbums`
   * ne retouche pas — c'est exactement la liste que la page de l'album joue avec son bouton
   * « Play album ». L'origine est le nom du disque, comme partout ailleurs où un album entier
   * part (`Album.svelte`, et `jouerAlbum` dans `actions-de-menu.ts`).
   *
   * **Ce que ce clic ne fait plus**, et il faut le dire : il n'ouvre plus la page de l'album.
   * Le menu d'album n'offre pas de « Go to album » — il a trois verbes, aucun de navigation
   * — donc la page reste accessible par « Recently Added », la vue Albums, la recherche, et
   * « Go to album » sur le menu d'une piste.
   */
  function auClicJoue(e: MouseEvent): void {
    const carte = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-index]');
    const album = carte ? joues[Number(carte.dataset.index)] : undefined;
    if (album) gestes.jouer(album.pistes, 0, album.nom);
  }

  /** Les deux rangées d'albums de l'accueil ouvrent le même menu que la grille des albums. */
  function auMenuAlbum(liste: readonly Album[], e: MouseEvent): void {
    const carte = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-index]');
    const album = carte ? liste[Number(carte.dataset.index)] : undefined;
    if (!album) return;
    e.preventDefault();
    gestes.ouvrirLeMenu(cibleDAlbum(album), e);
  }

  /** Les ronds de « Top Artists » : pas de délégation, ils sont dix et portent leur artiste. */
  function auMenuArtiste(artiste: Artiste, e: MouseEvent): void {
    e.preventDefault();
    gestes.ouvrirLeMenu(cibleDArtiste(artiste), e);
  }
</script>

<div class="accueil">
  <EnteteAccueil
    onreglages={() => ouvrirLePanneau('reglages')}
    onretour={ouvrirLeRetour}
    onchoisir={(t) => {
      if (t.cible.nom === 'album') aller({ nom: 'album', cle: t.cible.cle });
      else if (t.cible.nom === 'artiste') aller({ nom: 'artiste', artiste: t.cible.artiste });
      else gestes.jouer([t.cible.piste], 0, 'Search');
    }}
  />

  {#if piste}
    <BandeLecture {piste} {etat} entete={etat.en_lecture ? 'Now Playing' : 'Resume'} {onjouerPause} />
  {/if}

  {#if !estChargee() && erreur !== null}
    <!-- **Aucun état sans sortie.** Sans ce bloc, une bibliothèque qui ne se charge pas laisse
         un écran NOIR et muet : ni titre, ni cause, ni bouton. C'est le cul-de-sac que V1 avait
         au premier lancement, et je l'avais reproduit — vu à l'écran, pas en lisant le code. -->
    <div class="panne">
      <BlocErreur
        cause="Hean could not read its library."
        geste="The database lives in Application Support. If this keeps happening, quitting and reopening Hean rebuilds the connection."
        brut={erreur}
      >
        {#snippet issue()}
          <Bouton variante="primaire" onclick={() => ouvrirLePanneau('reglages')}>Open settings</Bouton>
        {/snippet}
      </BlocErreur>
    </div>
  {:else if estChargee() && albums.length === 0}
    <EtatVide
      titre="Your library is empty"
      cause="Hean plays the files you already own. Point it at a folder on this Mac or at a share on your NAS, and it will index what's there."
    >
      {#snippet issue()}
        <Bouton variante="primaire" onclick={() => ouvrirLePanneau('reglages')}>Add music</Bouton>
      {/snippet}
    </EtatVide>
  {:else if albums.length > 0}
    {#if ajoutes.length > 0}
      <span class="legende">Recent</span>
      <h2>Recently Added</h2>
      <div onclick={(e) => auClic(ajoutes, e)} oncontextmenu={(e) => auMenuAlbum(ajoutes, e)} role="presentation">
        <Carrousel>
          {#snippet enfants()}
            {#each ajoutes as album, i (album.cle)}
              <CarteAlbum {album} index={i} taille={180} />
            {/each}
          {/snippet}
        </Carrousel>
      </div>
    {/if}

    {#if joues.length > 0}
      <h2>Recently Played</h2>
      <div class="grille" onclick={auClicJoue} oncontextmenu={(e) => auMenuAlbum(joues, e)} role="presentation">
        {#each joues as album, i (album.cle)}
          <button type="button" class="ligne" data-index={i}>
            <span class="vignette">
              <Pochette
                cle={album.cle}
                genre="album"
                chemins={album.pistes.map((p) => p.path)}
                taille={48}
                nom={album.nom}
                rayon="var(--radius-sm)"
              />
            </span>
            <span class="deux">
              <span class="l1">{album.nom}</span>
              <span class="l2">{album.pistes[0]?.album_artiste?.trim() || album.pistes[0]?.artiste || ''}</span>
            </span>
          </button>
        {/each}
      </div>
    {/if}

    {#if tetes.length > 0}
      <h2>Top Artists</h2>
      <Carrousel>
        {#snippet enfants()}
          {#each tetes as artiste (artiste.nom)}
            <button
              type="button"
              class="rond"
              onclick={() => aller({ nom: 'artiste', artiste: artiste.nom })}
              oncontextmenu={(e) => auMenuArtiste(artiste, e)}
            >
              <span class="cercle">
                <Pochette
                  cle={artiste.albums[0]?.cle ?? ''}
                  genre="album"
                  chemins={artiste.pistes.map((p) => p.path)}
                  taille={120}
                  nom={artiste.nom}
                  rayon="50%"
                />
              </span>
              <span class="nom">{artiste.nom}</span>
              <span class="combien">{artiste.albums.length === 1 ? '1 album' : `${artiste.albums.length} albums`}</span>
            </button>
          {/each}
        {/snippet}
      </Carrousel>
    {/if}

    {#if melanges.length > 0}
      <h2>Mixes</h2>
      <CartesMelange {melanges} onjouer={(m) => gestes.jouer(m.pistes, 0, m.nom)} />
    {/if}
  {/if}
</div>

<style>
  /* `0 30px 32px` : la mesure de la planche pour la zone de contenu de l'accueil. */
  .accueil {
    padding: 0 30px 32px;
  }

  .panne {
    max-width: 640px;
  }

  .legende {
    display: block;
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.28em;
    text-transform: uppercase;
    color: var(--color-text-muted);
    margin-bottom: 10px;
  }

  h2 {
    margin: 0 0 var(--sp-base);
    font-family: var(--font-sans);
    font-size: var(--fs-section-title);
    font-weight: 600;
    letter-spacing: -0.02em;
  }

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

  .rond {
    width: 120px;
    text-align: center;
  }

  .cercle {
    display: block;
    width: 120px;
    height: 120px;
    margin-bottom: 10px;
    border-radius: 50%;
    overflow: hidden;
    transition: transform 0.3s var(--ease-out-expo);
  }

  .rond:hover .cercle {
    transform: scale(1.04);
  }

  .nom {
    display: block;
    font-size: var(--fs-body);
    color: var(--color-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .combien {
    display: block;
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    color: var(--color-text-muted);
    font-variant-numeric: tabular-nums;
  }

  @media (prefers-reduced-motion: reduce) {
    .cercle,
    .rond:hover .cercle {
      transition: none;
      transform: none;
    }
  }
</style>
