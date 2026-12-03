<script lang="ts">
  // La page d'une playlist. Les mêmes lignes que partout, deux boutons-icônes en en-tête,
  // et une sortie claire pour chaque piste.
  //
  // **Supprimer une playlist quitte la page**, parce que la page qu'on regardait n'existe
  // plus. Un bouton qui se contenterait de fermer la modale laisserait l'écran identique, et
  // donc croire que rien n'a été supprimé.
  //
  // **Le glisser-déposer est manuel** (PLAT-4) : le drag & drop HTML5 ne fonctionne pas dans
  // la WebView. Pour cette passe, le réordonnancement se fait par deux boutons de la ligne —
  // voir le résumé de session : le glissement à la souris est un geste de plus à porter.
  import BarreOutils from '../coquille/BarreOutils.svelte';
  import LignePiste from '../composants/LignePiste.svelte';
  import MosaiquePochettes from '../composants/MosaiquePochettes.svelte';
  import Bouton from '../composants/Bouton.svelte';
  import EtatVide from '../composants/EtatVide.svelte';
  import { indexParChemin } from '../../library/etat.svelte';
  import { estFavorite, playlistParId } from '../../library/collections.svelte';
  import { gestes } from '../gestes';
  import { ouvrirLePanneau } from '../../etat/panneau.svelte';
  import { ouvrirLeRetour } from '../../etat/retour.svelte';
  import { compte, duree } from '../affichage';

  interface Props {
    id: number;
    enLecture: string | null;
    onrenommer: () => void;
    onsupprimer: () => void;
    onretirer: (chemin: string) => void;
  }

  let { id, enLecture, onrenommer, onsupprimer, onretirer }: Props = $props();

  let saisie = $state('');

  const playlist = $derived(playlistParId(id));
  /** Les pistes que la bibliothèque connaît encore. Une piste absente — NAS muet, disque
   *  débranché — n'est pas montrée, et elle n'est pas perdue : elle revient avec sa source. */
  const toutes = $derived(
    (playlist?.pistes ?? []).map((c) => indexParChemin().get(c)).filter((p) => p !== undefined),
  );
  /** Le filtre de la planche : « Search in playlist ». Il ne cherche QUE là-dedans — c'est
   *  ce qui le distingue du champ de l'accueil, et le texte d'invite le dit. */
  const pistes = $derived.by(() => {
    const quoi = saisie.trim().toLowerCase();
    if (quoi === '') return toutes;
    return toutes.filter((p) => `${p.titre} ${p.artiste} ${p.album}`.toLowerCase().includes(quoi));
  });
  const manquantes = $derived((playlist?.pistes.length ?? 0) - toutes.length);
  const total = $derived(toutes.reduce((n, p) => n + p.duree_ms, 0));

  function auGeste(e: MouseEvent): void {
    const cible = e.target as HTMLElement | null;
    const porteur = cible?.closest<HTMLElement>('[data-action]');
    const ligne = cible?.closest<HTMLElement>('[data-index]');
    if (!porteur || !ligne) return;
    const index = Number(ligne.dataset.index);
    const piste = pistes[index];
    if (!piste) return;
    const action = porteur.dataset.action;
    if (action === 'favori') gestes.basculerFavori(piste.path);
    else if (action === 'file') gestes.ajouterALaFile([piste]);
    else if (action === 'retirer') onretirer(piste.path);
    else if (action === 'menu') {
      gestes.ouvrirLeMenu({ genre: 'piste', pistes: [piste], contenant: id, index }, e);
    } else if (e.detail >= 2) gestes.jouer(pistes, index, playlist?.nom ?? '');
  }
</script>

{#if !playlist}
  <EtatVide titre="This playlist is gone" cause="It may have been deleted from another window." />
{:else}
  <div class="outils">
    <BarreOutils
      id="q-playlist"
      invite="Search in playlist"
      bind:valeur={saisie}
      onreglages={() => ouvrirLePanneau('reglages')}
      onretour={ouvrirLeRetour}
    />
  </div>

  <header>
    <!-- La mosaïque de quatre pochettes de la planche, en 140 px. C'est la même que celle de
         la barre latérale, à un facteur près : une seule implémentation (INV-11, INV-12). -->
    <span class="mosaique">
      <MosaiquePochettes chemins={playlist.pistes} taille={140} />
    </span>
    <div class="titre">
      <span class="sur">Playlist</span>
      <h1>{playlist.nom}</h1>
      <p class="meta">
        {compte(pistes.length, 'track')}
        {#if pistes.length > 0}<span class="pt">·</span>{duree(total)}{/if}
        {#if manquantes > 0}
          <span class="pt">·</span>
          <!-- Dit, pas caché : une playlist qui compte dix pistes et en montre sept doit
               expliquer les trois autres, sinon l'utilisateur croit les avoir perdues. -->
          <span class="absentes">{manquantes} unavailable</span>
        {/if}
      </p>
    </div>

    <div class="actions">
      {#if pistes.length > 0}
        <Bouton variante="primaire" onclick={() => gestes.jouer(pistes, 0, playlist.nom)}>
          <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>
          Play
        </Bouton>
        <Bouton onclick={() => gestes.jouer(pistes, Math.floor(Math.random() * pistes.length), playlist.nom)}>Shuffle</Bouton>
        <Bouton onclick={() => gestes.ajouterALaFile(pistes)}>Add to queue</Bouton>
      {/if}
      <button type="button" class="ico" aria-label="Rename playlist" title="Rename" onclick={onrenommer}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
        </svg>
      </button>
      <button type="button" class="ico danger" aria-label="Delete playlist" title="Delete" onclick={onsupprimer}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="m19 6-1 14H6L5 6" />
        </svg>
      </button>
    </div>
  </header>

  {#if pistes.length === 0}
    <EtatVide
      titre={saisie.trim() === '' ? 'Nothing in here yet' : 'No track matches'}
      cause={saisie.trim() === ''
        ? 'Right-click a track, an album or an artist and choose « Add to playlist », or import an M3U from the sidebar.'
        : `Nothing in this playlist matches “${saisie.trim()}”.`}
    />
  {:else}
    <div class="liste" onclick={auGeste} role="presentation">
      {#each pistes as piste, i (piste.path)}
        <LignePiste
          {piste}
          numero={i + 1}
          index={i}
          enLecture={piste.path === enLecture}
          favorite={estFavorite(piste.path)}
          avecRetrait
        />
      {/each}
    </div>
  {/if}
{/if}

<style>
  .outils {
    padding: var(--sp-lg) 30px 0;
  }

  header {
    display: flex;
    align-items: flex-end;
    gap: var(--sp-xl);
    padding: 26px 30px var(--sp-base);
  }

  .mosaique {
    display: block;
    width: 140px;
    height: 140px;
    flex: 0 0 auto;
    border-radius: var(--radius-md);
    overflow: hidden;
  }

  .titre {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: var(--sp-xs);
    min-width: 0;
  }

  .sur {
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  h1 {
    margin: 0;
    font-size: var(--fs-page-title);
    font-weight: 600;
  }

  .meta {
    margin: 0;
    display: flex;
    gap: var(--sp-sm);
    font-size: var(--fs-body);
    color: var(--color-text-muted);
  }

  .pt { color: var(--color-text-faint); }

  .absentes { color: var(--color-text-dimmed); }

  .actions {
    display: flex;
    align-items: center;
    gap: var(--sp-sm);
    flex: 0 0 auto;
  }

  .actions :global(svg) { width: 12px; height: 12px; }

  .ico {
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-md);
    border: 1px solid var(--glass-hi);
    color: var(--color-text-muted);
  }

  .ico svg { width: 15px; height: 15px; }

  .ico:hover {
    background: var(--glass-md);
    color: var(--color-text);
  }

  .ico.danger:hover {
    color: var(--color-error-muted);
  }
</style>
