<script lang="ts">
  // Les playlists de la barre latérale, à la géométrie de la planche `Main`.
  //
  // Elle vit à part de `BarreLaterale` pour une raison mécanique — la barre franchissait les
  // 400 lignes que `./check` refuse — et la frontière est juste : la barre décide de sa
  // largeur et de son repli, cette liste-ci ne connaît que des playlists.
  //
  // **Ce qui peut grandir sans limite est ce qui doit défiler.** La navigation et le bloc
  // d'indexation gardent leur taille ; cette liste prend la place libre. En V1, le bloc
  // d'indexation posé en bas avec `margin-top: auto`, sans rien au-dessus pour absorber la
  // place, se faisait tronquer — défaut mesuré en revue.
  //
  // **Le compte est à DROITE du nom, et non dessous.** La planche met les deux sur une ligne,
  // le nombre aligné à droite en chiffres tabulaires. La version d'avant empilait « nom » et
  // « 12 tracks » : deux lignes par playlist, donc une liste deux fois plus haute pour la
  // même information, et le nombre qui dansait d'une ligne à l'autre.
  import MosaiquePochettes from '../composants/MosaiquePochettes.svelte';
  import { favorisChemins, playlists } from '../../library/collections.svelte';
  import { toutesLesPistes } from '../../library/etat.svelte';
  import { gestes } from '../gestes';
  import { cibleDeCollection } from '../cibles';
  import { cibleVisee, neViserPlus, viser } from '../glisser.svelte';
  import { poserUnAvis } from '../avis.svelte';
  import * as col from '../../library/collections.svelte';
  import type { Track } from '../../../ipc/client';
  import { aller, vue } from '../../etat/vue.svelte';

  interface Props {
    repliee: boolean;
    onnouvellePlaylist: () => void;
    onmenuPlaylist: (id: number, e: MouseEvent) => void;
    /** Un fichier M3U choisi. Ce composant ne le LIT pas : il le remonte (motif médiateur). */
    onimporterM3U: (fichier: File) => void;
  }

  let { repliee, onnouvellePlaylist, onmenuPlaylist, onimporterM3U }: Props = $props();

  const courante = $derived(vue());
  const lesPlaylists = $derived(playlists());
  const nombreDeFavoris = $derived(favorisChemins().size);

  /** Les milliers séparés : la planche écrit `1,906`. L'interface est en anglais (ADR 0023). */
  function ecrire(n: number): string {
    return n.toLocaleString('en-US');
  }

  /**
   * Le menu des favoris : « Play all » et « Add to queue », celui d'un ensemble.
   *
   * Ni « Rename » ni « Export » ni « Delete » — c'est la règle de V1, qui masquait la
   * suppression sur `playlist.isSystem || id === 'favorites'`. Les pistes sont prises dans
   * l'ordre de la BIBLIOTHÈQUE, celui que l'écran Favorites affiche : un « Play all » qui
   * jouerait dans un autre ordre que la liste qu'on regarde serait un piège.
   *
   * Il passe par `gestes` et non par une propriété de plus, parce que c'est une cible de menu
   * ordinaire — contrairement au menu d'une playlist, qui a sa propre branche dans la coquille
   * (elle seule sait retrouver les pistes d'une playlist).
   */
  /**
   * Le dépôt d'un glissement sur une playlist (V005). Le backend ignore les doublons
   * (`INSERT OR IGNORE`), donc l'avis compte ce qui est VRAIMENT entré : « 12 tracks added »
   * alors que la playlist en contenait déjà huit serait un mensonge, et c'est le genre de
   * mensonge qui fait rouvrir la playlist pour vérifier.
   */
  async function deposerSur(id: number, nom: string, pistes: readonly Track[]): Promise<void> {
    const avant = col.playlistParId(id)?.pistes.length ?? 0;
    try {
      await col.ajouterAUnePlaylist(id, pistes.map((x) => x.path));
    } catch (e) {
      poserUnAvis(String(e), 'erreur');
      return;
    }
    const entrees = (col.playlistParId(id)?.pistes.length ?? 0) - avant;
    poserUnAvis(
      entrees === 0
        ? `Already in ${nom}.`
        : `${entrees === 1 ? '1 track' : `${entrees} tracks`} added to ${nom}.`,
    );
  }

  function auMenuDesFavoris(e: MouseEvent): void {
    e.preventDefault();
    const favoris = favorisChemins();
    const pistes = toutesLesPistes().filter((p) => favoris.has(p.path));
    gestes.ouvrirLeMenu(cibleDeCollection('Favorites', pistes), e);
  }
</script>

<div class="section">
  <div class="tete">
    <span class="libelle titre">Playlists</span>
    <span class="libelle actions">
      <!-- « Import M3U » : le bouton de la planche, et la fonction derrière lui, qui n'existait
           ni l'un ni l'autre. Le champ de fichier est CACHÉ et déclenché par le bouton — c'est
           ce qui permet d'ouvrir le sélecteur système sans `tauri-plugin-dialog` (voir
           `library/m3u.ts` pour ce que ça coûte). -->
      <label class="bouton" title="Import M3U">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <path d="M12 3v12" />
        </svg>
        <input
          type="file"
          accept=".m3u,.m3u8,audio/x-mpegurl"
          aria-label="Import M3U"
          onchange={(e) => {
            const champ = e.currentTarget;
            const fichier = champ.files?.[0];
            // Le champ est remis à zéro : sans ça, réimporter le MÊME fichier n'émet aucun
            // `change`, et le bouton paraît cassé.
            if (fichier) onimporterM3U(fichier);
            champ.value = '';
          }}
        />
      </label>
      <button type="button" class="bouton" title="New playlist" aria-label="New playlist" onclick={onnouvellePlaylist}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" /><path d="M8 12h8" /><path d="M12 8v8" />
        </svg>
      </button>
    </span>
  </div>

  <ul class="liste">
    <!-- Les favoris sont la PREMIÈRE ligne de la liste, pas une cinquième entrée de navigation :
         c'est la place que leur donne la planche, et elle dit la bonne chose — une collection
         que l'on remplit soi-même, comme les playlists, et non une vue de la bibliothèque.
         La vue existait déjà et n'était atteignable par aucun clic. -->
    <li>
      <button
        type="button"
        class="entree"
        class:active={courante.nom === 'favoris'}
        title={repliee ? 'Favorites' : undefined}
        onclick={() => aller({ nom: 'favoris' })}
        oncontextmenu={auMenuDesFavoris}
      >
        <span class="coeur" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </span>
        <span class="libelle nom">Favorites</span>
        <span class="libelle compte">{ecrire(nombreDeFavoris)}</span>
      </button>
    </li>

    {#each lesPlaylists as p (p.id)}
      <li>
        <button
          type="button"
          class="entree"
          class:active={courante.nom === 'playlist' && courante.id === p.id}
          class:visee={cibleVisee() === `playlist:${p.id}`}
          title={repliee ? p.nom : undefined}
          onclick={() => aller({ nom: 'playlist', id: p.id })}
          oncontextmenu={(e) => {
            e.preventDefault();
            onmenuPlaylist(p.id, e);
          }}
          onmouseenter={() => viser(`playlist:${p.id}`, (pistes) => void deposerSur(p.id, p.nom, pistes))}
          onmouseleave={() => neViserPlus(`playlist:${p.id}`)}
        >
          <MosaiquePochettes chemins={p.pistes} taille={22} />
          <span class="libelle nom">{p.nom}</span>
          <span class="libelle compte">{ecrire(p.pistes.length)}</span>
        </button>
      </li>
    {/each}
    {#if lesPlaylists.length === 0}
      <li class="aucune"><span class="libelle">No playlists yet</span></li>
    {/if}
  </ul>
</div>

<style>
  /* La ligne survolée pendant un glissement : un fond et un liseré, parce que le navigateur
     ne dessine rien de lui-même quand le glissement est manuel (PLAT-4). */
  .entree.visee {
    background: var(--glass-md);
    box-shadow: inset 0 0 0 1px var(--color-accent);
  }

  /* `margin-top: 18px` et la bordure à 4 % : les mesures de la planche. La section prend la
     place libre, et c'est sa liste — et elle seule — qui défile. */
  .section {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
    margin-top: 18px;
    border-top: 1px solid var(--glass-lo);
  }

  .tete {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--sp-sm);
    padding: 14px var(--sp-md) 6px;
    transition: padding var(--transition-slow) var(--ease-smooth);
  }

  :global(.repliee) .tete {
    justify-content: center;
    padding-left: 0;
    padding-right: 0;
  }

  .titre {
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  .actions {
    display: flex;
    align-items: center;
    gap: 2px;
  }

  .bouton {
    width: 22px;
    height: 22px;
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-sm);
    color: var(--color-text-muted);
    cursor: pointer;
    transition:
      color var(--transition-fast),
      background-color var(--transition-fast);
  }

  .bouton:hover {
    color: var(--color-text);
    background: var(--glass-md);
  }

  .bouton svg { width: 13px; height: 13px; }

  /* Le champ de fichier n'est pas `display: none` : un champ masqué ainsi n'est plus
     focalisable, donc l'import disparaîtrait de la tabulation. Il est réduit à un point et
     posé sous son étiquette, qui reste cliquable. */
  .bouton input[type='file'] {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
  }

  .bouton:focus-within {
    outline: 2px solid var(--glass-hi);
    outline-offset: 2px;
  }

  .liste {
    list-style: none;
    margin: 0;
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    padding: 0 0 6px;
  }

  /* `7px 12px`, écart de 10, rayon de 4 : les mesures de la planche. */
  .entree {
    position: relative;
    width: 100%;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 7px var(--sp-md);
    border-radius: var(--radius-sm);
    color: var(--color-text-muted);
    font-size: var(--fs-label);
    text-align: left;
    transition:
      background-color var(--transition-fast),
      color var(--transition-fast),
      padding var(--transition-slow) var(--ease-smooth);
  }

  .entree:hover {
    background: var(--glass-md);
    color: var(--color-text);
  }

  .entree.active {
    background: var(--glass-md);
    color: var(--color-text);
  }

  .entree.active::before {
    content: '';
    position: absolute;
    left: -12px;
    top: 50%;
    transform: translateY(-50%);
    width: 2px;
    height: 14px;
    background: var(--color-accent);
    border-radius: 1px;
  }

  .libelle {
    max-width: 240px;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    transition: max-width var(--transition-slow) var(--ease-smooth);
  }

  .nom {
    flex: 1 1 auto;
    min-width: 0;
  }

  /* Les chiffres tabulaires : sans eux, la colonne de droite se décale d'une ligne à l'autre
     parce que le `1` est plus étroit que le `8`. */
  .compte {
    flex: 0 0 auto;
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    color: var(--color-text-muted);
    font-variant-numeric: tabular-nums;
  }

  /* Le cœur occupe la MÊME case de 22 px que la mosaïque d'une playlist : deux largeurs
     d'icône dans une liste décalent tous les libellés d'une ligne à l'autre. */
  .coeur {
    width: 22px;
    height: 22px;
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .coeur svg {
    width: 15px;
    height: 15px;
  }

  .aucune {
    padding: var(--sp-sm) var(--sp-md);
    font-size: var(--fs-body);
    color: var(--color-text-muted);
  }

  /* La barre de cette liste est plus fine que celle du reste : 5 px, la mesure de la
     planche. Une barre de 10 px dans une colonne de 280 mange un caractère de chaque nom. */
  .liste::-webkit-scrollbar { width: 5px; }
  .liste::-webkit-scrollbar-track { background: transparent; }
  .liste::-webkit-scrollbar-thumb { background: var(--color-bg-active); border-radius: 3px; }

  @media (prefers-reduced-motion: reduce) {
    .libelle,
    .entree,
    .tete {
      transition: none;
    }
  }
</style>
