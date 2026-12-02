<script lang="ts">
  // La navigation latérale, **à la géométrie de la planche `Main`**.
  //
  // La version d'avant était écrite contre le système de design sans que la planche ait été
  // ouverte : elle en avait les couleurs et les quatre niveaux de verre, aucune des mesures.
  // Relevé puis corrigé ici : rembourrage `16px 12px 20px` et non `8px`, écart de 2 px entre
  // les entrées et non 12, entrée à `9px 12px` au rayon de 4 px et non 8, icône de 14 px et
  // non 18, et la légende « LIBRARY » au-dessus des quatre vues, qui manquait.
  //
  // **L'élément actif se signale DEUX fois** : par son fond et par un liseré blanc de 2 × 14 px
  // posé en dehors de la zone. Le liseré est ce qui rend l'état lisible quand le verre se
  // confond avec l'arrière-plan — et les deux variables dont il dépend ont déjà manqué une
  // fois, utilisées 45 fois sans définition : l'élément actif était invisible, sans erreur.
  //
  // **Deux largeurs repliées, et ce n'est pas une incohérence.** Le repli au bouton fait 56 px,
  // la mesure de la planche ; le repli automatique sous 900 px en fait 48, celle que le contrat
  // anti-régression nomme (V016) parce que c'est celle de V1. Les confondre trahirait l'une.
  import IconeNav from '../composants/IconeNav.svelte';
  import Indexation from './Indexation.svelte';
  import Marque from '../composants/Marque.svelte';
  import PlaylistsLaterales from './PlaylistsLaterales.svelte';
  import { PRINCIPALES, aller, vue, type Vue } from '../../etat/vue.svelte';
  import * as largeurs from './largeur.svelte';

  interface Props {
    /** Le scan en cours, s'il y en a un : ce que le module d'indexation affiche. */
    scanEnCours?: string | null;
    onnouvellePlaylist: () => void;
    onmenuPlaylist: (id: number, e: MouseEvent) => void;
    /** Un fichier M3U choisi dans la liste des playlists. */
    onimporterM3U: (fichier: File) => void;
    /** « Add content » : la seule porte vers les réglages qui ne dépende pas de la lecture. */
    onajouterDuContenu: () => void;
    /** « Reindex » : relance le scan des dossiers déjà déclarés. */
    onreindexer: () => void;
  }

  let {
    scanEnCours = null,
    onnouvellePlaylist,
    onmenuPlaylist,
    onimporterM3U,
    onajouterDuContenu,
    onreindexer,
  }: Props = $props();

  let largeur = $state(largeurs.lire());
  let replieeAuBouton = $state(false);
  let etroite = $state(false);
  let poignee = $state(false);

  const repliee = $derived(replieeAuBouton || etroite);
  const courante = $derived(vue());

  function poserLaLargeur(valeur: number): void {
    largeur = largeurs.ecrire(valeur);
  }

  $effect(() => {
    // Le repli automatique est déclenché par `matchMedia` : sous 900 px de large, les
    // libellés disparaissent et les icônes restent (V016).
    const requete = window.matchMedia('(max-width: 900px)');
    const suivre = () => (etroite = requete.matches);
    suivre();
    requete.addEventListener('change', suivre);
    return () => requete.removeEventListener('change', suivre);
  });

  $effect(() => {
    if (!poignee) return;
    // Le glissement se suit sur la FENÊTRE et non sur la poignée : une souris qui sort de
    // l'élément pendant le geste ne doit pas l'interrompre. C'est aussi pourquoi le
    // drag & drop HTML5 n'est pas employé — il ne fonctionne pas dans la WebView (PLAT-4).
    const bouge = (e: MouseEvent) => poserLaLargeur(e.clientX);
    const lache = () => (poignee = false);
    window.addEventListener('mousemove', bouge);
    window.addEventListener('mouseup', lache);
    return () => {
      window.removeEventListener('mousemove', bouge);
      window.removeEventListener('mouseup', lache);
    };
  });

  function estActive(v: Vue['nom']): boolean {
    return courante.nom === v;
  }

  function largeurPosee(): string {
    if (etroite) return 'var(--l-sidebar-repliee)';
    if (replieeAuBouton) return 'var(--l-sidebar-pliee)';
    return `${largeur}px`;
  }
</script>

<nav class="barre" class:repliee style:width={largeurPosee()} aria-label="Library navigation">
  <div class="haut">
    <!-- La marque, puis le repli. Dans cet ordre : le logotype est la première chose que la
         planche pose, et son absence était la première chose vue à l'écran. -->
    <span class="marque" aria-hidden={repliee}>
      <Marque largeur={152} />
    </span>
    <button
      type="button"
      class="plier"
      aria-label={repliee ? 'Expand sidebar' : 'Collapse sidebar'}
      aria-expanded={!repliee}
      onclick={() => (replieeAuBouton = !repliee)}
    >
      <!-- Le glyphe de la planche : un panneau, et un chevron qui se retourne. Pas un menu
           hamburger — celui-ci dit ce que le bouton fait, l'autre disait « des lignes ». -->
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M9 4v16" />
        <path class="chevron" d="m16 10-2 2 2 2" />
      </svg>
    </button>
  </div>

  <span class="legende">Library</span>

  <ul class="principales">
    {#each PRINCIPALES as entree (entree.nom)}
      <li>
        <button
          type="button"
          class="entree"
          class:active={estActive(entree.nom)}
          aria-current={estActive(entree.nom) ? 'page' : undefined}
          title={repliee ? entree.libelle : undefined}
          onclick={() => aller({ nom: entree.nom } as Vue)}
        >
          <IconeNav vue={entree.nom as 'accueil' | 'albums' | 'artistes' | 'pistes'} />
          <span class="libelle">{entree.libelle}</span>
        </button>
      </li>
    {/each}
  </ul>

  <PlaylistsLaterales {repliee} {onnouvellePlaylist} {onmenuPlaylist} {onimporterM3U} />

  <Indexation {scanEnCours} {repliee} onajouter={onajouterDuContenu} {onreindexer} />

  {#if !repliee}
    <!-- La poignée de 8 px, et les flèches au clavier : un redimensionnement qui n'existe
         qu'à la souris est un contrôle que la tabulation ne voit pas.
         `role="slider"` et non `separator` : un séparateur focalisable est pourtant la forme
         ARIA juste, mais `svelte-check` la refuse comme non interactive. Un curseur porte les
         mêmes attributs — valeur, minimum, maximum, orientation — et les porte vraiment. -->
    <div
      class="poignee"
      class:tenue={poignee}
      role="slider"
      aria-label="Resize sidebar"
      aria-orientation="vertical"
      aria-valuenow={largeur}
      aria-valuemin={largeurs.MIN}
      aria-valuemax={largeurs.MAX}
      tabindex="0"
      onmousedown={() => (poignee = true)}
      onkeydown={(e) => {
        if (e.key === 'ArrowLeft') poserLaLargeur(largeur - 16);
        if (e.key === 'ArrowRight') poserLaLargeur(largeur + 16);
      }}
    ></div>
  {/if}
</nav>

<style>
  /* `16px 12px 20px` et un écart de 2 px : les mesures de la planche. Le rembourrage du haut
     s'y ajoute et ne s'y substitue pas — c'est la bande des boutons de fenêtre macOS, que la
     planche n'a pas à connaître puisqu'elle vit dans un navigateur. */
  .barre {
    position: relative;
    flex: 0 0 auto;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: var(--sp-base) var(--sp-md) var(--sp-lg);
    padding-top: calc(var(--l-titre) + var(--sp-base));
    background: var(--glass-bg);
    backdrop-filter: blur(16px) saturate(150%);
    border-right: 1px solid var(--glass-border);
    box-shadow: var(--shadow-inset);
    overflow: hidden;
    transition:
      width var(--transition-slow) var(--ease-smooth),
      padding var(--transition-slow) var(--ease-smooth);
  }

  .repliee {
    padding-left: var(--sp-xs);
    padding-right: var(--sp-xs);
    gap: var(--sp-xs);
  }

  .haut {
    display: flex;
    align-items: center;
    gap: var(--sp-sm);
    padding: 10px var(--sp-md) 26px;
    transition: padding var(--transition-slow) var(--ease-smooth);
  }

  .repliee .haut {
    justify-content: center;
    padding: 10px 0 var(--sp-lg);
  }

  /* La marque disparaît au repli par la MÊME mécanique que les libellés — une largeur qui va
     à zéro, pas un `display: none` qui ne s'anime pas. Sans elle, le repli sauterait. */
  .marque {
    display: flex;
    min-width: 0;
    overflow: hidden;
    color: var(--color-text);
    transition: max-width var(--transition-slow) var(--ease-smooth);
    max-width: 152px;
  }

  .repliee .marque {
    max-width: 0;
  }

  .plier {
    width: 26px;
    height: 26px;
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-sm);
    color: var(--color-text-muted);
    transition:
      color var(--transition-fast),
      background-color var(--transition-fast);
  }

  .plier svg { width: 15px; height: 15px; }

  .plier:hover {
    background: var(--glass-md);
    color: var(--color-text);
  }

  /* Le chevron se retourne autour de son propre centre : sans `transform-origin`, un
     `scaleX(-1)` le renvoie hors du panneau. La valeur est celle de la planche. */
  .chevron {
    transition: transform var(--transition-slow) var(--ease-smooth);
  }

  .repliee .chevron {
    transform: translateX(-2px) scaleX(-1);
    transform-origin: 15px 12px;
  }

  /* La légende de section de la planche : Geist Mono, 10 px, interlettrage 0,22 em. Elle est
     la seule chose qui nomme le groupe des quatre vues — sans elle, « Home / Albums /
     Artists / Tracks » flottait sous un logo. */
  .legende {
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: var(--color-text-muted);
    padding: var(--sp-md) var(--sp-md) var(--sp-xs);
  }

  .repliee .legende {
    opacity: 0;
    height: var(--fs-caption);
    padding: 0;
    overflow: hidden;
  }

  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .principales {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .entree {
    position: relative;
    width: 100%;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px var(--sp-md);
    border-radius: var(--radius-sm);
    color: var(--color-text-muted);
    font-size: var(--fs-label);
    text-align: left;
    transition:
      background-color var(--transition-fast),
      color var(--transition-fast),
      padding var(--transition-slow) var(--ease-smooth);
  }

  .entree:hover {
    background: var(--glass-md);
    color: var(--color-text);
  }

  .entree.active {
    background: var(--glass-md);
    color: var(--color-text);
  }

  /* Le second signal de l'état actif : un liseré de 2 × 14 px posé EN DEHORS de la zone.
     Sans lui, l'état ne se lit pas quand le verre se confond avec l'arrière-plan. */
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

  .repliee .entree.active::before {
    left: -4px;
  }

  .entree :global(svg) {
    opacity: 0.7;
  }

  .entree:hover :global(svg),
  .entree.active :global(svg) {
    opacity: 1;
  }

  /* `display: none` NE S'ANIME PAS : le repli sautait, les libellés disparaissant d'un coup
     avant que la largeur suive. Ils se replient par `max-width` qui va à zéro, et l'icône
     dérive vers le centre toute seule parce que l'espace libre apparaît progressivement. */
  .libelle {
    max-width: 240px;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    transition: max-width var(--transition-slow) var(--ease-smooth);
  }

  /* `:global` : le repli vaut aussi pour les libellés des composants enfants, et le CSS de
     Svelte est scopé par composant — sans ça, la liste des playlists resterait dépliée dans
     une barre repliée. */
  .repliee :global(.libelle) {
    max-width: 0;
  }

  .repliee :global(.entree) {
    justify-content: center;
    padding-left: var(--sp-sm);
    padding-right: var(--sp-sm);
  }

  .poignee {
    position: absolute;
    top: 0;
    right: -4px;
    width: 8px;
    height: 100%;
    cursor: col-resize;
    z-index: 2;
  }

  .poignee:hover,
  .poignee.tenue {
    background: var(--glass-md);
  }

  @media (prefers-reduced-motion: reduce) {
    .barre,
    .haut,
    .entree,
    .chevron,
    .libelle,
    .marque {
      transition: none;
    }
  }
</style>
