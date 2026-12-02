<script lang="ts">
  // L'accueil : la bande de lecture, puis ce qu'on vient d'écouter, puis la bibliothèque.
  //
  // **La home s'affiche complète, sans flash ni état partiel** (V001). En V1, le scan
  // déclenchait un rechargement inconditionnel qui entrait en course avec le premier rendu.
  // Ici le rechargement est conditionnel côté dépôt (V004), et l'écran attend que la
  // bibliothèque soit chargée avant de choisir entre « vide » et « remplie ».
  //
  // **La grille de reprise fait 3 colonnes au-delà de 768 px, 2 entre 480 et 768, 1 en
  // dessous, 6 éléments au plus** (V002). Les carrousels, eux, s'étendent jusqu'au bord droit
  // sans faire gonfler la grille (V003) : c'est `min-width: 0` sur la zone de contenu qui le
  // tient, et il est posé dans `App.svelte`.
  import BandeLecture from '../coquille/BandeLecture.svelte';
  import CarteAlbum from '../composants/CarteAlbum.svelte';
  import EtatVide from '../composants/EtatVide.svelte';
  import Bouton from '../composants/Bouton.svelte';
  import BlocErreur from '../composants/BlocErreur.svelte';
  import { bibliotheque, estChargee } from '../../library/etat';
  import { grouperEnAlbums } from '../../library/groupement';
  import { albumsRecents } from '../ecoutes.svelte';
  import { aller, allerALAlbum } from '../../etat/vue.svelte';
  import { ouvrirLePanneau } from '../../etat/panneau.svelte';
  import { gestes } from '../gestes';
  import type { EtatLecture, Track } from '../../../ipc/client';

  interface Props {
    etat: EtatLecture;
    piste: Track | null;
    /** Ce qui a empêché la bibliothèque de se charger, s'il y a eu quelque chose. */
    erreur?: string | null;
    onjouerPause: () => void;
  }

  let { etat, piste, erreur = null, onjouerPause }: Props = $props();

  const albums = $derived(grouperEnAlbums(bibliotheque.pistes));
  const parCle = $derived(new Map(albums.map((a) => [a.cle, a])));

  /** Au plus six, et seulement ceux qui existent encore dans la bibliothèque. */
  const reprise = $derived(
    albumsRecents()
      .map((cle) => parCle.get(cle))
      .filter((a) => a !== undefined)
      .slice(0, 6),
  );

  /** Un choix stable pour la session : une sélection qui change à chaque rendu donnerait
   *  l'impression que l'écran clignote. L'ordre vient de la clé d'album, donc il est le même
   *  d'un rendu à l'autre et différent d'une bibliothèque à l'autre. */
  const parcourir = $derived([...albums].sort((a, b) => a.cle.localeCompare(b.cle)).slice(0, 12));

  function auClic(groupe: 'reprise' | 'parcourir', e: MouseEvent): void {
    const carte = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-index]');
    if (!carte) return;
    const liste = groupe === 'reprise' ? reprise : parcourir;
    const album = liste[Number(carte.dataset.index)];
    if (album) allerALAlbum(album);
  }
</script>

{#if piste}
  <BandeLecture
    {piste}
    {etat}
    entete={etat.en_lecture ? 'Now playing' : 'Resume'}
    {onjouerPause}
  />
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
  {#if reprise.length > 0}
    <section>
      <h2>Jump back in</h2>
      <div class="reprise" onclick={(e) => auClic('reprise', e)} role="presentation">
        {#each reprise as album, i (album.cle)}
          <CarteAlbum {album} index={i} taille={132} />
        {/each}
      </div>
    </section>
  {/if}

  <section>
    <h2>From your library</h2>
    <div class="carrousel" data-carrousel onclick={(e) => auClic('parcourir', e)} role="presentation">
      {#each parcourir as album, i (album.cle)}
        <CarteAlbum {album} index={i} taille={150} />
      {/each}
    </div>
  </section>

  <div class="tout">
    <Bouton onclick={() => aller({ nom: 'albums' })}>See all albums</Bouton>
    <Bouton onclick={() => gestes.jouer(bibliotheque.pistes, 0, 'All tracks')}>Play everything</Bouton>
  </div>
{/if}

<style>
  .panne {
    padding: var(--sp-xl);
    max-width: 640px;
  }

  section {
    padding-bottom: var(--sp-lg);
  }

  h2 {
    margin: 0;
    padding: var(--sp-md) var(--sp-xl);
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.18em;
    text-transform: uppercase;
    font-weight: 500;
    color: var(--color-text-muted);
  }

  /* Trois colonnes, deux, puis une. Les paliers sont ceux de V1 et ils sont vérifiés par le
     contrat anti-régression (V002). */
  .reprise {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--sp-base);
    padding: 0 var(--sp-xl);
  }

  @media (max-width: 768px) {
    .reprise {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 480px) {
    .reprise {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  /* Le carrousel s'étend jusqu'au bord droit : son rembourrage de fin est dans le flux, et
     il ne gonfle pas la grille parce que la zone de contenu porte `min-width: 0` (V003). */
  .carrousel {
    display: flex;
    gap: var(--sp-base);
    padding: 0 var(--sp-xl) var(--sp-sm);
    overflow-x: auto;
    scroll-snap-type: x proximity;
  }

  .carrousel > :global(*) {
    scroll-snap-align: start;
  }

  .tout {
    display: flex;
    gap: var(--sp-sm);
    padding: var(--sp-md) var(--sp-xl) var(--sp-3xl);
  }
</style>
