<script lang="ts">
  // Le choix de la sortie audio, **depuis la barre de lecture** — la planche `Main` le pose là.
  //
  // **C'est un déplacement, pas une duplication.** Le choix du périphérique n'existait que dans
  // le panneau des réglages, c'est-à-dire à trois clics de l'endroit où l'on s'en sert. Pour un
  // lecteur audiophile, changer de DAC est un geste de lecture, pas un réglage : on le fait
  // pendant qu'un morceau joue, et on veut voir tout de suite ce que la plaque bit-perfect
  // devient. Le menu des réglages reste, parce qu'il faut pouvoir choisir avant de jouer.
  //
  // **Le mode exclusif est ici aussi**, et c'est le même raisonnement : il décide si le son
  // sort bit-perfect, donc il appartient à la même décision que le périphérique.
  //
  // **L'égaliseur s'ouvre d'ici**, et c'est la porte de V1 : son bouton en forme de courbe
  // vivait au pied de ce menu. Même raisonnement que pour le mode exclusif — périphérique,
  // accès exclusif et égaliseur décident ensemble de ce qui sort, donc ils se prennent au
  // même endroit. Les planches, elles, dessinent le panneau `PanEq` sans jamais montrer par
  // où on l'ouvre : il n'y a pas de fidélité possible ici, seulement un choix.
  import Interrupteur from '../composants/Interrupteur.svelte';
  import { PANNEAUX } from '../icones';
  import { frequence } from '../affichage';
  import type { EtatLecture, PeripheriqueAudio } from '../../../ipc/client';

  interface Props {
    etat: EtatLecture;
    onperipherique: (id: number) => void;
    onexclusif: (actif: boolean) => void;
    onegaliseur: () => void;
    onfermer: () => void;
  }

  let { etat, onperipherique, onexclusif, onegaliseur, onfermer }: Props = $props();

  let boite: HTMLDivElement | undefined = $state();

  /** Ce qu'un périphérique sait faire, en une ligne : la plus haute fréquence et les canaux.
   *  « 192 kHz · 2 ch » dit plus que la liste des onze fréquences qu'il accepte. */
  function capacites(p: PeripheriqueAudio): string {
    const haute = p.frequences.length > 0 ? Math.max(...p.frequences) : p.frequence_actuelle;
    const voie = p.airplay ? 'AirPlay' : p.bluetooth ? 'Bluetooth' : null;
    return [frequence(haute), `${p.canaux_max} ch`, voie].filter((x) => x !== null).join(' · ');
  }

  $effect(() => {
    // Un clic en dehors ferme, et Échap aussi. Sans les deux, le panneau reste ouvert
    // par-dessus la plaque bit-perfect — qui est précisément ce qu'on vient regarder.
    const dehors = (e: MouseEvent) => {
      if (boite && !boite.contains(e.target as Node)) onfermer();
    };
    const clavier = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onfermer();
    };
    // `setTimeout` : sans lui, le clic qui vient d'OUVRIR le panneau le referme aussitôt,
    // puisqu'il finit de se propager après le montage.
    const t = setTimeout(() => window.addEventListener('mousedown', dehors), 0);
    window.addEventListener('keydown', clavier);
    return () => {
      clearTimeout(t);
      window.removeEventListener('mousedown', dehors);
      window.removeEventListener('keydown', clavier);
    };
  });
</script>

<div class="panneau" role="dialog" aria-label="Audio output" bind:this={boite}>
  <span class="legende">Audio output</span>

  {#if etat.peripheriques.length === 0}
    <p class="aucun">No output device reported by CoreAudio.</p>
  {/if}

  {#each etat.peripheriques as p (p.id)}
    <button
      type="button"
      class="sortie"
      class:choisie={p.id === etat.peripherique_id}
      aria-pressed={p.id === etat.peripherique_id}
      onclick={() => onperipherique(p.id)}
    >
      <span class="coche" aria-hidden="true">
        {#if p.id === etat.peripherique_id}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        {/if}
      </span>
      <span class="deux">
        <span class="nom">{p.nom}</span>
        <span class="caps">{capacites(p)}</span>
      </span>
    </button>
  {/each}

  <div class="exclusif">
    <span class="deux">
      <span class="l1">Hog mode</span>
      <span class="l2">Exclusive access to the device</span>
    </span>
    <Interrupteur allume={etat.mode_exclusif} libelle="Hog mode" onbascule={(v) => onexclusif(v)} />
  </div>

  <button type="button" class="vers-eq" onclick={onegaliseur}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d={PANNEAUX.egaliseur} />
    </svg>
    <span class="deux">
      <span class="l1">Equalizer</span>
      <span class="l2">{etat.traitement ? 'Filtering the stream' : 'Flat — nothing in the path'}</span>
    </span>
    <span class="chevron" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="m9 18 6-6-6-6" />
      </svg>
    </span>
  </button>
</div>

<style>
  /* `right: 20px; bottom: 84px; width: 252px` : les mesures de la planche. Il est posé par la
     barre de lecture, qui porte `position: absolute` — donc `absolute` ici suffit, et INV-31
     ne s'applique pas (c'est un descendant `fixed` qu'une surface filtrée emprisonne). */
  .panneau {
    position: absolute;
    right: var(--sp-lg);
    bottom: 84px;
    width: 252px;
    box-sizing: border-box;
    z-index: 20;
    overflow: hidden;
    background: var(--color-bg-surface);
    border: 1px solid var(--glass-hi);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-lg), var(--shadow-inset);
  }

  .legende {
    display: block;
    padding: var(--sp-md) 14px var(--sp-sm);
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  .aucun {
    margin: 0;
    padding: 0 14px var(--sp-md);
    font-size: var(--fs-body);
    line-height: 1.45;
    color: var(--color-text-muted);
  }

  .sortie {
    width: 100%;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 14px;
    text-align: left;
    color: var(--color-text-muted);
    font-size: var(--fs-body);
    transition:
      background-color var(--transition-fast),
      color var(--transition-fast);
  }

  .sortie:hover {
    background: var(--glass-md);
    color: var(--color-text);
  }

  .sortie.choisie {
    background: var(--glass-lo);
    color: var(--color-text);
  }

  /* La case de la coche occupe sa place MÊME quand il n'y a pas de coche : sinon les noms des
     périphériques se décalent d'une ligne à l'autre selon celui qui est choisi. */
  .coche {
    width: 14px;
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--color-accent);
  }

  .coche svg { width: 13px; height: 13px; }

  .deux {
    flex: 1 1 auto;
    min-width: 0;
  }

  .nom {
    display: block;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .caps {
    display: block;
    font-family: var(--font-mono);
    font-size: 9px;
    color: var(--color-text-muted);
    font-variant-numeric: tabular-nums;
  }

  .exclusif {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 11px 14px;
    border-top: 1px solid var(--glass-border);
  }

  /* La même rangée que `Hog mode` : même hauteur, même filet, même paire de lignes — c'est
     ce qui fait lire les trois réglages comme une seule décision. */
  .vers-eq {
    display: flex;
    width: 100%;
    box-sizing: border-box;
    align-items: center;
    gap: 10px;
    padding: 11px 14px;
    border-top: 1px solid var(--glass-border);
    text-align: left;
    color: var(--color-text-muted);
    transition: background-color var(--transition-fast);
  }

  .vers-eq:hover {
    background: var(--color-bg-elevated);
  }

  .vers-eq svg {
    width: 15px;
    height: 15px;
    flex-shrink: 0;
  }

  .vers-eq .deux {
    flex: 1;
    min-width: 0;
  }

  .chevron {
    display: flex;
    color: var(--color-text-faint);
  }

  .l1 {
    display: block;
    font-size: var(--fs-small);
    color: var(--color-text);
  }

  .l2 {
    display: block;
    font-size: 9px;
    color: var(--color-text-muted);
  }
</style>
