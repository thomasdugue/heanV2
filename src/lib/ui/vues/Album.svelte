<script lang="ts">
  // La page d'un album : la seule, avec la page artiste, où la couleur entre.
  //
  // **Le filigrane est une signature, pas un ornement** : le nom affiché est celui de la
  // page, jamais un texte libre. Il est rendu par `background-clip: text` — ce n'est pas un
  // calque posé par-dessus, c'est la couleur du texte qui est le dégradé.
  //
  // **Le bandeau dégradé est réservé aux albums.** Pas sur la page artiste, pas sur les
  // listes ni les grilles.
  //
  // ⚠️ Un cas de contraste connu reste sous le seuil : la ligne sélectionnée, où le voile
  // `glass-hi` se superpose à la partie la plus claire du bandeau. Le correctif n'est pas le
  // gris mais l'opacité du bandeau — décision ouverte.
  import LignePiste from '../composants/LignePiste.svelte';
  import Pochette from '../composants/Pochette.svelte';
  import Bouton from '../composants/Bouton.svelte';
  import EtatVide from '../composants/EtatVide.svelte';
  import { bibliotheque } from '../../library/etat';
  import { estFavorite } from '../../library/collections.svelte';
  import { grouperEnAlbums } from '../../library/groupement';
  import { allerALArtiste } from '../../etat/vue.svelte';
  import { ambianceDe, variablesDAmbiance, SANS_POCHETTE, type Ambiance } from '../couleur';
  import { pochetteDAlbum } from '../../library/pochettes';
  import { gestes } from '../gestes';
  import { compte, duree } from '../affichage';

  interface Props {
    cle: string;
    enLecture: string | null;
  }

  let { cle, enLecture }: Props = $props();

  const album = $derived(grouperEnAlbums(bibliotheque.pistes).find((a) => a.cle === cle));
  const pistes = $derived(album?.pistes ?? []);
  const artiste = $derived(pistes[0]?.album_artiste?.trim() || pistes[0]?.artiste || '');
  const annee = $derived(pistes.find((p) => p.annee !== null)?.annee ?? null);
  const total = $derived(pistes.reduce((n, p) => n + p.duree_ms, 0));

  let ambiance = $state<Ambiance>(SANS_POCHETTE);

  $effect(() => {
    // La couleur est extraite de la pochette QUAND elle arrive, et l'ambiance repart du gris
    // à chaque changement d'album : sans ça, la page d'un disque garderait la couleur du
    // précédent le temps d'un aller-retour.
    const attendu = cle;
    ambiance = SANS_POCHETTE;
    const chemins = pistes.map((p) => p.path);
    void pochetteDAlbum(attendu, chemins).then((url) => {
      if (url === null || attendu !== cle) return;
      const image = new Image();
      image.onload = () => {
        if (attendu === cle) ambiance = ambianceDe(image);
      };
      image.src = url;
    });
  });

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
    else if (action === 'menu') gestes.ouvrirLeMenu({ genre: 'piste', pistes: [piste], index }, e);
    else if (e.detail >= 2) gestes.jouer(pistes, index, album?.nom ?? '');
  }
</script>

{#if !album}
  <EtatVide titre="This album is gone" cause="It may have been removed from the library by a scan." />
{:else}
  <div class="page" style={Object.entries(variablesDAmbiance(ambiance)).map(([k, v]) => `${k}:${v}`).join(';')}>
    <div class="bandeau" aria-hidden="true"></div>
    <span class="filigrane" aria-hidden="true">{album.nom}</span>

    <header>
      <Pochette cle={album.cle} genre="album" chemins={pistes.map((p) => p.path)} taille={180} nom={album.nom} />
      <div class="textes">
        <span class="sur">Album</span>
        <h1>{album.nom}</h1>
        <p class="meta">
          <button type="button" class="lien" onclick={() => allerALArtiste({ nom: artiste })}>{artiste}</button>
          {#if annee !== null}<span class="pt">·</span><span>{annee}</span>{/if}
          <span class="pt">·</span><span>{compte(pistes.length, 'track')}</span>
          <span class="pt">·</span><span>{duree(total)}</span>
        </p>
        <div class="actions">
          <Bouton variante="primaire" onclick={() => gestes.jouer(pistes, 0, album.nom)}>
            <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>
            Play album
          </Bouton>
          <Bouton onclick={() => gestes.jouer(pistes, Math.floor(Math.random() * pistes.length), album.nom)}>Shuffle</Bouton>
          <Bouton onclick={() => gestes.ajouterALaFile(pistes)}>Add to queue</Bouton>
        </div>
      </div>
    </header>

    <div class="liste" onclick={auGeste} role="presentation">
      {#each pistes as piste, i (piste.path)}
        <LignePiste
          {piste}
          numero={piste.piste}
          index={i}
          enLecture={piste.path === enLecture}
          favorite={estFavorite(piste.path)}
        />
      {/each}
    </div>
  </div>
{/if}

<style>
  .page {
    position: relative;
    padding-bottom: var(--sp-3xl);
    isolation: isolate;
  }

  /* Le bandeau vertical à six arrêts, transparent en haut et en bas : la page respire la
     couleur du disque sans jamais la saturer. */
  .bandeau {
    position: absolute;
    inset: 0 0 auto;
    height: 460px;
    z-index: -2;
    background: linear-gradient(
      to bottom,
      rgba(var(--color-ambient-r), var(--color-ambient-g), var(--color-ambient-b), 0),
      rgba(var(--color-ambient-r), var(--color-ambient-g), var(--color-ambient-b), var(--ambient-gradient-opacity)) 22%,
      rgba(var(--color-ambient-2-r), var(--color-ambient-2-g), var(--color-ambient-2-b), var(--ambient-gradient-opacity)) 52%,
      rgba(var(--color-ambient-r), var(--color-ambient-g), var(--color-ambient-b), calc(var(--ambient-gradient-opacity) * 0.5)) 74%,
      rgba(var(--color-ambient-r), var(--color-ambient-g), var(--color-ambient-b), 0)
    );
    transition: background var(--transition-slow);
  }

  .filigrane {
    position: absolute;
    top: 0;
    left: var(--sp-xl);
    right: var(--sp-xl);
    z-index: -1;
    font-size: clamp(120px, 18vw, 220px);
    font-weight: 700;
    line-height: 0.85;
    text-transform: uppercase;
    letter-spacing: -0.03em;
    white-space: nowrap;
    overflow: hidden;
    pointer-events: none;
    background: linear-gradient(
      135deg,
      rgba(var(--color-ambient-r), var(--color-ambient-g), var(--color-ambient-b), var(--ambient-watermark-opacity)),
      rgba(var(--color-ambient-2-r), var(--color-ambient-2-g), var(--color-ambient-2-b), calc(var(--ambient-watermark-opacity) * 0.35))
    );
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
  }

  header {
    display: flex;
    align-items: flex-end;
    gap: var(--sp-xl);
    padding: 120px var(--sp-xl) var(--sp-xl);
  }

  .textes {
    display: flex;
    flex-direction: column;
    gap: var(--sp-sm);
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
    font-size: var(--fs-section-title);
    font-weight: 600;
    line-height: 1.15;
  }

  .meta {
    margin: 0;
    display: flex;
    align-items: center;
    gap: var(--sp-sm);
    flex-wrap: wrap;
    font-size: var(--fs-body);
    color: var(--color-text-muted);
  }

  .pt {
    color: var(--color-text-faint);
  }

  .lien {
    font-size: inherit;
    color: var(--color-text);
  }

  .lien:hover {
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  .actions {
    display: flex;
    gap: var(--sp-sm);
    margin-top: var(--sp-sm);
    flex-wrap: wrap;
  }

  .actions :global(svg) {
    width: 12px;
    height: 12px;
  }

  @media (prefers-reduced-motion: reduce) {
    .bandeau { transition: none; }
  }
</style>
