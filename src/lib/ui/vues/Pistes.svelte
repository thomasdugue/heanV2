<script lang="ts">
  // La vue Pistes : toute la bibliothèque, en liste virtuelle.
  //
  // C'est la vue qui doit tenir 60 images par seconde sur 10 000 pistes et plus (V006). Tout
  // ce qui le permet est dans `ListeVirtuelle` : pool de nœuds fixe, item de 48 px,
  // délégation. Cette vue-ci ne fait que trier et câbler.
  //
  // **La colonne `#` a un en-tête**, et c'est une correction de la revue : une colonne de
  // chiffres sans titre, entre un cœur et un titre de morceau, ne se lit pas.
  import LignePiste from '../composants/LignePiste.svelte';
  import ListeVirtuelle from '../composants/ListeVirtuelle.svelte';
  import EnteteVue from './EnteteVue.svelte';
  import EtatVide from '../composants/EtatVide.svelte';
  import { bibliotheque } from '../../library/etat';
  import { estFavorite } from '../../library/collections.svelte';
  import { cliquer, estSelectionnee, selection } from '../../etat/selection.svelte';
  import { gestes } from '../gestes';
  import { compte } from '../affichage';

  interface Props {
    /** Le chemin de la piste en cours, pour l'égaliseur et le liseré. */
    enLecture: string | null;
  }

  let { enLecture }: Props = $props();

  const TRIS = [
    { id: 'album', libelle: 'Album, then track' },
    { id: 'titre', libelle: 'Title A → Z' },
    { id: 'artiste', libelle: 'Artist A → Z' },
    { id: 'duree', libelle: 'Longest first' },
  ] as const;

  let tri = $state<string>('album');

  const pistes = $derived.by(() => {
    // La liste de la bibliothèque arrive DÉJÀ triée par album / disque / piste / chemin :
    // c'est un tri total fait en SQL, donc le cas par défaut ne recopie rien.
    if (tri === 'album') return bibliotheque.pistes;
    const copie = [...bibliotheque.pistes];
    if (tri === 'titre') copie.sort((a, b) => a.titre.localeCompare(b.titre));
    if (tri === 'artiste') copie.sort((a, b) => a.artiste.localeCompare(b.artiste) || a.titre.localeCompare(b.titre));
    if (tri === 'duree') copie.sort((a, b) => b.duree_ms - a.duree_ms);
    return copie;
  });

  const chemins = $derived(pistes.map((p) => p.path));
  const indexEnLecture = $derived(enLecture === null ? null : chemins.indexOf(enLecture));

  function auGeste(action: string, index: number, e: MouseEvent): void {
    const piste = pistes[index];
    if (!piste) return;
    if (action === 'favori') {
      gestes.basculerFavori(piste.path);
      return;
    }
    if (action === 'file') {
      gestes.ajouterALaFile([piste]);
      return;
    }
    if (action === 'menu') {
      const choisies = selection();
      const lot = choisies.has(piste.path)
        ? pistes.filter((p) => choisies.has(p.path))
        : [piste];
      gestes.ouvrirLeMenu({ genre: 'piste', pistes: lot, index }, e);
      return;
    }
    // Un clic simple sélectionne ; un double-clic joue. C'est le comportement de V1, et
    // c'est ce qui rend la sélection multiple utilisable : sans ça, chaque clic relance la
    // lecture et on ne peut rien sélectionner.
    cliquer(piste.path, chemins, { commande: e.metaKey || e.ctrlKey, majuscule: e.shiftKey });
    if (e.detail >= 2) gestes.jouer(pistes, index, 'All tracks');
  }
</script>

<EnteteVue
  titre="Tracks"
  compte={compte(pistes.length, 'track')}
  tris={TRIS}
  triActif={tri}
  ontrier={(id) => (tri = id)}
/>

{#if pistes.length === 0}
  <EtatVide
    titre="No tracks yet"
    cause="Add a music folder or a network share in Settings, then scan."
  />
{:else}
  <div class="colonnes" aria-hidden="true">
    <span></span>
    <span class="num">#</span>
    <span>Title</span>
    <span>Artist</span>
    <span>Quality</span>
    <span class="num">Time</span>
    <span></span>
  </div>

  <ListeVirtuelle
    total={pistes.length}
    rendu={rendu}
    onaction={auGeste}
    onmenu={(index, e) => {
      const piste = pistes[index];
      if (piste) gestes.ouvrirLeMenu({ genre: 'piste', pistes: [piste], index }, e);
    }}
    viser={indexEnLecture}
  />
{/if}

{#snippet rendu(index: number)}
  {@const piste = pistes[index]}
  {#if piste}
    <LignePiste
      {piste}
      numero={index + 1}
      {index}
      enLecture={piste.path === enLecture}
      selectionnee={estSelectionnee(piste.path)}
      favorite={estFavorite(piste.path)}
    />
  {/if}
{/snippet}

<style>
  /* Les mêmes colonnes que la ligne, au pixel : un en-tête qui ne tombe pas en face de ses
     colonnes est pire que pas d'en-tête. */
  .colonnes {
    display: grid;
    grid-template-columns: 22px 28px minmax(0, 1fr) 170px 92px 52px 84px;
    gap: 14px;
    padding: 0 var(--sp-lg) var(--sp-sm);
    margin-left: 3px;
    border-bottom: 1px solid var(--color-border);
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  .colonnes .num {
    text-align: right;
  }
</style>
