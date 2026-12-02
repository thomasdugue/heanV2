<script lang="ts">
  // Une carte de la grille d'albums : pochette carrée, titre, artiste.
  //
  // **La carte se soulève ; elle ne s'agrandit presque pas.** `translateY(-6px) scale(1.02)`
  // en 0,3 s mesurées sur `ease-out-expo`, ombre à deux couches, et la pochette gagne un peu de
  // lumière. Les valeurs viennent de V1.
  //
  // Le titre et l'artiste sont tronqués sur UNE ligne : sur deux, les cartes d'une rangée
  // n'auraient pas la même hauteur.
  //
  // **Le badge de qualité est sur la carte**, et c'est la planche `Albums` qui l'y met. Il dit
  // ce que l'album contient de MIEUX : un disque en 24/192 avec une piste bonus en 16/44,1
  // reste un disque haute résolution, et c'est l'information qu'on cherche sur une grille.
  import BadgeQualite from './BadgeQualite.svelte';
  import Pochette from './Pochette.svelte';
  import type { Album } from '../../library/groupement';

  interface Props {
    album: Album;
    taille?: number;
    index: number;
    /** Le badge n'apparaît que là où la planche le pose : la grille des albums. */
    avecBadge?: boolean;
  }

  let { album, taille = 180, index, avecBadge = false }: Props = $props();

  /** Le meilleur échantillonnage de l'album, et la profondeur qui va avec. */
  const qualite = $derived.by(() => {
    let hz = 0;
    let bits = 0;
    for (const p of album.pistes) {
      const h = p.echantillonnage ?? 0;
      if (h > hz || (h === hz && (p.bits ?? 0) > bits)) {
        hz = h;
        bits = Math.max(bits, p.bits ?? 0);
      }
    }
    return { hz, bits };
  });

  /** L'artiste affiché : l'album artist quand il existe. Sur une compilation, l'artiste de
   *  la première piste serait un invité choisi au hasard. */
  const artiste = $derived(album.pistes[0]?.album_artiste?.trim() || album.pistes[0]?.artiste || '');
  const chemins = $derived(album.pistes.map((p) => p.path));
</script>

<button type="button" class="carte" data-index={index} data-action="ouvrir" style:--c-taille="{taille}px">
  <Pochette cle={album.cle} genre="album" {chemins} {taille} nom={album.nom} rayon="var(--radius-md)" />
  <span class="titre">{album.nom}</span>
  <span class="artiste">{artiste}</span>
  {#if avecBadge}
    <span class="badge">
      <BadgeQualite bits={qualite.bits > 0 ? qualite.bits : null} echantillonnage={qualite.hz > 0 ? qualite.hz : null} forme="longue" />
    </span>
  {/if}
</button>

<style>
  .carte {
    width: var(--c-taille, 180px);
    display: flex;
    flex-direction: column;
    gap: 2px;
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

  /* L'écart de la planche : 10 px sous la pochette, 2 entre le titre et l'artiste, 6 avant
     le badge. Un écart unique les aurait tous mis à la même distance, ce qui défait le
     groupe « titre + artiste ». */
  .carte :global(.pochette-cadre),
  .carte > :global(div:first-child) {
    margin-bottom: 8px;
  }

  .badge {
    display: block;
    margin-top: 6px;
  }

  .titre {
    font-size: var(--fs-subheading);
    font-weight: 500;
    color: var(--color-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* `color-text-muted` (5,6:1) et non `color-text-dimmed` (3,4:1, sous le seuil) : c'est la
     valeur des planches, et elle passe le contraste que l'autre ratait. Le défaut était
     signalé dans le système de design comme « valeur de V1 conservée » ; les planches l'ont
     tranché. */
  .artiste {
    font-size: var(--fs-body);
    color: var(--color-text-muted);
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
