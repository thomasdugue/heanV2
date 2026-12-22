<script lang="ts">
  // Une ligne de la vue Pistes : 48 px, et **aucun écouteur d'événement**.
  //
  // C'est le composant le plus vu de l'application et le plus exigeant. La vue Pistes doit
  // tenir 60 images par seconde sur 10 000 pistes (V006) : elle recycle un pool de nœuds
  // fixe, l'item mesure exactement 48 px, et les clics passent par DÉLÉGATION sur le
  // conteneur. Cette ligne-ci ne porte donc pas de `onclick` — elle pose des `data-action`,
  // et son parent lit le plus proche au moment du clic. Soixante lignes qui portent chacune
  // quatre écouteurs, c'est deux cent quarante écouteurs à recréer à chaque défilement.
  //
  // **Le favori est toujours visible, les actions seulement au survol.** Le favori est un
  // ÉTAT du morceau : il doit se lire sans passer la souris. Les actions sont des actions.
  //
  // **Une action au survol porte un cadre dès qu'elle apparaît** — sans bordure ni fond,
  // elles étaient invisibles sur la pochette d'un bandeau coloré. Défaut relevé en revue.
  import BadgeQualite from './BadgeQualite.svelte';
  import type { Track } from '../../../ipc/client';
  import { duree } from '../affichage';

  interface Props {
    piste: Track;
    /** Le numéro affiché. Celui du tag quand il existe, sinon la position dans la liste. */
    numero: number | null;
    enLecture?: boolean;
    selectionnee?: boolean;
    favorite?: boolean;
    /** La position dans la liste affichée — ce que la délégation lit pour savoir qui a été
     *  cliqué. */
    index: number;
    /** `retirer` ajoute une troisième action : retirer de la file ou de cette playlist.
     *  Un menu dit le verbe du lieu où il s'ouvre, et V1 ne le faisait pas. */
    avecRetrait?: boolean;
    /** La colonne « Album ». La planche `Pistes` l'a, la planche `Album` non — sur la page
     *  d'un disque, répéter son nom douze fois ne dit rien. */
    avecAlbum?: boolean;
    /** La colonne « Artist ». Même raison : sur la page d'un disque, elle est déjà en titre. */
    avecArtiste?: boolean;
  }

  let {
    piste,
    numero,
    enLecture = false,
    selectionnee = false,
    favorite = false,
    index,
    avecRetrait = false,
    avecAlbum = false,
    avecArtiste = true,
  }: Props = $props();
</script>

<div
  class="ligne"
  class:avecAlbum
  class:sansArtiste={!avecArtiste}
  class:enLecture
  class:selectionnee
  data-index={index}
  data-action="jouer"
  role="row"
  tabindex="-1"
>
  <button
    type="button"
    class="fav"
    class:actif={favorite}
    data-action="favori"
    aria-label={favorite ? 'Remove from favorites' : 'Add to favorites'}
    aria-pressed={favorite}
  >
    <svg viewBox="0 0 24 24" fill={favorite ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  </button>

  {#if enLecture}
    <!-- Le numéro cède la place à l'égaliseur. Les deux disent deux choses différentes :
         l'égaliseur dit « ça joue », le liseré de gauche dit « c'est cette ligne ». -->
    <span class="eq" aria-label="Playing"><i></i><i></i><i></i><i></i></span>
  {:else}
    <span class="num">{numero ?? ''}</span>
  {/if}

  <span class="titre">{piste.titre}</span>
  {#if avecArtiste}<span class="artiste">{piste.artiste}</span>{/if}
  {#if avecAlbum}<span class="artiste">{piste.album}</span>{/if}
  <BadgeQualite bits={piste.bits} echantillonnage={piste.echantillonnage} />
  <span class="duree">{duree(piste.duree_ms)}</span>

  <span class="actions">
    <button type="button" class="act" data-action="file" title="Add to queue" aria-label="Add to queue">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M16 5H3" /><path d="M16 12H3" /><path d="M9 19H3" /><path d="m16 16-3 3 3 3" /><path d="M21 5v12a2 2 0 0 1-2 2h-6" />
      </svg>
    </button>
    {#if avecRetrait}
      <button type="button" class="act" data-action="retirer" title="Remove" aria-label="Remove from this list">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M18 6 6 18" /><path d="m6 6 12 12" />
        </svg>
      </button>
    {/if}
    <!-- Le déclencheur VISIBLE du menu contextuel. V1 n'ouvrait ces menus qu'au clic droit,
         sans aucun indice : les métadonnées éditables, l'album à rejoindre, rien ne le
         disait. Le clic droit reste, en second chemin. -->
    <button type="button" class="act" data-action="menu" title="More" aria-label="More actions">
      <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
        <circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" />
      </svg>
    </button>
  </span>
</div>

<style>
  .ligne {
    display: grid;
    /* Les colonnes de la planche `Pistes` : `22px 24px 1fr 150px 150px 124px 52px 84px`.
       Celle des actions fait 84 px et non 60 : trois boutons de 24 et deux écarts de 4, le
       prix du déclencheur visible de menu contextuel. */
    grid-template-columns: 22px 24px minmax(0, 1fr) 150px 124px 52px 84px;
    align-items: center;
    gap: 14px;
    /* 19 px à gauche et non 16 : les 16 de la planche, plus les 3 du liseré de la ligne en
       lecture, qui n'est plus une bordure (voir `.enLecture`). La géométrie ne bouge pas. */
    padding: 0 var(--sp-base) 0 19px;
    border-radius: var(--radius-sm);
    /* 48 px, et ce n'est pas négociable : la vue Pistes calcule ses positions dessus. */
    height: 48px;
    box-sizing: border-box;
    cursor: pointer;
  }

  .ligne.avecAlbum {
    grid-template-columns: 22px 24px minmax(0, 1fr) 150px 150px 124px 52px 84px;
  }

  .ligne.sansArtiste {
    grid-template-columns: 22px 24px minmax(0, 1fr) 124px 52px 84px;
  }

  /* Un survol de ligne est un VOILE, jamais une couleur. V1 posait un gris opaque, ce qui
     creusait un trou dans le bandeau coloré de la page album — et avait obligé à surcharger
     la règle là-bas avec un `!important`. Une seule valeur pour toutes les listes, et le
     voile tombe à un cran près du gris de V1 : voir le système de design. */
  .ligne:hover {
    background: var(--glass-md);
  }

  .ligne.selectionnee {
    background: var(--glass-hi);
  }

  /* Le liseré est PEINT, il n'est plus une bordure. Une bordure gauche de 3 px rabote le
     rayon de ce côté : le fond n'y était plus arrondi que de 4 − 3 = 1 px, et la ligne
     arrivait carrée à gauche et arrondie à droite. Une ombre interne, elle, est découpée
     par le rayon : les deux côtés s'arrondissent pareil. */
  .ligne.enLecture {
    background: var(--glass-hi);
    box-shadow: inset 3px 0 0 var(--color-accent);
  }

  .num,
  .duree {
    font-family: var(--font-mono);
    font-size: var(--fs-body);
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.02em;
    /* `color-text-muted` et non `faint` : V1 mettait le numéro et la durée à 2,7:1 de
       contraste — le texte le plus lu de l'application était le moins lisible. */
    color: var(--color-text-muted);
    text-align: right;
  }

  /* Un cran au-dessus de la durée, et c'est la planche qui le dit. La revue a mesuré le
     numéro, pas la durée : elle reste où elle est plutôt que de suivre par symétrie. */
  .num {
    font-size: var(--fs-label);
  }

  .titre {
    font-size: var(--fs-subheading);
    font-weight: 500;
    color: var(--color-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .artiste {
    font-size: var(--fs-body);
    color: var(--color-text-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .fav {
    width: 20px;
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--color-text-faint);
    transition: color var(--transition-fast);
  }

  .fav svg {
    width: 15px;
    height: 15px;
  }

  .fav.actif,
  .fav:hover {
    color: var(--color-accent);
  }

  .actions {
    display: flex;
    align-items: center;
    gap: 4px;
    justify-self: end;
  }

  .act {
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-sm);
    border: 1px solid var(--glass-hi);
    background: var(--glass-lo);
    color: var(--color-accent-hover);
    opacity: 0;
    transform: translateX(6px);
    transition:
      opacity var(--transition-fast),
      transform var(--transition-fast),
      background-color var(--transition-fast),
      border-color var(--transition-fast),
      color var(--transition-fast);
  }

  .act svg {
    width: 15px;
    height: 15px;
  }

  .ligne:hover .act,
  .ligne:focus-within .act {
    opacity: 1;
    transform: translateX(0);
  }

  /* Le second d'une paire entre 40 ms après le premier. Le décalage vient de V1. */
  .ligne:hover .act + .act {
    transition-delay: 40ms;
  }

  .act:hover {
    background: var(--glass-hi);
    border-color: var(--glass-hi);
    color: var(--color-accent);
  }

  /* L'égaliseur de la ligne en lecture tourne en continu, parce que la lecture est
     continue. C'est la seule animation permanente de l'application. */
  .eq {
    display: inline-flex;
    align-items: flex-end;
    justify-content: flex-end;
    gap: 2px;
    height: 11px;
  }

  .eq i {
    display: block;
    width: 2px;
    height: 11px;
    background: var(--color-accent);
    border-radius: 1px;
    transform-origin: bottom;
    animation: eq 1.05s cubic-bezier(0.42, 0, 0.58, 1) infinite;
  }

  .eq i:nth-child(1) { animation-delay: -0.1s; }
  .eq i:nth-child(2) { animation-delay: -0.45s; }
  .eq i:nth-child(3) { animation-delay: -0.7s; }
  .eq i:nth-child(4) { animation-delay: -0.25s; }

  @keyframes eq {
    0%, 100% { transform: scaleY(0.3); }
    50% { transform: scaleY(1); }
  }

  @media (prefers-reduced-motion: reduce) {
    .eq i {
      animation: none;
      transform: scaleY(0.6);
    }
  }
</style>
