<script lang="ts">
  // La liste virtuelle : un pool de nœuds FIXE, un item de 48 px, et la délégation.
  //
  // C'est ce qui tient V006 — 60 images par seconde sur 10 000 pistes et plus. Aucun
  // framework ne fera mieux en rendant dix mille lignes : la seule façon de tenir est de
  // n'en rendre qu'une soixantaine et de les recycler.
  //
  // **Le recyclage vient de la clé `{#each}`.** La boucle est clavée sur l'INDICE DE SLOT,
  // pas sur l'identité de la piste : Svelte réutilise alors le même nœud DOM pour le slot 7
  // en changeant seulement son contenu. Claver sur le chemin de la piste détruirait et
  // recréerait soixante nœuds à chaque cran de molette — exactement ce qu'on évite.
  //
  // **Les clics passent par ici.** Un écouteur sur le conteneur, qui lit le `data-action` le
  // plus proche de la cible. Soixante lignes qui porteraient chacune quatre écouteurs, ce
  // sont deux cent quarante écouteurs à recréer à chaque défilement.
  import type { Snippet } from 'svelte';

  interface Props {
    total: number;
    hauteurItem?: number;
    /** Rend l'item d'indice donné. */
    rendu: Snippet<[number]>;
    /** Appelé pour tout clic portant un `data-action`, avec l'indice de la ligne. */
    onaction?: (action: string, index: number, e: MouseEvent) => void;
    /** Le clic droit, second chemin vers le menu contextuel. */
    onmenu?: (index: number, e: MouseEvent) => void;
    /** Le `mousedown` sur une ligne : ce qui ARME un glissement (PLAT-4). */
    onsaisir?: (index: number, e: MouseEvent) => void;
    /** Pour amener une ligne précise dans le champ — la piste en cours, par exemple. */
    viser?: number | null;
  }

  let { total, hauteurItem = 48, rendu, onaction, onmenu, onsaisir, viser = null }: Props = $props();

  let cadre: HTMLDivElement | undefined = $state();
  let defilement = $state(0);
  let hauteurVue = $state(600);

  /** La marge de nœuds rendus hors du champ, en haut et en bas. Six lignes suffisent à ce
   *  qu'un coup de molette rapide ne montre jamais de vide. */
  const MARGE = 6;

  const premier = $derived(Math.max(0, Math.floor(defilement / hauteurItem) - MARGE));
  const combien = $derived(Math.min(total - premier, Math.ceil(hauteurVue / hauteurItem) + MARGE * 2));
  const indices = $derived(Array.from({ length: Math.max(0, combien) }, (_, i) => premier + i));

  $effect(() => {
    const el = cadre;
    if (!el) return;
    const mesurer = () => (hauteurVue = el.clientHeight);
    mesurer();
    const observateur = new ResizeObserver(mesurer);
    observateur.observe(el);
    return () => observateur.disconnect();
  });

  $effect(() => {
    if (viser === null || !cadre) return;
    const haut = viser * hauteurItem;
    const bas = haut + hauteurItem;
    if (haut < defilement || bas > defilement + hauteurVue) {
      cadre.scrollTo({ top: Math.max(0, haut - hauteurVue / 3), behavior: 'smooth' });
    }
  });

  function lire(e: MouseEvent): { action: string; index: number } | null {
    const cible = e.target as HTMLElement | null;
    const porteur = cible?.closest<HTMLElement>('[data-action]');
    const ligne = cible?.closest<HTMLElement>('[data-index]');
    if (!porteur || !ligne) return null;
    const index = Number(ligne.dataset.index);
    if (!Number.isFinite(index)) return null;
    return { action: porteur.dataset.action ?? '', index };
  }

  function auClic(e: MouseEvent): void {
    const lu = lire(e);
    if (lu) onaction?.(lu.action, lu.index, e);
  }

  function auPresse(e: MouseEvent): void {
    const ligne = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-index]');
    if (ligne) onsaisir?.(Number(ligne.dataset.index), e);
  }

  function auClicDroit(e: MouseEvent): void {
    const ligne = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-index]');
    if (!ligne) return;
    e.preventDefault();
    onmenu?.(Number(ligne.dataset.index), e);
  }
</script>

<div
  class="cadre"
  bind:this={cadre}
  onscroll={(e) => (defilement = (e.currentTarget as HTMLDivElement).scrollTop)}
  onclick={auClic}
  oncontextmenu={auClicDroit}
  onmousedown={auPresse}
  role="presentation"
>
  <div class="hauteur" style:height="{total * hauteurItem}px"></div>
  <div class="fenetre" style:transform="translateY({premier * hauteurItem}px)">
    {#each indices as index, slot (slot)}
      {@render rendu(index)}
    {/each}
  </div>
</div>

<style>
  .cadre {
    position: relative;
    flex: 1 1 auto;
    overflow-y: auto;
    /* `min-height: 0` : sans lui, un conteneur flex ne descend jamais sous la taille de son
       contenu, et la liste pousse la page au lieu de défiler. */
    min-height: 0;
  }

  .hauteur {
    width: 1px;
  }

  .fenetre {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
  }
</style>
