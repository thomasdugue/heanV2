<script lang="ts">
  // Une carte de la grille d'albums : pochette carrée, titre, artiste.
  //
  // **La carte se soulève ; elle ne s'agrandit presque pas.** `translateY(-6px) scale(1.02)`
  // en 0,3 s mesurées sur `ease-out-expo`, ombre à deux couches, et la pochette gagne un peu de
  // lumière. Les valeurs viennent de V1.
  //
  // Le titre et l'artiste sont tronqués sur UNE ligne : sur deux, les cartes d'une rangée
  // n'auraient pas la même hauteur.
  import Pochette from './Pochette.svelte';
  import type { Album } from '../../library/groupement';

  interface Props {
    album: Album;
    taille?: number;
    index: number;
  }

  let { album, taille = 180, index }: Props = $props();

  /** L'artiste affiché : l'album artist quand il existe. Sur une compilation, l'artiste de
   *  la première piste serait un invité choisi au hasard. */
  const artiste = $derived(album.pistes[0]?.album_artiste?.trim() || album.pistes[0]?.artiste || '');
  const chemins = $derived(album.pistes.map((p) => p.path));
</script>

<button type="button" class="carte" data-index={index} data-action="ouvrir" style:--c-taille="{taille}px">
  <Pochette cle={album.cle} genre="album" {chemins} {taille} nom={album.nom} />
  <span class="titre">{album.nom}</span>
  <span class="artiste">{artiste}</span>
</button>

<style>
  .carte {
    width: var(--c-taille, 180px);
    display: flex;
    flex-direction: column;
    gap: var(--sp-sm);
    padding: 0;
    text-align: left;
    border-radius: var(--radius-lg);
    transition:
      transform 0.3s var(--ease-out-expo),
      box-shadow 0.3s var(--ease-out-expo);
  }

  .carte:hover {
    transform: translateY(-6px) scale(1.02);
    box-shadow:
      0 18px 40px var(--fond-plaque),
      0 0 0 1px var(--glass-lo);
  }

  .carte:hover :global(img) {
    filter: brightness(1.08) contrast(1.02);
  }

  .titre {
    font-size: var(--fs-label);
    font-weight: 500;
    color: var(--color-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* `color-text-dimmed` donne 3,4:1, sous le seuil de 4,5:1 — valeur de V1 conservée, défaut
     signalé dans le système de design. Le nom de l'artiste porte autant d'information que le
     titre dans une grille ; c'est une décision à reprendre. */
  .artiste {
    font-size: var(--fs-body);
    color: var(--color-text-dimmed);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  @media (prefers-reduced-motion: reduce) {
    .carte:hover {
      transform: none;
    }
  }
</style>
