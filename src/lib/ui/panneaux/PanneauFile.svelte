<script lang="ts">
  // La file d'attente : ce qui joue, puis ce qui suit.
  //
  // **Un menu dit le verbe du lieu où il s'ouvre.** V1 affichait ici le menu de la
  // bibliothèque, inchangé : « Add to queue » sur une piste qui est déjà dans la file, et
  // aucune entrée pour l'en retirer — la seule sortie était un `x` au survol. La ligne porte
  // donc son retrait, et c'est un écart assumé.
  //
  // ⚠️ Retirer ou déplacer une piste renvoie la file entière au moteur, et `play_tracks`
  // repart de la piste indiquée : le morceau en cours redémarrerait. Les deux gestes ne sont
  // donc offerts que sur les pistes **à venir**. Le remaniement à chaud demande une commande
  // du moteur, donc la zone audio — voir le résumé de session.
  //
  // **Ce qui joue est ÉPINGLÉ en haut**, hors de la liste qui défile : c'est la planche
  // `PanQueue`, et c'est juste. Une file de trois cents pistes fait descendre la ligne en
  // cours hors de l'écran au premier mouvement de molette, et on ouvre justement ce panneau
  // pour savoir où l'on en est.
  import LignePiste from '../composants/LignePiste.svelte';
  import Pochette from '../composants/Pochette.svelte';
  import EtatVide from '../composants/EtatVide.svelte';
  import { indexParChemin } from '../../library/etat.svelte';
  import { estFavorite } from '../../library/collections.svelte';
  import { file, origineDeLaFile, viderLaSuite } from '../../etat/file.svelte';
  import { gestes } from '../gestes';

  interface Props {
    /** L'index courant, tel que le MOTEUR le rend. Aucune copie locale à garder en phase. */
    index: number;
    /** Vrai quand le moteur joue : la pastille de « Now playing » est verte, pas grise. */
    joue?: boolean;
    onjouer: (index: number) => void;
    onretirer: (index: number) => void;
    /** La file après avoir retiré ce qui suit : l'appelant la renvoie au moteur. */
    onviderLaSuite: (file: readonly string[]) => void;
    onfavori: (chemin: string) => void;
  }

  let { index, joue = false, onjouer, onretirer, onviderLaSuite, onfavori }: Props = $props();

  const chemins = $derived(file());
  const pistes = $derived(
    chemins.map((c) => indexParChemin().get(c)).filter((p) => p !== undefined),
  );
  const courante = $derived(pistes[index]);

  function auClic(e: MouseEvent): void {
    const cible = e.target as HTMLElement | null;
    const porteur = cible?.closest<HTMLElement>('[data-action]');
    const ligne = cible?.closest<HTMLElement>('[data-index]');
    if (!porteur || !ligne) return;
    const i = Number(ligne.dataset.index);
    if (porteur.dataset.action === 'retirer') onretirer(i);
    else if (porteur.dataset.action === 'favori') onfavori(chemins[i] ?? '');
    else if (porteur.dataset.action === 'menu') ouvrirLeMenu(i, e);
    else onjouer(i);
  }

  /**
   * Le menu de la file, et non celui de la bibliothèque : il dit « Remove from queue » et ne
   * propose pas d'ajouter à la file une piste qui y est déjà (`genre: 'file'`).
   *
   * Il passe par `gestes` et non par une propriété de plus : le menu est tenu par la coquille
   * pour les neuf écrans, et le faire remonter de panneau en panneau ne ferait qu'ajouter un
   * maillon à casser. Sans ce branchement, le bouton « ⋯ » de la file tombait dans le `else`
   * et LANÇAIT la piste — un clic sur « plus d'actions » qui change le morceau.
   */
  function ouvrirLeMenu(i: number, e: MouseEvent): void {
    const piste = pistes[i];
    if (!piste) return;
    e.preventDefault();
    gestes.ouvrirLeMenu({ genre: 'file', pistes: [piste], index: i }, e);
  }

  function auClicDroit(e: MouseEvent): void {
    const ligne = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-index]');
    if (ligne) ouvrirLeMenu(Number(ligne.dataset.index), e);
  }
</script>

{#if pistes.length === 0}
  <EtatVide
    titre="The queue is empty"
    cause="Playing an album or a playlist fills it. Tracks you add with « Add to queue » land here too."
  />
{:else}
  {#if courante}
    <div class="courante">
      <span class="legende">
        <span class="pastille" class:joue aria-hidden="true"></span>
        Now playing
      </span>
      <div class="quoi">
        <span class="vignette">
          <Pochette cle={courante.path} genre="piste" taille={48} nom={courante.album} rayon="3px" />
        </span>
        <span class="deux">
          <span class="l1">{courante.titre}</span>
          <span class="l2">{courante.artiste}</span>
        </span>
      </div>
    </div>
  {/if}

  <div class="tete-suite">
    <span class="origine">{origineDeLaFile()}</span>
    <button
      type="button"
      class="vider"
      title="Clear what's next"
      aria-label="Clear what's next"
      disabled={index >= pistes.length - 1}
      onclick={() => onviderLaSuite(viderLaSuite(index))}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="m19 6-1 14H6L5 6" />
      </svg>
    </button>
  </div>
  <!-- La délégation vaut aussi ici : la file peut faire dix mille pistes si on lui envoie la
       bibliothèque entière, et c'est exactement ce que « Play all » fait. -->
  <div class="liste" onclick={auClic} oncontextmenu={auClicDroit} role="presentation">
    {#each pistes as piste, i (chemins[i])}
      <div class="rang" class:passee={i < index}>
        <LignePiste
          {piste}
          numero={i + 1}
          index={i}
          enLecture={i === index}
          favorite={estFavorite(piste.path)}
          avecRetrait={i > index}
        />
      </div>
    {/each}
  </div>
{/if}

<style>
  .courante {
    flex-shrink: 0;
    padding-bottom: 14px;
    border-bottom: 1px solid var(--glass-border);
  }

  .legende {
    display: flex;
    align-items: center;
    gap: var(--sp-sm);
    padding: var(--sp-md) var(--sp-lg) var(--sp-sm);
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  /* Verte quand ça joue, grise quand c'est en pause : le panneau dit l'état sans qu'on
     redescende à la barre de lecture. */
  .pastille {
    width: 6px;
    height: 6px;
    flex: 0 0 auto;
    border-radius: 50%;
    background: var(--color-bg-muted);
  }

  .pastille.joue {
    background: var(--color-green);
  }

  .quoi {
    display: flex;
    align-items: center;
    gap: var(--sp-md);
    padding: 0 var(--sp-lg);
  }

  .vignette {
    display: block;
    width: 48px;
    height: 48px;
    flex: 0 0 auto;
  }

  .deux {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .l1 {
    font-size: var(--fs-label);
    font-weight: 500;
    color: var(--color-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .l2 {
    font-size: var(--fs-small);
    color: var(--color-text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .tete-suite {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-right: var(--sp-md);
  }

  .origine {
    display: block;
    padding: var(--sp-md) var(--sp-lg) var(--sp-sm);
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  .vider {
    width: 24px;
    height: 24px;
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-sm);
    color: var(--color-text-faint);
    transition:
      color var(--transition-fast),
      background-color var(--transition-fast);
  }

  .vider svg { width: 14px; height: 14px; }

  .vider:hover:not(:disabled) {
    color: var(--color-error-muted);
    background: var(--glass-md);
  }

  .vider:disabled {
    opacity: 0.3;
    cursor: default;
  }

  .liste {
    padding-bottom: var(--sp-base);
  }

  /* Ce qui est déjà passé s'efface un peu : la file se lit de haut en bas, et l'œil doit
     trouver ce qui vient. Pas en dessous du plancher de lisibilité pour autant — les
     libellés de la file étaient parmi les gris que la revue a remontés. */
  .rang.passee {
    opacity: 0.55;
  }
</style>
