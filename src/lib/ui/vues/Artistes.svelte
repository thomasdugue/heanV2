<script lang="ts">
  // La grille des artistes, **à la planche `Artists`**.
  //
  // Ce qui a changé le 2026-12-02 : la rangée d'outils, le rail alphabétique, des colonnes
  // FIXES de 140 px (et non `minmax(160px, 1fr)`), un rond de 140 et non 148, et la ligne
  // sous le nom qui dit les DEUX nombres — « 18 albums · 214 tracks ». Un seul des deux ne
  // distingue pas un artiste à vingt disques d'un artiste à vingt titres épars.
  //
  // **`albums` est un Array, et il se compte avec `.length`** (V014). En V1 ce champ est passé
  // d'un Set à un Array sans que les appelants suivent : `artist.albums.size` rendait
  // `undefined`, et l'écran affichait « undefined albums ». Le type l'interdit maintenant, et
  // `npm run typecheck` fait partie de `./check`.
  import BarreOutils from '../coquille/BarreOutils.svelte';
  import EnteteVue from './EnteteVue.svelte';
  import EtatVide from '../composants/EtatVide.svelte';
  import Pochette from '../composants/Pochette.svelte';
  import RailAlphabet from '../composants/RailAlphabet.svelte';
  import { grouperParArtiste, type Artiste } from '../../library/groupement';
  import { toutesLesPistes } from '../../library/etat.svelte';
  import { allerALArtiste } from '../../etat/vue.svelte';
  import { ouvrirLePanneau } from '../../etat/panneau.svelte';
  import { ouvrirLeRetour } from '../../etat/retour.svelte';
  import { compte } from '../affichage';
  import { cleDeTri, initiale, initiales } from '../tri';
  import { cibleDArtiste } from '../cibles';
  import { gestes } from '../gestes';

  const TRIS = [
    { id: 'nom', libelle: 'Name A → Z' },
    { id: 'nom-desc', libelle: 'Name Z → A' },
    { id: 'albums', libelle: 'Most albums', court: 'album count' },
    { id: 'pistes', libelle: 'Most tracks', court: 'track count' },
  ] as const;

  let tri = $state<string>('nom');
  let saisie = $state('');
  let grille: HTMLDivElement | undefined = $state();

  const tous = $derived(grouperParArtiste(toutesLesPistes()));

  const artistes = $derived.by(() => {
    const quoi = saisie.trim().toLowerCase();
    const copie = quoi === ''
      ? [...tous]
      : tous.filter((a) => a.nom.toLowerCase().includes(quoi));
    if (tri === 'albums') return copie.sort((a, b) => b.albums.length - a.albums.length || a.nom.localeCompare(b.nom));
    if (tri === 'pistes') return copie.sort((a, b) => b.pistes.length - a.pistes.length || a.nom.localeCompare(b.nom));
    // `cleDeTri` et non `a.nom` : le rail range « The Beatles » sous B, la liste doit faire
    // pareil, sinon le rail n'amène pas là où il dit.
    const sens = tri === 'nom-desc' ? -1 : 1;
    return copie.sort((a, b) => sens * cleDeTri(a.nom).localeCompare(cleDeTri(b.nom)));
  });

  const lettres = $derived(tri.startsWith('nom') ? initiales(artistes.map((a) => a.nom)) : []);

  function auClic(e: MouseEvent): void {
    const artiste = sousLePointeur(e);
    if (artiste) allerALArtiste(artiste);
  }

  /** Le clic droit ouvre le menu de l'ARTISTE : « Play all » et « Add to queue ». */
  function auClicDroit(e: MouseEvent): void {
    const artiste = sousLePointeur(e);
    if (!artiste) return;
    e.preventDefault();
    gestes.ouvrirLeMenu(cibleDArtiste(artiste), e);
  }

  function sousLePointeur(e: MouseEvent): Artiste | undefined {
    const carte = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-index]');
    return carte ? artistes[Number(carte.dataset.index)] : undefined;
  }

  function allerALaLettre(l: string): void {
    const i = artistes.findIndex((a) => initiale(a.nom) === l);
    if (i < 0) return;
    grille?.children[i]?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
</script>

<div class="vue">
  <BarreOutils
    id="q-artists"
    invite="Search artists"
    bind:valeur={saisie}
    onreglages={() => ouvrirLePanneau('reglages')}
    onretour={ouvrirLeRetour}
  />

  <RailAlphabet {lettres} onaller={allerALaLettre} />

  <div class="dedans">
    <EnteteVue
      titre="Artists"
      compte={compte(artistes.length, 'artist')}
      tris={TRIS}
      triActif={tri}
      ontrier={(id) => (tri = id)}
    />

    {#if artistes.length === 0}
      <EtatVide
        titre={saisie.trim() === '' ? 'No artists yet' : 'No artist matches'}
        cause={saisie.trim() === ''
          ? 'Artists appear once the library has been scanned.'
          : `Nothing in your library matches “${saisie.trim()}”.`}
      />
    {:else}
      <div class="grille" bind:this={grille} onclick={auClic} oncontextmenu={auClicDroit} role="presentation">
        {#each artistes as artiste, i (artiste.nom)}
          <button type="button" class="carte" data-index={i} data-action="ouvrir">
            <!-- Pas de photo d'artiste : rien dans la bibliothèque n'en porte. La pochette du
                 premier album tient ce rôle, en rond, et c'est ce que V1 faisait. -->
            <span class="rond">
              <Pochette
                cle={artiste.albums[0]?.cle ?? artiste.nom}
                genre="album"
                chemins={artiste.albums[0]?.pistes.map((p) => p.path) ?? []}
                taille={140}
                nom={artiste.nom}
                rayon="50%"
              />
            </span>
            <span class="nom">{artiste.nom}</span>
            <span class="sous">{compte(artiste.albums.length, 'album')} · {compte(artiste.pistes.length, 'track')}</span>
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  .vue {
    position: relative;
    padding: var(--sp-lg) 30px var(--sp-2xl);
  }

  .dedans {
    padding-right: 26px;
    margin-top: 26px;
  }

  /* Colonnes fixes de 140 px, écart `28px 24px` : les mesures de la planche. */
  .grille {
    display: grid;
    grid-template-columns: repeat(auto-fill, 140px);
    gap: 28px var(--sp-xl);
  }

  .carte {
    width: 140px;
    display: block;
    text-align: center;
    transition: transform 0.3s var(--ease-out-expo);
  }

  .carte:hover {
    transform: translateY(-6px);
  }

  .rond {
    display: block;
    width: 140px;
    height: 140px;
    margin-bottom: var(--sp-md);
    border-radius: 50%;
    overflow: hidden;
  }

  .nom {
    display: block;
    font-size: var(--fs-label);
    font-weight: 500;
    color: var(--color-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sous {
    display: block;
    margin-top: 3px;
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    color: var(--color-text-muted);
    font-variant-numeric: tabular-nums;
  }

  @media (prefers-reduced-motion: reduce) {
    .carte:hover { transform: none; }
  }
</style>
