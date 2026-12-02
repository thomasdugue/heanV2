<script lang="ts">
  // La grille des albums.
  //
  // ⚠️ **Un défaut relevé sur la cible de parité, non reproduit sur les planches** : la
  // première vignette de la grille débordait, son titre commençait hors de la carte. Trois
  // cartes ne suffisent pas à provoquer le cas ; la grille complète, si. À vérifier ici.
  //
  // La grille est en `auto-fill` : les colonnes suivent la largeur disponible, et ne
  // dépendent donc pas d'un palier de media query qui finirait par mentir.
  import CarteAlbum from '../composants/CarteAlbum.svelte';
  import EnteteVue from './EnteteVue.svelte';
  import EtatVide from '../composants/EtatVide.svelte';
  import { grouperEnAlbums, type Album } from '../../library/groupement';
  import { bibliotheque } from '../../library/etat';
  import { allerALAlbum } from '../../etat/vue.svelte';
  import { compte } from '../affichage';

  const TRIS = [
    { id: 'album', libelle: 'Album A → Z' },
    { id: 'artiste', libelle: 'Artist A → Z' },
    { id: 'recents', libelle: 'Recently added' },
    { id: 'pistes', libelle: 'Most tracks' },
  ] as const;

  let tri = $state<string>('album');

  const albums = $derived.by(() => {
    const tous = grouperEnAlbums(bibliotheque.pistes);
    const copie = [...tous];
    if (tri === 'artiste') {
      copie.sort((a, b) => nomArtiste(a).localeCompare(nomArtiste(b)) || a.nom.localeCompare(b.nom));
    } else if (tri === 'pistes') {
      copie.sort((a, b) => b.pistes.length - a.pistes.length || a.nom.localeCompare(b.nom));
    } else if (tri === 'recents') {
      // « Récemment ajouté » n'a pas de date sur le fil IPC : la bibliothèque est triée par
      // album côté SQL, donc le plus récent n'est pas déductible. On trie par année de
      // parution, qui est l'approximation la plus proche et la seule honnête ici. L'ordre
      // d'ajout demanderait une colonne de plus sur le fil — c'est noté, pas deviné.
      copie.sort((a, b) => (b.pistes[0]?.annee ?? 0) - (a.pistes[0]?.annee ?? 0));
    }
    return copie;
  });

  function nomArtiste(a: Album): string {
    return a.pistes[0]?.album_artiste?.trim() || a.pistes[0]?.artiste || '';
  }

  function auClic(e: MouseEvent): void {
    const carte = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-index]');
    if (!carte) return;
    const album = albums[Number(carte.dataset.index)];
    if (album) allerALAlbum(album);
  }
</script>

<EnteteVue
  titre="Albums"
  compte={compte(albums.length, 'album')}
  tris={TRIS}
  triActif={tri}
  ontrier={(id) => (tri = id)}
/>

{#if albums.length === 0}
  <EtatVide
    titre="No albums yet"
    cause="Albums appear once a folder or a network share has been scanned."
  />
{:else}
  <div class="grille" onclick={auClic} role="presentation">
    {#each albums as album, i (album.cle)}
      <CarteAlbum {album} index={i} />
    {/each}
  </div>
{/if}

<style>
  .grille {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
    gap: var(--sp-xl) var(--sp-base);
    padding: var(--sp-sm) var(--sp-xl) var(--sp-3xl);
    /* `min-width: 0` sur les éléments de grille : sans lui, un titre long élargit sa colonne
       et toute la rangée suit — c'est la famille du défaut de débordement relevé en revue. */
    justify-items: start;
  }

  .grille > :global(*) {
    min-width: 0;
    max-width: 100%;
  }
</style>
