<script lang="ts">
  // La grille des albums, **à la planche `Albums`**.
  //
  // Ce qui a changé le 2026-12-02 : la rangée d'outils (chercher, retour, réglages), le rail
  // alphabétique à droite, le badge de qualité sur chaque carte, et la grille en colonnes
  // FIXES de 180 px au lieu de `minmax(180px, 1fr)`. La différence se voit sur une fenêtre
  // large : en `1fr`, douze albums s'étalent jusqu'à 300 px de côté et la grille n'a plus de
  // rythme ; en colonnes fixes, les cartes gardent leur taille et l'espace va aux gouttières.
  //
  // ⚠️ **Un défaut relevé sur la cible de parité, non reproduit sur les planches** : la
  // première vignette de la grille débordait, son titre commençait hors de la carte. Trois
  // cartes ne suffisent pas à provoquer le cas ; la grille complète, si. À vérifier à l'écran.
  import BarreOutils from '../coquille/BarreOutils.svelte';
  import CarteAlbum from '../composants/CarteAlbum.svelte';
  import EnteteVue from './EnteteVue.svelte';
  import EtatVide from '../composants/EtatVide.svelte';
  import RailAlphabet from '../composants/RailAlphabet.svelte';
  import { grouperEnAlbums, type Album } from '../../library/groupement';
  import { toutesLesPistes } from '../../library/etat.svelte';
  import { allerALAlbum } from '../../etat/vue.svelte';
  import { ouvrirLePanneau } from '../../etat/panneau.svelte';
  import { ouvrirLeRetour } from '../../etat/retour.svelte';
  import { compte } from '../affichage';
  import { cleDeTri, initiale, initiales } from '../tri';
  import { cibleDAlbum } from '../cibles';
  import { gestes } from '../gestes';

  interface Props {
    /** Les clés d'album les plus récemment entrées en bibliothèque, venues de la base. */
    recemment?: readonly string[];
  }

  let { recemment = [] }: Props = $props();

  const TRIS = [
    { id: 'artiste', libelle: 'Artist A → Z' },
    { id: 'artiste-desc', libelle: 'Artist Z → A' },
    { id: 'album', libelle: 'Album A → Z' },
    { id: 'album-desc', libelle: 'Album Z → A' },
    { id: 'recents', libelle: 'Recently added', court: 'date added' },
  ] as const;

  let tri = $state<string>('artiste');
  let saisie = $state('');
  let grille: HTMLDivElement | undefined = $state();

  const tous = $derived(grouperEnAlbums(toutesLesPistes()));

  const albums = $derived.by(() => {
    const quoi = saisie.trim().toLowerCase();
    const filtres = quoi === ''
      ? [...tous]
      : tous.filter((a) => `${a.nom} ${nomArtiste(a)}`.toLowerCase().includes(quoi));

    if (tri === 'recents') {
      // L'ordre vient de la BASE (`ajoutee_le`) : le frontend ne peut pas le déduire, la date
      // d'entrée n'est pas sur la piste. Les albums absents de la liste suivent, dans leur
      // ordre habituel — ils sont simplement plus vieux que les douze derniers.
      const rang = new Map(recemment.map((cle, i) => [cle, i]));
      return filtres.sort(
        (a, b) => (rang.get(a.cle) ?? Infinity) - (rang.get(b.cle) ?? Infinity) || a.nom.localeCompare(b.nom),
      );
    }
    const sens = tri.endsWith('-desc') ? -1 : 1;
    // `cleDeTri` partout : le rail retire l'article initial, la liste doit le retirer aussi.
    if (tri.startsWith('artiste')) {
      return filtres.sort(
        (a, b) =>
          sens *
          (cleDeTri(nomArtiste(a)).localeCompare(cleDeTri(nomArtiste(b))) ||
            cleDeTri(a.nom).localeCompare(cleDeTri(b.nom))),
      );
    }
    return filtres.sort(
      (a, b) => sens * (cleDeTri(a.nom).localeCompare(cleDeTri(b.nom)) || a.cle.localeCompare(b.cle)),
    );
  });

  /** Ce qui porte l'initiale du rail : l'artiste quand c'est lui qui trie, l'album sinon. */
  const parQuoi = $derived(tri.startsWith('artiste') ? nomArtiste : (a: Album) => a.nom);
  const lettres = $derived(tri === 'recents' ? [] : initiales(albums.map(parQuoi)));

  function nomArtiste(a: Album): string {
    return a.pistes[0]?.album_artiste?.trim() || a.pistes[0]?.artiste || '';
  }

  function auClic(e: MouseEvent): void {
    const album = sousLePointeur(e);
    if (album) allerALAlbum(album);
  }

  /** Le clic droit ouvre le menu de l'ALBUM — trois verbes, pas ceux d'une piste. */
  function auClicDroit(e: MouseEvent): void {
    const album = sousLePointeur(e);
    if (!album) return;
    e.preventDefault();
    gestes.ouvrirLeMenu(cibleDAlbum(album), e);
  }

  /** La carte visée, par délégation : la grille porte un seul écouteur pour 300 cartes. */
  function sousLePointeur(e: MouseEvent): Album | undefined {
    const carte = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-index]');
    return carte ? albums[Number(carte.dataset.index)] : undefined;
  }

  /** Amène la première carte de cette initiale en haut de la zone qui défile. */
  function allerALaLettre(l: string): void {
    const i = albums.findIndex((a) => initiale(parQuoi(a)) === l);
    if (i < 0) return;
    grille?.children[i]?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
</script>

<div class="vue">
  <BarreOutils
    id="q-albums"
    invite="Search albums"
    bind:valeur={saisie}
    onreglages={() => ouvrirLePanneau('reglages')}
    onretour={ouvrirLeRetour}
  />

  <RailAlphabet {lettres} onaller={allerALaLettre} />

  <div class="dedans">
    <EnteteVue
      titre="Albums"
      compte={compte(albums.length, 'album')}
      tris={TRIS}
      triActif={tri}
      ontrier={(id) => (tri = id)}
    />

    {#if albums.length === 0}
      <EtatVide
        titre={saisie.trim() === '' ? 'No albums yet' : 'No album matches'}
        cause={saisie.trim() === ''
          ? 'Albums appear once a folder or a network share has been scanned.'
          : `Nothing in your library matches “${saisie.trim()}”.`}
      />
    {:else}
      <div class="grille" bind:this={grille} onclick={auClic} oncontextmenu={auClicDroit} role="presentation">
        {#each albums as album, i (album.cle)}
          <CarteAlbum {album} index={i} avecBadge />
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  /* `20px 30px 32px` : la mesure de la planche. `relative`, parce que le rail alphabétique
     est posé en absolu par rapport à cette zone. */
  .vue {
    position: relative;
    padding: var(--sp-lg) 30px var(--sp-2xl);
  }

  /* 26 px à droite : la gouttière que le rail occupe. Sans elle, les lettres recouvrent la
     dernière colonne de cartes. */
  .dedans {
    padding-right: 26px;
    margin-top: 26px;
  }

  /* Des colonnes FIXES de 180 px, pas `minmax(180px, 1fr)` : voir l'en-tête. */
  .grille {
    display: grid;
    grid-template-columns: repeat(auto-fill, 180px);
    gap: var(--sp-xl);
  }
</style>
