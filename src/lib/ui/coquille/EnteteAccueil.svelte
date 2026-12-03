<script lang="ts">
  // La recherche de l'accueil : la rangée d'outils, et son panneau de résultats.
  //
  // **Elle n'existait pas.** Le champ de recherche est la première chose que la planche `Main`
  // pose dans la zone de contenu, et l'application n'en avait aucun — une bibliothèque de
  // 3 421 pistes ne se parcourait qu'en descendant des listes.
  //
  // **Le panneau est posé sur une surface en verre, et il s'en sort.** Il est en
  // `position: absolute` dans un parent `relative`, pas en `fixed` : INV-31 ne le concerne donc
  // pas — ce qu'une surface filtrée emprisonne, c'est un descendant `fixed`.
  import BarreOutils from './BarreOutils.svelte';
  import Pochette from '../composants/Pochette.svelte';
  import { chercher, normaliser, type Trouvaille } from '../../library/recherche';
  import { toutesLesPistes } from '../../library/etat.svelte';
  import { grouperEnAlbums, grouperParArtiste } from '../../library/groupement';

  interface Props {
    onreglages: () => void;
    onretour: () => void;
    /** Ce qu'un résultat demande : aller quelque part, ou jouer une piste. */
    onchoisir: (t: Trouvaille) => void;
  }

  let { onreglages, onretour, onchoisir }: Props = $props();

  let saisie = $state('');

  // Le regroupement est fait UNE fois par bibliothèque chargée, pas à chaque frappe : deux
  // `Map` sur 3 421 pistes à chaque caractère, c'est le défaut de V1 qui reconstruisait sa vue
  // d'albums à chaque rendu. `$derived` ne recalcule que si `toutesLesPistes()` a changé.
  const albums = $derived(grouperEnAlbums(toutesLesPistes()));
  const artistes = $derived(grouperParArtiste(toutesLesPistes()));

  const sections = $derived(chercher(saisie, albums, artistes, toutesLesPistes()));
  const ouvert = $derived(normaliser(saisie) !== '');
  const rien = $derived(ouvert && sections.length === 0);

  function choisir(t: Trouvaille): void {
    // Le champ se vide : laisser la recherche ouverte derrière la page qu'on vient d'ouvrir
    // ferait réapparaître le panneau au moindre clic ailleurs.
    saisie = '';
    onchoisir(t);
  }
</script>

<div class="accueil-entete">
  <BarreOutils invite="Search tracks, albums, artists" bind:valeur={saisie} {onreglages} {onretour}>
    {#snippet sous()}
      {#if ouvert}
        <span class="panneau" role="listbox" aria-label="Search results">
          {#if rien}
            <span class="aucun">No results for “{saisie.trim()}”</span>
          {/if}
          {#each sections as section (section.titre)}
            <span class="titre-section">{section.titre}</span>
            {#each section.trouvailles as t (t.titre + t.chemin)}
              <button type="button" class="resultat" role="option" aria-selected="false" onclick={() => choisir(t)}>
                <span class="vignette" class:rond={t.rond}>
                  <Pochette
                    cle={t.cible.nom === 'album' ? t.cible.cle : t.chemin}
                    genre={t.cible.nom === 'album' ? 'album' : 'piste'}
                    taille={44}
                    nom={t.titre}
                    rayon={t.rond ? '50%' : 'var(--radius-sm)'}
                  />
                </span>
                <span class="deux">
                  <span class="l1">{t.titre}</span>
                  <span class="l2">{t.detail}</span>
                </span>
              </button>
            {/each}
          {/each}
        </span>
      {/if}
    {/snippet}
  </BarreOutils>
</div>

<style>
  /* `20px 0 28px` : la mesure de la planche pour la rangée de l'accueil. */
  .accueil-entete {
    padding: var(--sp-lg) 0 28px;
  }

  /* Les valeurs de V1 (`search-results-panel`), que la planche reprend telles quelles. */
  .panneau {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    margin-top: var(--sp-sm);
    max-height: 420px;
    overflow-y: auto;
    padding: 6px 0;
    box-sizing: border-box;
    background: var(--surface-modale);
    backdrop-filter: var(--glass-blur);
    border: 1px solid var(--glass-border);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-modale);
    z-index: 80;
    display: block;
  }

  .titre-section {
    display: block;
    padding: 10px 14px 6px;
    font-size: var(--fs-small);
    color: var(--color-text-muted);
  }

  .resultat {
    display: flex;
    align-items: center;
    gap: var(--sp-md);
    width: 100%;
    box-sizing: border-box;
    padding: 7px 14px;
    text-align: left;
    transition: background-color var(--transition-fast);
  }

  .resultat:hover {
    background: var(--glass-md);
  }

  .vignette {
    flex: 0 0 auto;
    display: block;
    width: 44px;
    height: 44px;
  }

  .vignette.rond :global(*) {
    border-radius: 50%;
  }

  .deux {
    min-width: 0;
  }

  .l1 {
    display: block;
    font-size: var(--fs-label);
    color: var(--color-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .l2 {
    display: block;
    margin-top: 2px;
    font-size: var(--fs-small);
    color: var(--color-text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .aucun {
    display: block;
    padding: var(--sp-lg) 14px;
    font-size: var(--fs-body);
    color: var(--color-text-muted);
    text-align: center;
  }

  .panneau::-webkit-scrollbar { width: 6px; }
  .panneau::-webkit-scrollbar-track { background: transparent; }
  .panneau::-webkit-scrollbar-thumb { background: var(--color-bg-active); border-radius: 3px; }
</style>
