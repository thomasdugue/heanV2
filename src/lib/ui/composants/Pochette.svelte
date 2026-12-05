<script lang="ts">
  // Une pochette, demandée seulement quand elle entre dans le champ.
  //
  // **La contrainte héritée de V1, inversée.** Là-bas, `loadThumbnailAsync` vérifiait
  // `imgElement.isConnected` dès l'entrée en file : un `<img>` détaché ne chargeait jamais
  // rien, et il fallait le savoir. Ici c'est l'inverse par construction — c'est l'élément
  // lui-même qui demande son image, quand un `IntersectionObserver` dit qu'il est visible.
  // Un composant jamais monté ne demande rien, et il n'y a plus de règle à retenir.
  //
  // Sans cette paresse, ouvrir la grille des albums lancerait trois cents lectures, dont la
  // plupart sur un NAS : le mutex de `libsmbclient` les sérialiserait, et la pochette de la
  // première ligne arriverait après celles de la vingtième.
  import { pochetteConnue, pochetteDAlbum, pochetteDePiste } from '../../library/pochettes';

  interface Props {
    /** La clé d'album (venue du backend) ou le chemin d'une piste. */
    cle: string;
    genre: 'album' | 'piste';
    /** Les chemins candidats, pour un album. Ignorés pour une piste. */
    chemins?: readonly string[];
    /** Côté en pixels. La pochette est toujours carrée. */
    taille?: number;
    /** Le nom affiché par le lecteur d'écran et par le repli textuel. */
    nom: string;
    /** Le rayon : `radius-lg` pour une carte, `radius-sm` pour une vignette de liste. */
    rayon?: string;
  }

  let { cle, genre, chemins = [], taille = 180, nom, rayon = 'var(--radius-lg)' }: Props = $props();

  let cadre: HTMLDivElement | undefined = $state();
  // `undefined` au départ, et c'est l'effet ci-dessous qui lit le cache : lire `cle` ici
  // n'en capturerait que la valeur initiale, donc une ligne recyclée garderait l'image de
  // la précédente. Svelte le signale, et il a raison.
  let url = $state<string | null | undefined>(undefined);
  let chargee = $state(false);

  // Une seule demande par clé, même si la clé change pendant le vol : `demandee` garde ce
  // qu'on a déjà réclamé, sinon un défilement rapide relance la même lecture distante.
  let demandee = '';

  function demander(): void {
    if (demandee === cle) return;
    demandee = cle;
    const attendue = cle;
    const p = genre === 'album' ? pochetteDAlbum(cle, chemins) : pochetteDePiste(cle);
    void p
      .then((trouvee) => {
        // La clé a pu changer pendant l'aller-retour (recyclage d'une ligne de liste) : on
        // ne pose pas l'image d'un album sur la carte d'un autre.
        if (attendue === cle) url = trouvee;
      })
      .catch(() => {
        // Une pochette qui ne se lit pas n'est pas un échec d'écran : la case reste vide, et
        // le détail part dans le journal côté Rust.
        if (attendue === cle) url = null;
      });
  }

  $effect(() => {
    // Relire `cle` ici abonne l'effet à ses changements : une ligne recyclée redemande.
    const clef = cle;
    const deja = pochetteConnue(clef, genre);
    if (deja !== undefined) {
      url = deja;
      demandee = clef;
      chargee = true;
      return;
    }
    url = undefined;
    chargee = false;
    demandee = '';

    const el = cadre;
    if (!el) return;
    // `rootMargin` : on demande un écran avant que ça entre, pour que le défilement ne
    // laisse pas une bande de carrés vides derrière lui.
    const guetteur = new IntersectionObserver(
      (entrees) => {
        if (entrees.some((e) => e.isIntersecting)) {
          demander();
          guetteur.disconnect();
        }
      },
      { rootMargin: '400px' },
    );
    guetteur.observe(el);
    return () => guetteur.disconnect();
  });
</script>

<div
  class="pochette"
  bind:this={cadre}
  style:--p-taille="{taille}px"
  style:--p-rayon={rayon}
  data-vide={url === null || url === undefined}
>
  {#if url}
    <img
      src={url}
      alt="Cover of {nom}"
      loading="lazy"
      decoding="async"
      class:chargee
      onload={() => (chargee = true)}
    />
  {:else}
    <!-- Le quatrième niveau de repli : un carré uni et une note. Pas un tiret, pas un texte
         d'erreur — une pochette absente est un état normal d'une bibliothèque de fichiers. -->
    <span class="note" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
        <path d="M9 18V5l12-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="18" cy="16" r="3" />
      </svg>
    </span>
  {/if}
</div>

<style>
  /* Les variables posées en ligne portent TOUTES une valeur de repli, et ce n'est pas une
     précaution de style : une variable non définie rend la déclaration invalide, et le
     navigateur l'ignore SANS un mot — même avec `!important`. C'est INV-20, et c'est ce qui a
     rendu l'élément actif de la sidebar de V1 invisible pendant quatre mois. Avec le repli,
     une pochette dont l'appelant oublie la taille s'affiche à 180 px au lieu de disparaître. */
  .pochette {
    width: var(--p-taille, 180px);
    height: var(--p-taille, 180px);
    flex: 0 0 auto;
    border-radius: var(--p-rayon, var(--radius-lg));
    overflow: hidden;
    background: var(--color-bg-lighter);
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
  }

  .pochette[data-vide='true'] {
    /* Un liseré intérieur très faible : sans lui, une case vide sur le fond de la page ne se
       distingue pas d'un trou dans la grille. */
    box-shadow: inset 0 0 0 1px var(--glass-xs);
  }

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    /* L'arrivée d'une image est un changement d'état, donc elle s'anime — une seule fois,
       0,4 s, comme le dit le système. */
    opacity: 0;
    transform: scale(0.97);
    transition:
      opacity 0.4s var(--ease-smooth),
      transform 0.4s var(--ease-smooth);
  }

  img.chargee {
    opacity: 1;
    transform: scale(1);
  }

  .note {
    color: var(--color-text-faint);
    display: flex;
  }

  .note svg {
    /* La note occupe un quart du carré, quelle que soit la taille : une vignette de 40 px et
       une carte de 180 px doivent se lire comme le même composant. */
    width: calc(var(--p-taille, 180px) / 4);
    height: calc(var(--p-taille, 180px) / 4);
  }
</style>
