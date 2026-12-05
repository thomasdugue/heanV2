<script lang="ts">
  // La surface flottante des menus contextuels.
  //
  // V1 définissait `.context-menu` TROIS fois dans `styles.css`, la dernière avec six
  // `!important`. La cascade gagnante est celle-ci, et ce composant la fixe.
  //
  // **Le recadrage se calcule sur la hauteur RÉELLE.** V1 posait le menu au curseur puis le
  // recadrait avec `menuHeight = 280`, une constante fausse dès que la sélection est
  // multiple. Et un menu ne doit jamais passer sous la barre de lecture, qui porte ce qui
  // joue.
  interface Entree {
    /** L'identifiant rendu au parent. */
    id: string;
    libelle: string;
    /** Une entrée destructive est rouge. Les retraits réversibles ne le sont pas. */
    destructive?: boolean;
    /** Un filet avant cette entrée. */
    separateurAvant?: boolean;
  }

  interface Props {
    x: number;
    y: number;
    entrees: readonly Entree[];
    onchoisir: (id: string) => void;
    onfermer: () => void;
  }

  let { x, y, entrees, onchoisir, onfermer }: Props = $props();

  let menu: HTMLDivElement | undefined = $state();
  let gauche = $state(0);
  let haut = $state(0);
  // Le menu est posé APRÈS mesure de sa hauteur réelle : il reste donc invisible le temps
  // d'une image, sinon il apparaîtrait en haut à gauche avant de sauter au curseur.
  let pose = $state(false);

  $effect(() => {
    const el = menu;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    const MARGE = 10;
    gauche = Math.max(MARGE, Math.min(x, window.innerWidth - width - MARGE));
    // La barre de lecture fait 92 px et porte ce qui joue : le menu s'arrête au-dessus.
    const plancher = window.innerHeight - height - MARGE - 92;
    haut = Math.max(MARGE, Math.min(y, plancher));
    pose = true;
  });

  $effect(() => {
    const ailleurs = (e: MouseEvent) => {
      if (menu && !menu.contains(e.target as Node)) onfermer();
    };
    const auClavier = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onfermer();
    };
    // `capture` : le clic qui ferme ne doit pas d'abord être pris pour un clic de liste.
    window.addEventListener('mousedown', ailleurs, true);
    window.addEventListener('keydown', auClavier);
    return () => {
      window.removeEventListener('mousedown', ailleurs, true);
      window.removeEventListener('keydown', auClavier);
    };
  });
</script>

<div class="menu" bind:this={menu} style:left="{gauche}px" style:top="{haut}px" style:visibility={pose ? "visible" : "hidden"} role="menu">
  {#each entrees as e (e.id)}
    {#if e.separateurAvant}<span class="filet" role="separator"></span>{/if}
    <button
      type="button"
      class="entree"
      class:destructive={e.destructive}
      role="menuitem"
      onclick={() => onchoisir(e.id)}
    >
      {e.libelle}
    </button>
  {/each}
</div>

<style>
  .menu {
    position: fixed;
    z-index: 200;
    min-width: 220px;
    padding: var(--sp-xs) 0;
    background: var(--surface-flottante);
    backdrop-filter: blur(24px) saturate(1.3);
    border: 1px solid var(--glass-border);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-menu);
    display: flex;
    flex-direction: column;
    transform-origin: top left;
    animation: ouvre 0.15s var(--ease-smooth);
  }

  @keyframes ouvre {
    from { opacity: 0; transform: scale(0.96) translateY(-4px); }
    to { opacity: 1; transform: scale(1) translateY(0); }
  }

  .entree {
    padding: 10px 16px;
    font-size: var(--fs-label);
    color: var(--color-text);
    text-align: left;
    white-space: nowrap;
  }

  .entree:hover {
    background: var(--glass-md);
  }

  .entree.destructive {
    color: var(--color-error-muted);
  }

  /* Un survol d'erreur monte le fond, pas la teinte : c'est en éclaircissant un rouge au
     survol qu'on en invente un troisième. */
  .entree.destructive:hover {
    background: var(--glass-hi);
  }

  .filet {
    height: 1px;
    margin: var(--sp-xs) 0;
    background: linear-gradient(to right, transparent, var(--glass-hi), transparent);
  }
</style>
