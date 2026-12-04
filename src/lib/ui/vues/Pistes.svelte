<script lang="ts">
  // La vue Pistes : toute la bibliothèque, en liste virtuelle.
  //
  // C'est la vue qui doit tenir 60 images par seconde sur 10 000 pistes et plus (V006). Tout
  // ce qui le permet est dans `ListeVirtuelle` : pool de nœuds fixe, item de 48 px,
  // délégation. Cette vue-ci ne fait que trier et câbler.
  //
  // **Les en-têtes de colonne TRIENT**, et c'est la planche `Pistes` qui le demande : un
  // chevron sur « Title » dit l'ordre courant, un clic l'inverse. La version d'avant avait des
  // en-têtes décoratifs et un menu de tri ailleurs — deux endroits pour la même décision.
  //
  // **Le sous-titre dit d'où viennent les pistes** : « 3 443 tracks · 3 133 on the NAS ·
  // 310 local ». C'est le chiffre qui compte pour Thomas, dont 91 % de la bibliothèque est
  // sur un partage : une liste qui raccourcit après un scan dit tout de suite si le NAS a
  // répondu.
  import BarreOutils from '../coquille/BarreOutils.svelte';
  import LignePiste from '../composants/LignePiste.svelte';
  import ListeVirtuelle from '../composants/ListeVirtuelle.svelte';
  import EtatVide from '../composants/EtatVide.svelte';
  import { toutesLesPistes } from '../../library/etat.svelte';
  import { estFavorite } from '../../library/collections.svelte';
  import { cliquer, estSelectionnee, selection } from '../../etat/selection.svelte';
  import { gestes } from '../gestes';
  import { saisir } from '../glisser.svelte';
  import { ouvrirLePanneau } from '../../etat/panneau.svelte';
  import { ouvrirLeRetour } from '../../etat/retour.svelte';
  import { estDistant, type Track } from '../../../ipc/client';

  interface Props {
    /** Le chemin de la piste en cours, pour l'égaliseur et le liseré. */
    enLecture: string | null;
  }

  let { enLecture }: Props = $props();

  /** Les colonnes triables, dans l'ordre de la planche. `defaut` est l'ordre de la base. */
  const COLONNES = [
    { id: 'titre', libelle: 'Title' },
    { id: 'artiste', libelle: 'Artist' },
    { id: 'album', libelle: 'Album' },
    { id: 'qualite', libelle: 'Quality' },
    { id: 'duree', libelle: 'Duration' },
  ] as const;

  let tri = $state<string>('defaut');
  let descendant = $state(false);
  let saisie = $state('');

  function trierPar(id: string): void {
    // Re-cliquer la colonne active inverse le sens ; en changer repart du croissant. C'est
    // le geste que tout le monde attend d'un en-tête, et V1 ne l'avait pas.
    if (tri === id) descendant = !descendant;
    else {
      tri = id;
      descendant = false;
    }
  }

  // **Trier D'ABORD, filtrer ensuite**, et l'ordre compte : filtrer ne dérange pas un ordre,
  // donc une liste triée reste triée après filtrage. Le tri ne dépend alors plus de la
  // saisie — il ne se refait qu'au changement de colonne, de sens ou de bibliothèque — et
  // une frappe ne coûte plus qu'un parcours.
  //
  // Mesuré sur 10 000 pistes, tri par artiste : première lettre tapée, 3,6 ms avant contre
  // 1,0 ms après (mesuré en node, même comparateur).
  // Lettres suivantes, 2,3 ms avant contre 1,1 ms après (mesuré de même).
  // Ce n'était donc pas une image sautée, le budget d'une image étant de 16,7 ms (mesure
  // connue : 60 images par seconde). C'est la moitié du coût de frappe pour cinq lignes, et
  // ce coût devient le même quelle que soit la colonne triée.
  const triees = $derived.by(() => {
    // La liste de la bibliothèque arrive DÉJÀ triée par album / disque / piste / chemin :
    // c'est un tri total fait en SQL, donc le cas par défaut ne recopie rien.
    if (tri === 'defaut') return toutesLesPistes();
    const sens = descendant ? -1 : 1;
    const copie = [...toutesLesPistes()];
    if (tri === 'titre') copie.sort((a, b) => sens * a.titre.localeCompare(b.titre));
    if (tri === 'artiste') {
      copie.sort((a, b) => sens * (a.artiste.localeCompare(b.artiste) || a.titre.localeCompare(b.titre)));
    }
    if (tri === 'album') {
      copie.sort((a, b) => sens * (a.album.localeCompare(b.album) || (a.piste ?? 0) - (b.piste ?? 0)));
    }
    if (tri === 'qualite') {
      copie.sort((a, b) => sens * ((a.echantillonnage ?? 0) - (b.echantillonnage ?? 0) || (a.bits ?? 0) - (b.bits ?? 0)));
    }
    if (tri === 'duree') copie.sort((a, b) => sens * (a.duree_ms - b.duree_ms));
    return copie;
  });

  const pistes = $derived.by(() => {
    const quoi = saisie.trim().toLowerCase();
    if (quoi === '') return triees;
    return triees.filter((p) =>
      `${p.titre} ${p.artiste} ${p.album}`.toLowerCase().includes(quoi),
    );
  });

  /** D'où viennent les pistes. Le marqueur du distant vit dans `ipc/client` : il y en avait
   *  trois copies, dont une dans la file des pochettes. */
  const dOu = $derived.by(() => {
    const distantes = pistes.filter((p) => estDistant(p.path)).length;
    const n = (x: number) => x.toLocaleString('en-US');
    const parts = [`${n(pistes.length)} ${pistes.length === 1 ? 'track' : 'tracks'}`];
    if (distantes > 0) parts.push(`${n(distantes)} on the NAS`);
    if (pistes.length - distantes > 0) parts.push(`${n(pistes.length - distantes)} local`);
    return parts.join(' · ');
  });

  const chemins = $derived(pistes.map((p) => p.path));
  const indexEnLecture = $derived(enLecture === null ? null : chemins.indexOf(enLecture));

  /**
   * Ce sur quoi un geste porte : la sélection si la piste visée en fait partie, cette piste
   * seule sinon. C'est la règle de V1, et elle vaut pour les TROIS chemins — le bouton « ⋯ »,
   * le clic droit et le glissement. Le clic droit l'ignorait : un menu « Remove from library »
   * sur douze pistes sélectionnées n'en retirait qu'une.
   */
  function lotDe(piste: Track): readonly Track[] {
    const choisies = selection();
    return choisies.has(piste.path) ? pistes.filter((p) => choisies.has(p.path)) : [piste];
  }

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
      gestes.ouvrirLeMenu({ genre: 'piste', pistes: lotDe(piste), index }, e);
      return;
    }
    // Un clic simple sélectionne ; un double-clic joue. C'est le comportement de V1, et
    // c'est ce qui rend la sélection multiple utilisable : sans ça, chaque clic relance la
    // lecture et on ne peut rien sélectionner.
    cliquer(piste.path, chemins, { commande: e.metaKey || e.ctrlKey, majuscule: e.shiftKey });
    if (e.detail >= 2) gestes.jouer(pistes, index, 'All tracks');
  }
</script>

<div class="tete">
  <BarreOutils
    id="filtre"
    invite="Search tracks, albums, artists"
    bind:valeur={saisie}
    onreglages={() => ouvrirLePanneau('reglages')}
    onretour={ouvrirLeRetour}
  />
  <h1>Tracks</h1>
  <p class="dou">{dOu}</p>
</div>

{#if pistes.length === 0}
  <EtatVide
    titre={saisie.trim() === '' ? 'No tracks yet' : 'No track matches'}
    cause={saisie.trim() === ''
      ? 'Add a music folder or a network share in Settings, then scan.'
      : `Nothing in your library matches “${saisie.trim()}”.`}
  />
{:else}
  <div class="colonnes">
    <span></span>
    <span class="num">#</span>
    {#each COLONNES as c (c.id)}
      <!-- `aria-sort` n'existe pas sur un bouton (il appartient à `columnheader`, donc à un
           vrai tableau) : c'est l'étiquette qui dit l'ordre courant, en toutes lettres. -->
      <button
        type="button"
        class="colonne"
        class:actif={tri === c.id}
        class:droite={c.id === 'duree'}
        aria-label={tri === c.id
          ? `Sorted by ${c.libelle.toLowerCase()}, ${descendant ? 'descending' : 'ascending'} — click to reverse`
          : `Sort by ${c.libelle.toLowerCase()}`}
        onclick={() => trierPar(c.id)}
      >
        {c.libelle}{#if tri === c.id}<span class="sens" aria-hidden="true">{descendant ? '▾' : '▴'}</span>{/if}
      </button>
    {/each}
    <span></span>
  </div>

  <ListeVirtuelle
    total={pistes.length}
    rendu={rendu}
    onaction={auGeste}
    onmenu={(index, e) => {
      const piste = pistes[index];
      if (piste) gestes.ouvrirLeMenu({ genre: 'piste', pistes: lotDe(piste), index }, e);
    }}
    onsaisir={(index, e) => {
      const piste = pistes[index];
      if (piste) saisir(lotDe(piste), e);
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
      avecAlbum
    />
  {/if}
{/snippet}

<style>
  .tete {
    padding: var(--sp-lg) 30px 0;
  }

  h1 {
    margin: 26px 0 0;
    font-family: var(--font-sans);
    font-size: var(--fs-page-title);
    font-weight: 600;
    letter-spacing: -0.02em;
  }

  .dou {
    margin: 6px 0 var(--sp-xl);
    font-family: var(--font-mono);
    font-size: var(--fs-small);
    color: var(--color-text-muted);
    font-variant-numeric: tabular-nums;
  }

  /* Les mêmes colonnes que la ligne, au pixel : un en-tête qui ne tombe pas en face de ses
     colonnes est pire que pas d'en-tête. */
  .colonnes {
    display: grid;
    grid-template-columns: 22px 24px minmax(0, 1fr) 150px 150px 124px 52px 84px;
    gap: 14px;
    padding: 0 var(--sp-base) var(--sp-sm);
    margin: 0 30px;
    margin-left: 33px;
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

  .colonne {
    display: flex;
    align-items: center;
    gap: var(--sp-xs);
    font: inherit;
    letter-spacing: inherit;
    text-transform: inherit;
    color: inherit;
    text-align: left;
    transition: color var(--transition-fast);
  }

  .colonne.droite {
    justify-content: flex-end;
  }

  .colonne:hover {
    color: var(--color-text);
  }

  .colonne.actif {
    color: var(--color-text);
  }

  .sens {
    font-size: 8px;
  }
</style>
