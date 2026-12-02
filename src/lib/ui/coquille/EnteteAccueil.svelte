<script lang="ts">
  // La rangée du haut de l'accueil : chercher, donner un retour, ouvrir les réglages.
  //
  // **Les trois manquaient.** Le champ de recherche est la première chose que la planche `Main`
  // pose dans la zone de contenu ; l'engrenage est la deuxième porte vers les réglages, celle
  // qui est là où l'on regarde ; « Give feedback » est le seul chemin par lequel un testeur
  // peut dire quelque chose. L'application n'avait aucun des trois.
  //
  // **Le panneau de résultats est posé sur une surface en verre, et il s'en sort.** Il est en
  // `position: absolute` dans un parent `relative`, pas en `fixed` : INV-31 ne le concerne donc
  // pas — ce qu'une surface filtrée emprisonne, c'est un descendant `fixed`.
  import Pochette from '../composants/Pochette.svelte';
  import { chercher, normaliser, type Trouvaille } from '../../library/recherche';
  import { bibliotheque } from '../../library/etat';
  import { grouperEnAlbums, grouperParArtiste } from '../../library/groupement';

  interface Props {
    onreglages: () => void;
    onretour: () => void;
    /** Ce qu'un résultat demande : aller quelque part, ou jouer une piste. */
    onchoisir: (t: Trouvaille) => void;
  }

  let { onreglages, onretour, onchoisir }: Props = $props();

  let saisie = $state('');
  let champ: HTMLInputElement | undefined = $state();

  // Le regroupement est fait UNE fois par bibliothèque chargée, pas à chaque frappe : deux
  // `Map` sur 3 421 pistes à chaque caractère, c'est le défaut de V1 qui reconstruisait sa vue
  // d'albums à chaque rendu. `$derived` ne recalcule que si `bibliotheque.pistes` a changé.
  const albums = $derived(grouperEnAlbums(bibliotheque.pistes));
  const artistes = $derived(grouperParArtiste(bibliotheque.pistes));

  const sections = $derived(chercher(saisie, albums, artistes, bibliotheque.pistes));
  const ouvert = $derived(normaliser(saisie) !== '');
  const rien = $derived(ouvert && sections.length === 0);

  function choisir(t: Trouvaille): void {
    // Le champ se vide : laisser la recherche ouverte derrière la page qu'on vient d'ouvrir
    // ferait réapparaître le panneau au moindre clic ailleurs.
    saisie = '';
    champ?.blur();
    onchoisir(t);
  }
</script>

<div class="entete">
  <label class="invisible" for="recherche">Search</label>
  <span class="enveloppe">
    <input
      id="recherche"
      type="search"
      placeholder="Search tracks, albums, artists"
      bind:this={champ}
      bind:value={saisie}
      onkeydown={(e) => {
        // Échap vide le champ au lieu de laisser le navigateur décider : dans une WebView,
        // le geste natif du champ `search` n'est pas garanti.
        if (e.key === 'Escape') saisie = '';
      }}
    />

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
  </span>

  <!-- `margin-left: auto` sur le premier des deux : c'est lui qui pousse la paire à droite,
       et la planche le fait ainsi plutôt qu'avec un remplisseur. -->
  <button type="button" class="retour" title="Give feedback" onclick={onretour}>
    Give feedback
    <span class="beta">BETA</span>
  </button>

  <button type="button" class="engrenage" title="Settings" aria-label="Settings" onclick={onreglages}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  </button>
</div>

<style>
  /* `20px 0 28px`, écart de 12 : les mesures de la planche. */
  .entete {
    display: flex;
    align-items: center;
    gap: var(--sp-md);
    padding: var(--sp-lg) 0 28px;
  }

  .invisible {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  .enveloppe {
    position: relative;
    display: inline-block;
    width: 420px;
    max-width: 100%;
  }

  input {
    box-sizing: border-box;
    width: 100%;
    padding: 9px var(--sp-md);
    background: var(--glass-bg);
    border: 1px solid var(--glass-border);
    border-radius: var(--radius-sm);
    color: var(--color-text);
    font: inherit;
    outline: none;
    transition: border-color var(--transition-normal);
  }

  input:focus {
    border-color: var(--glass-hi);
  }

  input::placeholder {
    color: var(--color-text-muted);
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

  .retour {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: var(--sp-sm);
    height: 36px;
    padding: 0 var(--sp-md);
    box-sizing: border-box;
    border: 1px solid var(--glass-border);
    border-radius: var(--radius-sm);
    color: var(--color-text-muted);
    font-size: var(--fs-small);
    white-space: nowrap;
    transition:
      color var(--transition-fast),
      border-color var(--transition-fast);
  }

  .retour:hover {
    color: var(--color-text);
    border-color: var(--glass-hi);
  }

  .beta {
    font-size: 9px;
    letter-spacing: 0.12em;
    padding: 2px 5px;
    border-radius: 3px;
    background: var(--color-border);
    color: var(--color-text);
  }

  .engrenage {
    width: 36px;
    height: 36px;
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--glass-border);
    border-radius: var(--radius-sm);
    color: var(--color-text-muted);
    transition:
      color var(--transition-fast),
      border-color var(--transition-fast);
  }

  .engrenage svg { width: 16px; height: 16px; }

  .engrenage:hover {
    color: var(--color-text);
    border-color: var(--glass-hi);
  }

  .panneau::-webkit-scrollbar { width: 6px; }
  .panneau::-webkit-scrollbar-track { background: transparent; }
  .panneau::-webkit-scrollbar-thumb { background: var(--color-bg-active); border-radius: 3px; }
</style>
