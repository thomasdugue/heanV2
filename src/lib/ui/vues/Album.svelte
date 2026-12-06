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
  import BadgeQualite from '../composants/BadgeQualite.svelte';
  import BarreOutils from '../coquille/BarreOutils.svelte';
  import FicheTechnique from '../composants/FicheTechnique.svelte';
  import LignePiste from '../composants/LignePiste.svelte';
  import Pochette from '../composants/Pochette.svelte';
  import Bouton from '../composants/Bouton.svelte';
  import EtatVide from '../composants/EtatVide.svelte';
  import { toutesLesPistes } from '../../library/etat.svelte';
  import { estFavorite } from '../../library/collections.svelte';
  import { grouperEnAlbums } from '../../library/groupement';
  import { allerALArtiste, peutRevenir, revenir } from '../../etat/vue.svelte';
  import { ouvrirLePanneau } from '../../etat/panneau.svelte';
  import { ouvrirLeRetour } from '../../etat/retour.svelte';
  import { styleDAmbiance, suivreLAmbiance } from '../ambiance.svelte';
  import { gestes } from '../gestes';
  import { saisir } from '../glisser.svelte';
  import { cibleDAlbum } from '../cibles';
  import { compte, duree, frequence } from '../affichage';
  import { estDistant } from '../../../ipc/client';

  interface Props {
    cle: string;
    enLecture: string | null;
  }

  let { cle, enLecture }: Props = $props();

  let saisie = $state('');

  const album = $derived(grouperEnAlbums(toutesLesPistes()).find((a) => a.cle === cle));
  const pistes = $derived(album?.pistes ?? []);
  const artiste = $derived(pistes[0]?.album_artiste?.trim() || pistes[0]?.artiste || '');
  const annee = $derived(pistes.find((p) => p.annee !== null)?.annee ?? null);
  const total = $derived(pistes.reduce((n, p) => n + p.duree_ms, 0));

  /** La meilleure qualité du disque : celle que le badge annonce. Un album en 24/192 avec une
   *  piste bonus en 16/44,1 reste un disque haute résolution. */
  const sommet = $derived.by(() => {
    let hz = 0;
    let bits = 0;
    for (const p of pistes) {
      const h = p.echantillonnage ?? 0;
      if (h > hz || (h === hz && (p.bits ?? 0) > bits)) {
        hz = h;
        bits = Math.max(bits, p.bits ?? 0);
      }
    }
    return { hz, bits };
  });

  /** Ce que la colonne de droite dit. Une valeur inconnue ne fait pas de ligne (voir
   *  `FicheTechnique`) : on n'écrit jamais « — » pour meubler. */
  const fiche = $derived.by(() => {
    const p = pistes[0];
    const formats = [...new Set(pistes.map((t) => t.format.toUpperCase()))].join(', ');
    const debits = pistes.map((t) => t.debit ?? 0).filter((d) => d > 0);
    const moyen = debits.length > 0 ? Math.round(debits.reduce((a, b) => a + b, 0) / debits.length) : 0;
    const distantes = pistes.filter((t) => estDistant(t.path)).length;
    return [
      {
        titre: 'Album',
        paires: [
          { cle: 'Artist', valeur: artiste },
          ...(annee !== null ? [{ cle: 'Year', valeur: String(annee) }] : []),
          ...(p?.genre ? [{ cle: 'Genre', valeur: p.genre }] : []),
          { cle: 'Tracks', valeur: String(pistes.length) },
          { cle: 'Duration', valeur: duree(total) },
        ],
      },
      {
        titre: 'Files',
        paires: [
          ...(formats !== '' ? [{ cle: 'Format', valeur: formats }] : []),
          ...(sommet.bits > 0 ? [{ cle: 'Bit depth', valeur: `${sommet.bits} bit` }] : []),
          ...(sommet.hz > 0 ? [{ cle: 'Sample rate', valeur: frequence(sommet.hz) }] : []),
          ...(moyen > 0 ? [{ cle: 'Avg. bitrate', valeur: `${moyen} kbps` }] : []),
          {
            cle: 'Source',
            valeur: distantes === pistes.length ? 'Network share' : distantes === 0 ? 'This Mac' : 'Mixed',
          },
        ],
      },
    ];
  });

  const ambiance = suivreLAmbiance(() => ({
    cle,
    genre: 'album' as const,
    chemins: pistes.map((p) => p.path),
  }));

  /** Un `mousedown` sur une ligne arme le glissement vers une playlist (V005, PLAT-4). */
  function auPresse(e: MouseEvent): void {
    const ligne = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-index]');
    const piste = ligne ? pistes[Number(ligne.dataset.index)] : undefined;
    if (piste) saisir([piste], e);
  }

  /**
   * Le clic droit sur une ligne ouvre le menu de PISTE. Cette vue rend sa liste à la main au
   * lieu de passer par `ListeVirtuelle`, qui porte ce geste pour toutes les autres : sans ce
   * handler, la page Album était la seule liste de l'app sans menu contextuel.
   */
  function auMenuDePiste(e: MouseEvent): void {
    const ligne = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-index]');
    if (!ligne) return;
    const index = Number(ligne.dataset.index);
    const piste = pistes[index];
    if (!piste) return;
    e.preventDefault();
    gestes.ouvrirLeMenu({ genre: 'piste', pistes: [piste], index }, e);
  }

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

  /**
   * Le clic droit sur l'en-tête ouvre le menu de l'ALBUM, celui que V1 posait sur les cartes
   * de la grille. La seule chose qu'il ajoute aux trois boutons visibles est « Create playlist
   * from this album » — mais c'est justement le verbe qu'on vient chercher ici.
   */
  function auMenuDeLAlbum(e: MouseEvent): void {
    if (!album) return;
    e.preventDefault();
    gestes.ouvrirLeMenu(cibleDAlbum(album), e);
  }
</script>

{#if !album}
  <EtatVide titre="This album is gone" cause="It may have been removed from the library by a scan." />
{:else}
  <div class="page" style={styleDAmbiance(ambiance())}>
    <div class="bandeau" aria-hidden="true"></div>
    <span class="filigrane" aria-hidden="true">{album.nom}</span>

    <div class="outils">
      <BarreOutils
        id="q-album"
        invite="Search tracks, albums, artists"
        bind:valeur={saisie}
        onreglages={() => ouvrirLePanneau('reglages')}
        onretour={ouvrirLeRetour}
      />
    </div>

    {#if peutRevenir()}
      <!-- Le retour de la planche. Il n'existait pas : l'application tenait déjà une pile de
           navigation que rien à l'écran ne permettait de remonter. -->
      <button type="button" class="retour" title="Back" aria-label="Back" onclick={revenir}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m15 18-6-6 6-6" />
        </svg>
      </button>
    {/if}

    <header oncontextmenu={auMenuDeLAlbum} role="presentation">
      <Pochette cle={album.cle} genre="album" chemins={pistes.map((p) => p.path)} taille={180} nom={album.nom} />
      <div class="textes">
        <span class="sur">Album</span>
        <h1>{album.nom}</h1>
        <p class="meta">
          <button type="button" class="lien" onclick={() => allerALArtiste({ nom: artiste })}>{artiste}</button>
          {#if annee !== null}<span class="pt">·</span><span>{annee}</span>{/if}
        </p>
        <p class="meta">
          {#if sommet.hz > 0}
            <BadgeQualite bits={sommet.bits > 0 ? sommet.bits : null} echantillonnage={sommet.hz} forme="longue" />
          {/if}
          <span>{compte(pistes.length, 'track')}</span>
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

    <!-- La liste et la fiche côte à côte, et qui s'empilent sous 900 px : `flex-wrap` avec
         `420px` de base pour la liste, comme la planche. -->
    <div class="corps">
      <section
        class="liste"
        aria-label="Album tracks"
        onclick={auGeste}
        onmousedown={auPresse}
        oncontextmenu={auMenuDePiste}
        role="presentation"
      >
        {#each pistes as piste, i (piste.path)}
          <LignePiste
            {piste}
            numero={piste.piste}
            index={i}
            enLecture={piste.path === enLecture}
            favorite={estFavorite(piste.path)}
            avecArtiste={false}
          />
        {/each}
      </section>

      <FicheTechnique sections={fiche} />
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

  .outils {
    padding: var(--sp-lg) 30px 0;
  }

  .retour {
    position: absolute;
    top: 76px;
    left: 30px;
    z-index: 2;
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-sm);
    border: 1px solid var(--glass-border);
    color: var(--color-text-muted);
    transition:
      color var(--transition-fast),
      border-color var(--transition-fast),
      background-color var(--transition-fast);
  }

  .retour svg { width: 16px; height: 16px; }

  .retour:hover {
    color: var(--color-text);
    background: var(--glass-md);
    border-color: var(--glass-hi);
  }

  header {
    display: flex;
    align-items: flex-end;
    gap: var(--sp-xl);
    padding: 64px 30px var(--sp-xl);
  }

  .corps {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: var(--sp-2xl);
    padding: 0 30px;
  }

  .liste {
    flex: 999 1 420px;
    min-width: 0;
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
