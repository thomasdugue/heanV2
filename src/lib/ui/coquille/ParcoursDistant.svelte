<script lang="ts">
  // L'arborescence d'un partage, telle qu'on la parcourt pour choisir un dossier de musique.
  //
  // Elle vit à part de la modale pour une raison de taille — la modale porte déjà cinq étapes
  // — et la frontière est réelle : la modale décide de ce qui se passe, cette liste-ci ne sait
  // qu'afficher des entrées et dire sur quoi on a cliqué.
  //
  // **Un clic choisit, un double clic entre.** C'est le geste de V1, repris tel quel, et c'est
  // le seul double clic de toute l'application — la revue du 30 novembre le relève. Sans la
  // distinction, choisir le dossier courant serait impossible : on ne pourrait que descendre.
  //
  // **Les fichiers sont montrés mais ne se cliquent pas.** Un dossier qui paraît vide alors
  // qu'il contient trois cents FLAC est un écran qui ment, et c'est précisément ce qu'on
  // cherche à voir ici : « est-ce que c'est bien ce dossier-là ? ».
  import type { EntreeDistante } from '../../../ipc/client';

  interface Props {
    entrees: readonly EntreeDistante[];
    /** Le dossier sélectionné dans la liste, ou `null`. */
    selection: string | null;
    onchoisir: (nom: string) => void;
    onentrer: (nom: string) => void;
  }

  let { entrees, selection, onchoisir, onentrer }: Props = $props();

  function nomDe(e: { target: EventTarget | null }): string | null {
    const ligne = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-nom]');
    return ligne?.dataset.nom ?? null;
  }
</script>

<div
  class="liste"
  onclick={(e) => {
    const nom = nomDe(e);
    if (nom !== null) onchoisir(nom);
  }}
  ondblclick={(e) => {
    const nom = nomDe(e);
    if (nom !== null) onentrer(nom);
  }}
  onkeydown={(e) => {
    // Entrée sur un dossier DÉJÀ choisi y descend : c'est l'équivalent clavier du double
    // clic, et sans lui l'arborescence ne se parcourrait qu'à la souris. Le `preventDefault`
    // empêche le clic que le navigateur enverrait ensuite, qui annulerait la sélection.
    if (e.key !== 'Enter') return;
    const nom = nomDe(e);
    if (nom !== null && nom === selection) {
      e.preventDefault();
      onentrer(nom);
    }
  }}
  role="presentation"
>
  {#each entrees as entree (entree.nom)}
    {#if entree.dossier}
      <!-- Un vrai bouton, et pas une ligne avec `role="option"` : le clavier doit pouvoir
           choisir un dossier, et une liste à sélection déplaçable demande un `tabindex`
           tournant que personne ne maintiendrait. Les deux gestes restent délégués au
           conteneur — un partage peut contenir des centaines d'entrées. -->
      <button
        type="button"
        class="entree dossier"
        class:choisie={selection === entree.nom}
        data-nom={entree.nom}
        aria-pressed={selection === entree.nom}
      >
        <span class="ico" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          </svg>
        </span>
        <span class="nom">{entree.nom}</span>
      </button>
    {:else}
      <div class="entree">
        <span class="ico" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 18V5l12-2v13" />
            <circle cx="6" cy="18" r="3" />
            <circle cx="18" cy="16" r="3" />
          </svg>
        </span>
        <span class="nom">{entree.nom}</span>
      </div>
    {/if}
  {/each}

  {#if entrees.length === 0}
    <p class="vide">Nothing inside this folder.</p>
  {/if}
</div>

<style>
  .liste {
    max-height: 260px;
    overflow-y: auto;
    border: 1px solid var(--glass-border);
    border-radius: var(--radius-md);
    background: var(--glass-xs);
  }

  .entree {
    width: 100%;
    display: flex;
    align-items: center;
    gap: var(--sp-sm);
    padding: var(--sp-sm) var(--sp-md);
    font-size: var(--fs-body);
    /* Les fichiers sont en retrait de couleur, pas d'opacité : un fichier à 40 % sur un fond
       sombre tombe sous le seuil de contraste, et il faut encore pouvoir le lire. */
    color: var(--color-text-faint);
  }

  .entree.dossier {
    color: var(--color-text-muted);
    cursor: pointer;
    text-align: left;
  }

  .entree.dossier:hover {
    background: var(--glass-lo);
    color: var(--color-text);
  }

  .entree.choisie {
    background: var(--glass-md);
    color: var(--color-text);
  }

  .ico {
    flex: 0 0 auto;
    display: flex;
  }

  .ico svg {
    width: 15px;
    height: 15px;
  }

  .nom {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .vide {
    margin: 0;
    padding: var(--sp-base);
    font-size: var(--fs-body);
    color: var(--color-text-muted);
  }
</style>
