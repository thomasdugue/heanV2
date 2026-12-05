<script lang="ts">
  // Le corps replié du bloc « Indexing » : ce que la bibliothèque contient, et la porte pour y
  // ajouter quelque chose. La planche `Main` le range DANS ce bloc, pas sous lui — d'où
  // l'absence de bordure ici : celle du bloc parent est déjà la bonne, et deux filets
  // superposés font une ligne deux fois trop épaisse.
  //
  // **C'est le bouton qui manquait, et son absence fermait l'application sur elle-même.**
  // Les réglages ne s'ouvraient que depuis la barre de lecture, qui n'existe que si un
  // morceau joue — donc une bibliothèque qui ne se lit pas, un NAS à ajouter ou un dossier à
  // déclarer n'avaient aucun chemin. Une porte posée derrière ce qu'elle sert à réparer n'est
  // pas une porte.
  //
  // Les cinq nombres viennent du canevas tels quels. Ils ne sont pas décoratifs : ils disent
  // d'un coup d'œil ce que le scan a trouvé, et c'est le seul endroit de l'interface où la
  // répartition des formats se lit — la différence entre « 3 400 pistes » et « 3 400 pistes
  // dont 1 119 en 24 bits » est exactement ce qui intéresse quelqu'un qui achète un DAC.
  import { toutesLesPistes } from '../../library/etat.svelte';

  interface Props {
    onajouter: () => void;
  }

  let { onajouter }: Props = $props();

  /** Les cinq cellules, calculées en UN seul passage sur les pistes. */
  const chiffres = $derived.by(() => {
    const artistes = new Set<string>();
    const albums = new Set<string>();
    let mp3 = 0;
    let flac16 = 0;
    let flac24 = 0;
    for (const p of toutesLesPistes()) {
      artistes.add(p.album_artiste?.trim() || p.artiste);
      albums.add(p.cle_album);
      const format = p.format.toLowerCase();
      if (format === 'mp3') mp3 += 1;
      else if (format === 'flac') {
        // La profondeur manque sur certains fichiers : ils comptent comme du 16 bits, qui est
        // le cas courant. Les ranger ailleurs créerait une sixième colonne pour un inconnu.
        if ((p.bits ?? 16) >= 24) flac24 += 1;
        else flac16 += 1;
      }
    }
    return [
      { valeur: artistes.size, libelle: 'Artists' },
      { valeur: albums.size, libelle: 'Albums' },
      { valeur: mp3, libelle: 'MP3' },
      { valeur: flac16, libelle: 'FLAC 16' },
      { valeur: flac24, libelle: 'FLAC 24' },
    ];
  });

  /** Les milliers séparés : `1,906` et non `1906`. L'interface est en anglais (ADR 0023). */
  function ecrire(n: number): string {
    return n.toLocaleString('en-US');
  }
</script>

<div class="resume">
  <div class="cellules">
    {#each chiffres as c (c.libelle)}
      <span class="cellule">
        <span class="valeur">{ecrire(c.valeur)}</span>
        <span class="unite">{c.libelle}</span>
      </span>
    {/each}
  </div>

  <button type="button" class="ajouter" onclick={onajouter}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
    <span class="libelle">Add content</span>
  </button>
</div>

<style>
  /* `0 10px 12px` et une grille de cinq colonnes égales à 4 px d'écart : les mesures de la
     planche. Une grille et non un `space-between` — sans colonnes égales, « 1,906 » pousse
     ses voisins et la rangée se réorganise à chaque fin de scan. */
  .resume {
    flex: 0 0 auto;
    padding: 0 10px var(--sp-md);
  }

  .cellules {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: var(--sp-xs);
  }

  .cellule {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    min-width: 0;
  }

  .valeur {
    font-family: var(--font-mono);
    font-size: var(--fs-subheading);
    font-weight: 600;
    color: var(--color-text);
    /* Les chiffres tabulaires : sans eux, la rangée se décale à chaque fin de scan parce que
       le `1` est plus étroit que le `8`. */
    font-variant-numeric: tabular-nums;
  }

  /* Le canevas écrit ces intitulés en 8 px. Ils restent ici à 10 px, le plancher que le
     système de design s'est fixé : descendre plus bas demanderait un seizième token, et la
     revue du 30 novembre range justement les 242 textes sous 10 px parmi les décisions que
     Thomas n'a pas tranchées. Poser un token, ce serait trancher à sa place. */
  .unite {
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.02em;
    text-transform: uppercase;
    color: var(--color-text-muted);
    white-space: nowrap;
  }

  .ajouter {
    width: 100%;
    box-sizing: border-box;
    margin-top: var(--sp-md);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 7px 0;
    border: 1px solid var(--color-border-light);
    border-radius: var(--radius-sm);
    color: var(--color-text-muted);
    font-size: var(--fs-small);
    transition:
      border-color var(--transition-fast),
      color var(--transition-fast);
  }

  .ajouter svg {
    width: 13px;
    height: 13px;
    flex: 0 0 auto;
  }

  .ajouter:hover {
    border-color: var(--color-border-muted);
    color: var(--color-text);
  }

  /* Repliée, la barre ne garde que le `+` : les cinq nombres n'ont plus la place de se lire,
     et un nombre tronqué ment plus qu'il n'informe. */
  :global(.repliee) .cellules {
    display: none;
  }

  :global(.repliee) .ajouter {
    margin-top: 0;
  }
</style>
