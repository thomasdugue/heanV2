<script lang="ts">
  // Le badge de qualité : `24/192`, sur une échelle de métaux.
  //
  // ⚠️ **C'est une décision ouverte de Thomas, et elle est portée telle quelle.** L'échelle
  // — argent 44,1 kHz, bronze 48, platine 96, or 192 — contredit la première règle du
  // système de design (« aucune couleur d'accent statique hors erreur et statut »). Trois
  // sorties sont possibles : tout en monochrome, les métaux assumés comme exception
  // documentée, ou le statu quo. Le projet dit « porter d'abord, améliorer sur un défaut
  // mesuré » : V1 est donc reproduite, et les quatre teintes sont des tokens pour que
  // trancher coûte quatre lignes.
  //
  // Le `hires-badge` violet des carrousels de V1, lui, **n'est pas porté** : il dit la même
  // chose que ce badge-ci dans une autre couleur, sur un autre écran, et aucune trace de
  // décision ne le justifie. Un seul langage pour un seul fait.

  interface Props {
    bits: number | null;
    echantillonnage: number | null;
    /** `liste` pour une ligne de piste, `carte` pour un carrousel : même badge, 1 px d'écart. */
    taille?: 'liste' | 'carte';
    /** `courte` écrit `24/192`, `longue` écrit `24 bit · 192 kHz`. La planche `Albums` emploie
     *  la longue sur ses cartes, où la place existe et où le mot lève l'ambiguïté. */
    forme?: 'courte' | 'longue';
  }

  let { bits, echantillonnage, taille = 'liste', forme = 'courte' }: Props = $props();

  /** Le palier, en kHz. C'est la fréquence qui décide du métal, jamais la profondeur. */
  const palier = $derived.by(() => {
    const hz = echantillonnage ?? 0;
    if (hz >= 176_400) return 'or';
    if (hz >= 88_200) return 'platine';
    if (hz >= 48_000) return 'bronze';
    if (hz > 0) return 'argent';
    return 'aucun';
  });

  /** `24/192`, et `192` seul quand la profondeur manque — un MP3 n'en a pas. En forme longue,
   *  `44.1` garde sa décimale : c'est la fréquence du CD, et `44` ne la nomme pas. */
  const texte = $derived.by(() => {
    const hz = echantillonnage ?? 0;
    if (hz <= 0) return bits !== null && bits > 0 ? `${bits} bit` : '—';
    if (forme === 'longue') {
      const khz = Number((hz / 1000).toFixed(1)).toString();
      return bits !== null && bits > 0 ? `${bits} bit · ${khz} kHz` : `${khz} kHz`;
    }
    const khz = Math.round(hz / 1000);
    return bits !== null && bits > 0 ? `${bits}/${khz}` : `${khz}k`;
  });
</script>

<span class="badge" data-palier={palier} data-taille={taille}>{texte}</span>

<style>
  .badge {
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    font-weight: 600;
    letter-spacing: 0.3px;
    padding: 3px 8px;
    border-radius: var(--radius-sm);
    font-variant-numeric: tabular-nums;
    justify-self: start;
    white-space: nowrap;
    /* L'ombre portée du texte vient de V1 : sur un dégradé clair, le blanc du texte a besoin
       d'être détaché, sinon « 24/192 » devient illisible au milieu de l'or. */
    text-shadow: 0 1px 2px var(--fond-plaque);
    color: var(--color-accent);
  }

  .badge[data-taille='carte'] {
    padding: 2px 6px;
  }

  /* Les quatre métaux. Le dégradé à cinq arrêts est celui de V1 ; ses nuances sont
     dérivées du token par `color-mix`, donc une seule valeur par métal est à maintenir. */
  .badge[data-palier='or'] {
    background: linear-gradient(
      135deg,
      color-mix(in srgb, var(--metal-or) 42%, black) 0%,
      color-mix(in srgb, var(--metal-or) 72%, black) 30%,
      var(--metal-or) 50%,
      color-mix(in srgb, var(--metal-or) 72%, black) 70%,
      color-mix(in srgb, var(--metal-or) 42%, black) 100%
    );
    border: 1px solid color-mix(in srgb, var(--metal-or) 72%, black);
  }

  .badge[data-palier='platine'] {
    background: linear-gradient(
      135deg,
      color-mix(in srgb, var(--metal-platine) 42%, black) 0%,
      color-mix(in srgb, var(--metal-platine) 72%, black) 30%,
      var(--metal-platine) 50%,
      color-mix(in srgb, var(--metal-platine) 72%, black) 70%,
      color-mix(in srgb, var(--metal-platine) 42%, black) 100%
    );
    border: 1px solid color-mix(in srgb, var(--metal-platine) 72%, black);
    /* Le platine est la teinte la plus claire des quatre : le texte blanc y passe en noir,
       sinon il disparaît au milieu du dégradé. */
    color: var(--color-bg);
    text-shadow: none;
  }

  .badge[data-palier='bronze'] {
    background: linear-gradient(
      135deg,
      color-mix(in srgb, var(--metal-bronze) 42%, black) 0%,
      color-mix(in srgb, var(--metal-bronze) 72%, black) 30%,
      var(--metal-bronze) 50%,
      color-mix(in srgb, var(--metal-bronze) 72%, black) 70%,
      color-mix(in srgb, var(--metal-bronze) 42%, black) 100%
    );
    border: 1px solid color-mix(in srgb, var(--metal-bronze) 72%, black);
  }

  .badge[data-palier='argent'] {
    background: linear-gradient(
      135deg,
      color-mix(in srgb, var(--metal-argent) 42%, black) 0%,
      color-mix(in srgb, var(--metal-argent) 72%, black) 30%,
      var(--metal-argent) 50%,
      color-mix(in srgb, var(--metal-argent) 72%, black) 70%,
      color-mix(in srgb, var(--metal-argent) 42%, black) 100%
    );
    border: 1px solid color-mix(in srgb, var(--metal-argent) 72%, black);
  }

  /* Pas de qualité connue : le badge reste, neutre. Il ne disparaît pas, parce que la
     colonne doit garder sa largeur — une grille dont les colonnes bougent d'une ligne à
     l'autre est le défaut que la vue Pistes paie le plus cher. */
  .badge[data-palier='aucun'] {
    background: var(--color-bg-hover);
    color: var(--color-text-muted);
    border: 1px solid transparent;
    text-shadow: none;
  }
</style>
