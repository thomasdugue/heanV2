<script lang="ts">
  // La plaque de métal brossé des planches : le seul objet de l'interface qui ne soit pas plat.
  //
  // **Pourquoi du métal.** Tout le reste de Hean est monochrome et mat. Cette plaque-ci dit
  // « le signal sort tel qu'il est entré », et c'est la seule affirmation que l'application se
  // permette sur la qualité de ce qu'on entend. Les planches lui donnent donc la matière d'une
  // plaque d'appareil : dégradé à cinq arrêts, arête claire en haut, arête sombre en bas, ombre
  // portée d'un pixel. Un badge plat en aurait fait une étiquette parmi d'autres.
  //
  // **Deux variantes, deux gestes.** Dans la bande d'accueil (`hero`) elle s'incline sous la
  // souris : perspective de 500 px, 6 degrés au plus, et le reflet suit le curseur. Dans la
  // barre de lecture (`barre`) elle ne s'incline pas — on ne survole pas une barre de 20 px —
  // mais un reflet la traverse en boucle.
  //
  // **Le cycle.** Les caractéristiques se lisent, puis le mot sort, puis on revient. Les deux
  // parts partagent la même durée, ce qui les garde en phase, et un balayage clair accompagne
  // la bascule. Deux durées relevées dans les `animation-duration` des planches `Main` et
  // `Plein` : 7 s pour la bande et 5 s pour la barre, mesurées sur leurs feuilles de style.
  //
  // Les matières sont des TOKENS, pas des valeurs écrites ici : `--plaque-metal`,
  // `--plaque-relief`, `--plaque-reflet`, `--plaque-balai`. Elles vivent dans
  // `bootstrap/02-design/tokens-canevas.css`, la seconde source du générateur — les planches
  // sont postérieures à la cible de parité V1 et ont donc leur propre fichier. Un détecteur
  // refuse toute couleur écrite hors des tokens, et il a raison : V1 avait cinq couleurs qui
  // divergeaient de sa propre documentation.
  interface Props {
    /** Les caractéristiques : « FLAC · 24 bit · 192 kHz », ou « SRC 24/192 → OUT 24/192 ». */
    specs: string;
    /** Le mot qui alterne avec elles. */
    mot: string;
    /** Ce qu'un lecteur d'écran lit : une phrase, pas deux fragments qui clignotent. */
    dit: string;
    variante?: 'hero' | 'barre';
  }

  let { specs, mot, dit, variante = 'hero' }: Props = $props();

  // L'inclinaison vit en état et non en CSS : elle dépend de la position du curseur DANS
  // l'élément, ce qu'aucun sélecteur ne sait exprimer.
  let rx = $state(0);
  let ry = $state(0);
  let echelle = $state(1);
  let reflet = $state(-120);
  let tenue = $state(false);

  const MAX = 6;

  function suivre(e: MouseEvent): void {
    if (variante !== 'hero') return;
    const cadre = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = (e.clientX - cadre.left) / cadre.width;
    const y = (e.clientY - cadre.top) / cadre.height;
    tenue = true;
    // L'axe X s'incline à l'INVERSE du mouvement vertical : c'est ce qui donne l'impression
    // que la plaque se penche vers la souris au lieu de s'en détourner.
    rx = (0.5 - y) * 2 * MAX;
    ry = (x - 0.5) * 2 * MAX;
    echelle = 1.04;
    reflet = -120 + x * 240;
  }

  function lacher(): void {
    tenue = false;
    rx = 0;
    ry = 0;
    echelle = 1;
    reflet = -120;
  }
</script>

<span
  class="plaque {variante}"
  class:tenue
  role="img"
  aria-label={dit}
  onmousemove={suivre}
  onmouseleave={lacher}
  style:transform="perspective(500px) rotateX({rx}deg) rotateY({ry}deg) scale({echelle})"
>
  {#if variante === 'hero'}
    <span class="reflet" aria-hidden="true" style:transform="translateX({reflet}%)"></span>
    <span class="vis" aria-hidden="true"></span>
  {/if}

  <span class="boite" aria-hidden="true">
    <span class="ligne specs">{specs}</span>
    <span class="ligne mot">{mot}</span>
    <span class="balai" aria-hidden="true"></span>
  </span>
</span>

<style>
  .plaque {
    position: relative;
    overflow: hidden;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 4px 10px;
    border-radius: 3px;
    white-space: nowrap;
    cursor: default;
    transform-style: preserve-3d;
    background: var(--plaque-metal);
    box-shadow: var(--plaque-relief);
    transition: transform 420ms var(--ease-smooth);
  }

  /* Pendant le survol la plaque suit la souris SANS transition : une transition de 420 ms sur
     un mouvement continu donne un objet qui traîne derrière le curseur. */
  .plaque.tenue {
    transition: transform 80ms linear;
  }

  /* La variante de la barre de lecture : plus large, plus plate, et un reflet qui la traverse
     tout seul puisque personne ne survole une barre de 20 px de haut. */
  .plaque.barre {
    justify-content: center;
    gap: 5px;
    min-width: 190px;
    height: 20px;
    padding: 0 var(--sp-sm);
    border-radius: var(--radius-sm);
    border: 1px solid var(--plaque-bord);
    box-sizing: border-box;
    background: var(--plaque-lustre), var(--plaque-metal);
    background-size: 300% 100%, 100% 100%;
    box-shadow: var(--plaque-relief-barre);
    animation: lustre 5s var(--ease-smooth) infinite;
  }

  @keyframes lustre {
    0% { background-position: 200% center, 0 0; }
    28% { background-position: -200% center, 0 0; }
    100% { background-position: -200% center, 0 0; }
  }

  .reflet {
    position: absolute;
    top: -40%;
    bottom: -40%;
    left: -60%;
    right: -60%;
    pointer-events: none;
    background: var(--plaque-reflet);
    transition: transform 420ms var(--ease-smooth);
  }

  .plaque.tenue .reflet {
    transition: transform 80ms linear;
  }

  /* La vis : un point sombre de 5 px, avec une lumière en haut. C'est ce détail qui fait lire
     la plaque comme une pièce vissée et non comme un rectangle gris. */
  .vis {
    position: relative;
    flex: 0 0 auto;
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: var(--plaque-encre);
    box-shadow: var(--plaque-vis-lumiere);
  }

  .boite {
    position: relative;
    display: block;
    flex: 0 0 auto;
    min-width: 150px;
    height: 13px;
  }

  .plaque.barre .boite {
    min-width: 0;
    flex: 1 1 auto;
    height: 12px;
  }

  .ligne {
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    white-space: nowrap;
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    font-weight: 700;
    color: var(--plaque-encre);
    text-shadow: var(--plaque-encre-lumiere);
    font-variant-numeric: tabular-nums;
  }

  .specs {
    letter-spacing: 0.04em;
    animation: cycle-specs 7s var(--ease-smooth) infinite;
  }

  /* Les capitales sont ici et non dans la chaîne passée : c'est ce qui permet au composant de
     n'en recevoir qu'une seule, au lieu d'une par variante qui finissait par diverger. Et
     l'interlettrage est celui des planches — 3 px sur 9 px, soit 0,33 em — parce que c'est
     l'espacement qui fait lire le mot comme une gravure et non comme une étiquette. */
  .mot {
    text-transform: uppercase;
    letter-spacing: 0.33em;
    animation: cycle-mot 7s var(--ease-smooth) infinite;
  }

  .plaque.barre .specs,
  .plaque.barre .mot {
    animation-duration: 5s;
  }

  /* Le balayage : une bande claire qui traverse au moment exact de la bascule. Sans elle, les
     deux textes se croisent en fondu et on voit les deux à la fois pendant un instant. */
  .balai {
    position: absolute;
    top: -8px;
    bottom: -8px;
    left: -40%;
    right: -40%;
    pointer-events: none;
    background: var(--plaque-balai);
    animation: cycle-balai 7s var(--ease-smooth) infinite;
  }

  .plaque.barre .balai {
    animation-duration: 5s;
  }

  @keyframes cycle-specs {
    0% { opacity: 1; clip-path: inset(0 100% 0 0); }
    7% { opacity: 1; clip-path: inset(0 0 0 0); }
    44% { opacity: 1; clip-path: inset(0 0 0 0); }
    50% { opacity: 0; clip-path: inset(0 0 0 100%); }
    93% { opacity: 0; clip-path: inset(0 0 0 100%); }
    100% { opacity: 1; clip-path: inset(0 100% 0 0); }
  }

  @keyframes cycle-mot {
    0% { opacity: 0; clip-path: inset(0 100% 0 0); }
    44% { opacity: 0; clip-path: inset(0 100% 0 0); }
    57% { opacity: 1; clip-path: inset(0 0 0 0); }
    90% { opacity: 1; clip-path: inset(0 0 0 0); }
    100% { opacity: 0; clip-path: inset(0 0 0 100%); }
  }

  @keyframes cycle-balai {
    0%, 40% { transform: translateX(-140%); }
    52% { transform: translateX(140%); }
    52.01%, 89% { transform: translateX(-140%); }
    100% { transform: translateX(140%); }
  }

  /* Tout s'arrête : les caractéristiques restent lisibles, le mot reste caché, et la plaque
     ne s'incline plus. Un cycle permanent sur l'élément le plus regardé de l'écran est
     exactement ce qu'une réduction des animations demande de supprimer. */
  @media (prefers-reduced-motion: reduce) {
    .plaque,
    .plaque.barre,
    .reflet,
    .balai,
    .specs,
    .mot {
      animation: none;
      transition: none;
    }

    .specs { opacity: 1; clip-path: none; }
    .mot { opacity: 0; }
    .balai { opacity: 0; }
  }
</style>
