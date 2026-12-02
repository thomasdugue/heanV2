<script lang="ts">
  // La navigation latérale : quatre vues, les playlists, et l'indexation quand un scan tourne.
  //
  // C'est la première surface en verre de l'application, et celle qui démontre les quatre
  // niveaux du système : `glass-lo` au survol, `glass-md` pour l'élément actif, `glass-border`
  // pour le contour, `shadow-inset` pour l'arête claire du haut.
  //
  // **L'élément actif se signale DEUX fois** : par son fond et par un liseré blanc de 2 × 14 px
  // posé en dehors de la zone. Le liseré est ce qui rend l'état lisible quand le verre se
  // confond avec l'arrière-plan — et les deux variables dont il dépend ont déjà manqué une
  // fois, utilisées 45 fois sans définition : l'élément actif était invisible, sans erreur.
  //
  // **Le repli efface la largeur posée en ligne.** V1 ne repliait que sous 900 px, et sa
  // largeur en ligne survivait au repli : la sidebar restait bloquée à sa taille d'avant.
  // Ici la largeur n'est appliquée que lorsqu'elle est dépliée.
  import Marque from '../composants/Marque.svelte';
  import PlaylistsLaterales from './PlaylistsLaterales.svelte';
  import ResumeBibliotheque from './ResumeBibliotheque.svelte';
  import { NAVIGATION } from '../icones';
  import { PRINCIPALES, aller, vue, type Vue } from '../../etat/vue.svelte';

  interface Props {
    /** Le scan en cours, s'il y en a un : ce que le module d'indexation affiche. */
    scanEnCours?: string | null;
    onnouvellePlaylist: () => void;
    onmenuPlaylist: (id: number, e: MouseEvent) => void;
    /** « Add content » : la seule porte vers les réglages qui ne dépende pas de la lecture. */
    onajouterDuContenu: () => void;
  }

  let {
    scanEnCours = null,
    onnouvellePlaylist,
    onmenuPlaylist,
    onajouterDuContenu,
  }: Props = $props();

  const CLE_LARGEUR = 'hean.sidebar.largeur';
  const MIN = 180;
  const MAX = 400;

  let largeur = $state(lireLaLargeur());
  let replieeAuBouton = $state(false);
  let etroite = $state(false);
  let poignee = $state(false);

  const repliee = $derived(replieeAuBouton || etroite);
  const courante = $derived(vue());

  function lireLaLargeur(): number {
    // Un réglage d'interface, propre à cette machine : il n'a rien à faire dans la base de
    // la bibliothèque. Et une valeur illisible retombe sur le défaut sans rien casser.
    try {
      const lu = Number(localStorage.getItem(CLE_LARGEUR));
      return Number.isFinite(lu) && lu >= MIN && lu <= MAX ? lu : 280;
    } catch {
      return 280;
    }
  }

  function poserLaLargeur(valeur: number): void {
    largeur = Math.max(MIN, Math.min(MAX, Math.round(valeur)));
    try {
      localStorage.setItem(CLE_LARGEUR, String(largeur));
    } catch {
      // Un stockage indisponible ne doit pas empêcher de redimensionner : la largeur vit
      // pour cette session, et c'est tout ce qu'on perd.
    }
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
</script>

<nav
  class="barre"
  class:repliee
  style:width={repliee ? 'var(--l-sidebar-repliee)' : `${largeur}px`}
  aria-label="Library navigation"
>
  <div class="haut">
    <!-- La marque, puis le repli. Dans cet ordre : le logotype est la première chose que le
         canevas pose, et son absence était la première chose vue à l'écran. -->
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
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M3 6h18M3 12h18M3 18h18" />
      </svg>
    </button>
  </div>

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
          <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d={NAVIGATION[entree.nom] ?? ''} />
          </svg>
          <span class="libelle">{entree.libelle}</span>
        </button>
      </li>
    {/each}
  </ul>

  <PlaylistsLaterales {repliee} {scanEnCours} {onnouvellePlaylist} {onmenuPlaylist} />

  <ResumeBibliotheque onajouter={onajouterDuContenu} />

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
      aria-valuemin={MIN}
      aria-valuemax={MAX}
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
  .barre {
    position: relative;
    flex: 0 0 auto;
    display: flex;
    flex-direction: column;
    background: var(--surface-sidebar);
    backdrop-filter: blur(16px) saturate(150%);
    border-right: 1px solid var(--glass-border);
    box-shadow: var(--shadow-inset);
    /* La bande des boutons de fenêtre macOS : `titleBarStyle: Overlay` les fait flotter
       au-dessus du contenu, et sans cette réserve ils recouvrent le haut de la liste. */
    padding-top: var(--l-titre);
    overflow: hidden;
    transition: width var(--transition-slow) var(--ease-smooth);
  }

  .haut {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--sp-sm);
    padding: var(--sp-sm) var(--sp-md) var(--sp-lg);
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
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-sm);
    color: var(--color-text-muted);
  }

  .plier svg { width: 16px; height: 16px; }

  .plier:hover {
    background: var(--glass-lo);
    color: var(--color-text);
  }

  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .principales {
    padding: var(--sp-sm);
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

  .ico {
    width: 18px;
    height: 18px;
    flex: 0 0 auto;
    opacity: 0.7;
  }

  .entree:hover .ico,
  .entree.active .ico {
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

  /* `:global` : le repli vaut aussi pour les libellés de la liste des playlists, qui vit
     maintenant dans un composant enfant — le CSS de Svelte est scopé par composant, donc
     sans ça la liste resterait dépliée dans une barre repliée. */
  .repliee :global(.libelle) {
    max-width: 0;
  }

  .repliee :global(.plus) {
    display: none;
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
    .libelle,
    .marque {
      transition: none;
    }

  }
</style>
