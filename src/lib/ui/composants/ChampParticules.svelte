<script lang="ts">
  // Le champ de particules du plein écran, tel que la planche `Plein` le dessine.
  //
  // **C'est la seule chose décorative de Hean, et elle vient de V1.** Deux lignes qui
  // convergent vers un point à gauche, une lueur à ce point, un courant qui en repart vers la
  // droite, et de la poussière qui dérive lentement dans tout le cadre. C'est ce qu'on regarde
  // pendant qu'on écoute, et c'est la raison d'être du plein écran.
  //
  // ⚠️ **Pas de canvas, pas de `requestAnimationFrame`.** Un canvas de particules a déjà été
  // essayé sur la bande d'accueil et provoquait une boucle de rendu (voir `BandeLecture`).
  // Ici tout est en CSS : le compositeur du navigateur anime `transform` et `opacity` sur son
  // propre fil, donc rien ne touche le fil de l'interface — et la lecture ne saute pas parce
  // qu'une poussière traverse l'écran.
  //
  // **Les positions sont tirées une fois, de façon déterministe.** Un `Math.random()` donnerait
  // un champ différent à chaque ouverture, ce qui rend un défaut d'affichage impossible à
  // reproduire. Le générateur est un xorshift à graine fixe : le même champ à chaque fois,
  // sur toutes les machines.

  interface Props {
    /** Vrai pendant la lecture. À l'arrêt le champ ralentit — il ne s'arrête pas, parce qu'un
     *  écran parfaitement figé ressemble à une application plantée. */
    joue?: boolean;
    /** Le niveau de sortie mesuré par le moteur, de 0 à 1 — valeur efficace du signal qui
     *  part vraiment au DAC, égaliseur et volume compris (`audio/coreaudio/rendu.rs`). */
    niveau?: number;
  }

  let { joue = true, niveau = 0 }: Props = $props();

  // **Le champ respire avec le son, et c'est la seule variable qui vient du moteur.** V1
  // pilotait l'amplitude de ses particules par la valeur efficace ; ici elle arrive par le
  // sondage de `playback_state`, dont la période est de 100 ms — ni mesurée ni estimée : c'est
  // une constante de `etat/lecture.svelte.ts`, le réglage du sondage lui-même.
  // Elle ne pilote **que des propriétés composées**, `opacity` et `transform`, avec une
  // transition de 120 ms : estimée juste au-dessus de cette période pour qu'un pas de sondage
  // soit toujours recouvert par le précédent.
  // Aucun `requestAnimationFrame` n'est introduit : la règle en tête de ce fichier tient, et
  // c'est le compositeur qui lisse.
  const respiration = $derived(Math.max(0, Math.min(1, niveau)));

  /** 54 poussières et 16 particules de courant : les nombres de la planche. */
  const POUSSIERES = 54;
  const COURANT = 16;

  /** Un xorshift32 : court, déterministe, et sans dépendance. La graine est arbitraire. */
  function tirage(graine: number): () => number {
    let x = graine;
    return () => {
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      // `>>> 0` ramène dans les entiers non signés : sans lui le signe fait sortir de [0,1[.
      return ((x >>> 0) % 100_000) / 100_000;
    };
  }

  interface Poussiere {
    x: number;
    y: number;
    taille: number;
    teinte: string;
    duree: number;
    retard: number;
    dx: number;
    dy: number;
    opacite: number;
  }

  /** Les quatre teintes de la planche : blanc, et trois bleus de plus en plus profonds.
   *
   *  ⚠️ Des `var()` et pas des valeurs : une couleur écrite ici serait **invisible** au
   *  détecteur de couleurs en dur, qui ne lit que les `.css` et les blocs `<style>`. Et les
   *  mêmes triplets servent trois lignes plus bas pour les traits — écrits deux fois, une
   *  retouche du canevas en changerait un et pas l'autre. */
  const TEINTES = [
    'var(--particule-blanc)',
    'var(--particule-clair)',
    'var(--particule-moyen)',
    'var(--particule-sombre)',
  ];

  const poussieres = ((): Poussiere[] => {
    const r = tirage(0x9e37_79b9);
    return Array.from({ length: POUSSIERES }, () => ({
      // En pourcentage et non en pixels : la planche fait 1 280 × 800, une fenêtre non.
      x: r() * 100,
      y: r() * 100,
      taille: 1 + r() * 2,
      teinte: TEINTES[Math.floor(r() * TEINTES.length)] ?? TEINTES[0] ?? '',
      duree: 9 + r() * 11,
      retard: -r() * 20,
      dx: 90 + r() * 450,
      dy: (r() - 0.5) * 400,
      opacite: 0.2 + r() * 0.55,
    }));
  })();

  const courant = ((): { taille: number; teinte: string; duree: number; retard: number }[] => {
    const r = tirage(0x1234_5678);
    return Array.from({ length: COURANT }, () => ({
      taille: 1 + r() * 1.6,
      teinte: TEINTES[Math.floor(r() * TEINTES.length)] ?? TEINTES[0] ?? '',
      duree: 3.5 + r() * 2,
      retard: -r() * 5,
    }));
  })();
</script>

<div class="champ" class:lent={!joue} style:--niveau={respiration} aria-hidden="true">
  <!-- Les deux lignes qui convergent et le courant qui en repart. Un seul `<svg>`, parce que
       ce sont des traits et non des éléments : rien ici n'est cliquable ni lisible. -->
  <svg viewBox="0 0 1280 800" preserveAspectRatio="none">
    <path d="M 0 0 L 666 400" />
    <path d="M 0 800 L 666 400" />
    <path class="courant" d="M 706 400 Q 900 460 1000 378 T 1278 400" />
  </svg>

  <span class="lueur"></span>

  {#each poussieres as p, i (i)}
    <span
      class="poussiere"
      style:left="{p.x}%"
      style:top="{p.y}%"
      style:width="{p.taille}px"
      style:height="{p.taille}px"
      style:background={p.teinte}
      style:--dx="{p.dx}px"
      style:--dy="{p.dy}px"
      style:--haut={p.opacite}
      style:--bas={p.opacite / 2}
      style:animation-duration="{p.duree}s"
      style:animation-delay="{p.retard}s"
    ></span>
  {/each}

  {#each courant as c, i (i)}
    <span
      class="goutte"
      style:width="{c.taille}px"
      style:height="{c.taille}px"
      style:background={c.teinte}
      style:animation-duration="{c.duree}s"
      style:animation-delay="{c.retard}s"
    ></span>
  {/each}
</div>

<style>
  .champ {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
  }

  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }

  svg path {
    fill: none;
    stroke: var(--trait-convergence);
    stroke-width: 1;
  }

  svg path.courant {
    stroke: var(--trait-courant);
    /* Le courant suit le niveau : c'est le trait qui part du point de convergence, donc celui
       qui lit comme « ce qui sort ». À zéro il reste visible — le dessin de la planche ne
       disparaît pas quand la musique est en pause. */
    opacity: calc(0.45 + var(--niveau, 0) * 0.55);
    transition: opacity 120ms linear;
  }

  /* La lueur au point de convergence : un gradient radial de 180 px à 7 %, à 52 % de la
     largeur et 50 % de la hauteur — les coordonnées de la planche ramenées en proportions. */
  .lueur {
    position: absolute;
    left: 52%;
    top: 50%;
    width: 180px;
    height: 180px;
    margin: -90px 0 0 -90px;
    border-radius: 50%;
    background: var(--lueur-convergence);
    display: block;
    /* La lueur enfle de 8 % au maximum. Mesuré à l'œil sur la planche : au-delà, le point de
       convergence se met à pulser comme un gyrophare et on ne regarde plus que lui. */
    opacity: calc(0.6 + var(--niveau, 0) * 0.4);
    transform: scale(calc(0.96 + var(--niveau, 0) * 0.08));
    transition:
      opacity 120ms linear,
      transform 120ms linear;
  }

  .poussiere,
  .goutte {
    position: absolute;
    border-radius: 50%;
    display: block;
    animation-timing-function: linear;
    animation-iteration-count: infinite;
  }

  /* UNE seule règle d'animation pour 54 particules : les distances sont des variables posées
     sur chaque élément, et `var()` se résout contre l'élément animé. La planche écrivait 54
     blocs `@keyframes` — un par poussière — ce qu'un générateur peut produire et qu'un humain
     ne peut pas relire. */
  .poussiere {
    animation-name: deriver;
  }

  @keyframes deriver {
    0% { transform: translate(0, 0); opacity: 0; }
    12% { opacity: var(--haut, 0.4); }
    80% { opacity: var(--bas, 0.2); }
    100% { transform: translate(var(--dx, 200px), var(--dy, 0)); opacity: 0; }
  }

  /* Le courant : les gouttes partent du point de convergence et filent vers la droite en
     ondulant. `offset-path` de la planche demanderait le tracé en dur ; une translation avec
     un creux au milieu donne la même lecture et suit la largeur de la fenêtre. */
  .goutte {
    left: 52%;
    top: 50%;
    animation-name: filer;
  }

  @keyframes filer {
    0% { transform: translate(0, 0); opacity: 0; }
    8% { opacity: 1; }
    50% { transform: translate(24vw, 3vh); }
    86% { opacity: 0.6; }
    100% { transform: translate(50vw, 0); opacity: 0; }
  }

  /* À l'arrêt, tout ralentit de moitié au lieu de s'arrêter : un écran parfaitement figé
     ressemble à une application plantée, et c'est la première chose qu'on vérifie quand le
     son s'est tu. */
  .lent .poussiere,
  .lent .goutte {
    animation-duration: 36s;
  }

  @media (prefers-reduced-motion: reduce) {
    .poussiere,
    .goutte {
      animation: none;
      opacity: 0.35;
    }
  }
</style>
