<script lang="ts">
  // La courbe de l'égaliseur : huit points qu'on tire, tels que la planche `PanEq` les pose.
  //
  // **Une courbe et pas huit curseurs verticaux.** Un égaliseur se lit comme une forme — on
  // voit d'un coup qu'on a creusé le médium — et huit curseurs demandent de reconstruire
  // cette forme dans sa tête. C'est la planche qui tranche, et elle a raison : la version
  // d'avant avait dix curseurs et on ne voyait pas ce qu'on faisait.
  //
  // **Le geste se suit sur la FENÊTRE**, pas sur le point : une souris qui sort du cadre
  // pendant qu'on tire ne doit pas lâcher la bande. C'est la même raison qu'à la poignée de
  // la barre latérale, et c'est aussi pourquoi le drag & drop HTML5 n'est employé nulle part
  // — il ne fonctionne pas dans la WebView (PLAT-4).
  //
  // **Et chaque point est focalisable.** Les flèches le déplacent d'un demi-décibel. Un
  // contrôle qui n'existe qu'à la souris est un contrôle que la tabulation ne voit pas.
  interface Props {
    /** Les huit gains, de −12 à +12 dB. Liés : ce composant les modifie. */
    gains: number[];
    /** Les fréquences affichées sous l'axe. */
    bandes: readonly number[];
    /** Gris quand l'égaliseur est éteint : la courbe reste lisible, elle n'agit plus. */
    actif: boolean;
  }

  let { gains = $bindable(), bandes, actif }: Props = $props();

  // Le cadre de la planche : 280 × 140, marges 20 à gauche et à droite, 10 en haut et en bas.
  const L = 280;
  const H = 140;
  const X0 = 20;
  const X1 = 260;
  const Y0 = 10;
  const Y1 = 130;
  const MAX_DB = 12;
  /** Le demi-décibel : le pas de la planche, et celui des flèches du clavier. */
  const PAS = 0.5;

  let cadre: SVGSVGElement | undefined = $state();
  let tiree = $state<number | null>(null);

  const pasX = $derived((X1 - X0) / (gains.length - 1));
  const points = $derived(gains.map((g, i) => ({ i, x: X0 + i * pasX, y: enY(g) })));

  function enY(db: number): number {
    // 0 dB tombe au milieu : `Y1` est −12, `Y0` est +12.
    return Y1 - ((db + MAX_DB) / (2 * MAX_DB)) * (Y1 - Y0);
  }

  function enDb(y: number): number {
    const brut = ((Y1 - y) / (Y1 - Y0)) * 2 * MAX_DB - MAX_DB;
    const borne = Math.max(-MAX_DB, Math.min(MAX_DB, brut));
    // Arrondi au demi-décibel : sans lui, la valeur annoncée aurait quatre décimales et le
    // chiffre lu ne correspondrait pas au son.
    return Math.round(borne / PAS) * PAS;
  }

  /** Le tracé : des segments droits entre les points. La planche ne lisse pas, et c'est
   *  honnête — un lissage dessinerait des gains entre les bandes, qui n'existent pas. */
  const trace = $derived(points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' '));
  const remplissage = $derived(`${trace} L ${X1} ${enY(0)} L ${X0} ${enY(0)} Z`);

  function poser(i: number, y: number): void {
    const db = enDb(y);
    // Le pas est le demi-décibel : sur 120 px de hauteur utile, un demi-décibel fait 2,5 px,
    // donc la plupart des `mousemove` tombent sur la valeur déjà posée. Sans ce retour, chacun
    // réaffectait quand même `gains`, ce qui relançait tout ce qui en dépend — y compris
    // l'écriture des préférences dans `PanneauEgaliseur`. C'est ce qui faisait accrocher le
    // geste : pas le calcul du filtre, la réaction à une valeur qui n'avait pas changé.
    if (gains[i] === db) return;
    const copie = [...gains];
    copie[i] = db;
    gains = copie;
  }

  function depuisLEvenement(e: MouseEvent): number | null {
    if (!cadre) return null;
    const r = cadre.getBoundingClientRect();
    // Le SVG est mis à l'échelle de son conteneur : on repasse par le `viewBox`.
    return ((e.clientY - r.top) / r.height) * H;
  }

  $effect(() => {
    if (tiree === null) return;
    const bande = tiree;
    const bouge = (e: MouseEvent) => {
      const y = depuisLEvenement(e);
      if (y !== null) poser(bande, y);
    };
    const lache = () => (tiree = null);
    window.addEventListener('mousemove', bouge);
    window.addEventListener('mouseup', lache);
    return () => {
      window.removeEventListener('mousemove', bouge);
      window.removeEventListener('mouseup', lache);
    };
  });

  function auClavier(e: KeyboardEvent, i: number): void {
    const d = e.key === 'ArrowUp' ? PAS : e.key === 'ArrowDown' ? -PAS : 0;
    if (d === 0) return;
    e.preventDefault();
    const copie = [...gains];
    copie[i] = Math.max(-MAX_DB, Math.min(MAX_DB, (copie[i] ?? 0) + d));
    gains = copie;
  }

  function etiquette(hz: number): string {
    return hz >= 1000 ? `${hz / 1000}k` : String(hz);
  }
</script>

<div class="courbe">
  <svg viewBox="0 0 {L} {H}" bind:this={cadre} role="group" aria-label="Equalizer curve, eight bands">
    {#each [-12, -6, 0, 6, 12] as db (db)}
      <line class="grille" class:zero={db === 0} x1={X0} y1={enY(db)} x2={X1} y2={enY(db)} />
    {/each}
    <text class="echelle" x={X0 - 3} y={Y1 + 3} text-anchor="end">-12</text>
    <text class="echelle" x={X0 - 3} y={enY(0) + 3} text-anchor="end">0</text>
    <text class="echelle" x={X0 - 3} y={Y0 + 3} text-anchor="end">+12</text>

    {#each points as p (p.i)}
      <line class="grille" x1={p.x} y1={Y0} x2={p.x} y2={Y1} />
    {/each}

    <path class="aire" class:eteint={!actif} d={remplissage} />
    <path class="trait" class:eteint={!actif} d={trace} />

    {#each points as p (p.i)}
      <circle
        class="point"
        class:eteint={!actif}
        class:tenue={tiree === p.i}
        cx={p.x}
        cy={p.y}
        r={tiree === p.i ? 5 : 4}
        role="slider"
        tabindex="0"
        aria-label="{etiquette(bandes[p.i] ?? 0)} Hz"
        aria-valuemin={-MAX_DB}
        aria-valuemax={MAX_DB}
        aria-valuenow={gains[p.i] ?? 0}
        aria-valuetext="{(gains[p.i] ?? 0) > 0 ? '+' : ''}{gains[p.i] ?? 0} dB"
        onmousedown={() => (tiree = p.i)}
        onkeydown={(e) => auClavier(e, p.i)}
      />
    {/each}
  </svg>

  <div class="axe" aria-hidden="true">
    {#each bandes as hz (hz)}<span>{etiquette(hz)}</span>{/each}
  </div>
</div>

<style>
  .courbe {
    padding: 0 var(--sp-lg);
  }

  svg {
    width: 100%;
    height: auto;
    display: block;
    touch-action: none;
  }

  .grille {
    stroke: var(--color-bg-active);
    stroke-width: 0.5;
  }

  .grille.zero {
    stroke: var(--color-bg-elevated);
    stroke-width: 1;
  }

  .echelle {
    font-family: var(--font-mono);
    font-size: 8px;
    fill: var(--color-text-muted);
  }

  .aire {
    fill: var(--glass-lo);
  }

  .trait {
    fill: none;
    stroke: var(--color-accent);
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .point {
    fill: var(--color-bg-surface);
    stroke: var(--color-accent);
    stroke-width: 1.5;
    cursor: ns-resize;
  }

  .point:hover,
  .point.tenue {
    fill: var(--color-accent);
  }

  /* Éteint, la courbe passe au gris : elle reste lisible — on veut voir le réglage qu'on
     s'apprête à rallumer — mais elle ne prétend plus agir. */
  .trait.eteint,
  .point.eteint {
    stroke: var(--color-text-faint);
  }

  .aire.eteint {
    fill: var(--glass-xs);
  }

  .axe {
    display: flex;
    justify-content: space-between;
    padding-top: 6px;
    font-family: var(--font-mono);
    font-size: 9px;
    letter-spacing: 0.05em;
    color: var(--color-text-muted);
  }
</style>
