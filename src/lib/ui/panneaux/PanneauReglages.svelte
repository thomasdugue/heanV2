<script lang="ts">
  // Les réglages : l'audio, la bibliothèque, le réseau, et la version.
  //
  // C'est le seul panneau qui descend jusqu'en bas de la fenêtre, et l'exception est motivée :
  // les quatre autres parlent de ce qui joue, donc la barre de lecture doit rester visible
  // sous eux. Les réglages ne parlent pas de la lecture ; ils peuvent la recouvrir.
  //
  // **Les sept sections de la planche `PanSettings` sont là, et chacune commande vraiment
  // quelque chose.** Elles l'ont attendu : jusqu'au 2026-12-04, quatre d'entre elles étaient
  // absentes parce que leur mécanisme n'existait pas, et un interrupteur qui ne commande rien
  // est la faute de V1 — la bonne géométrie, la bonne couleur, et rien derrière. Trois de ces
  // mécanismes ont donc été écrits (`coquille/reprise`, `ui/raccourcis`, `check_for_update`).
  //
  // **Deux lignes de la planche restent des ÉTATS et non des contrôles, et c'est délibéré :**
  //   · « Gapless playback » — heanV2 est enchaîné par construction, il n'y a rien à allumer,
  //     et l'éteindre voudrait dire insérer du silence exprès (voir `ReglagesLecture`) ;
  //   · « Send error reports » — heanV2 n'a aucun client de télémétrie, donc rien ne part et
  //     il n'y a rien à éteindre ; la section dit ce qui sort vraiment, et sur quel geste
  //     (voir `ReglagesConfidentialite`).
  // Un interrupteur désactivé aurait dit « on pourrait, mais pas maintenant », ce qui est faux
  // dans les deux cas.
  //
  // L'ordre est celui de la planche : Audio, Music folders, Network shares, Playback, Keyboard
  // shortcuts, Updates, Privacy, puis About.
  import BoutonMono from '../composants/BoutonMono.svelte';
  import Interrupteur from '../composants/Interrupteur.svelte';
  import { changerUnePreference, preferences } from '../../etat/preferences.svelte';
  import { quitApp } from '../../../ipc/client';
  import ReglagesBibliotheque from './ReglagesBibliotheque.svelte';
  import ReglagesConfidentialite from './ReglagesConfidentialite.svelte';
  import ReglagesLecture from './ReglagesLecture.svelte';
  import ReglagesMisesAJour from './ReglagesMisesAJour.svelte';
  import ReglagesRaccourcis from './ReglagesRaccourcis.svelte';
  import ReglagesReseau from './ReglagesReseau.svelte';
  import type { EtatLecture, RapportDeScan, SourceReseau } from '../../../ipc/client';

  interface Props {
    etat: EtatLecture;
    version: string | null;
    dossiers: readonly string[];
    sources: readonly SourceReseau[];
    rapport: RapportDeScan | null;
    rapportReseau: RapportDeScan | null;
    occupe: boolean;
    scanEnCours: string | null;
    erreur: string | null;
    onajouterDossier: (chemin: string) => void;
    /** Un échec du sélecteur natif : il remonte à la coquille, qui tient la bannière. */
    onerreur: (message: string) => void;
    onscanner: () => void;
    onajouterSource: () => void;
    onmotDePasse: (sourceId: string, motDePasse: string) => void;
    onscannerSource: (sourceId: string) => void;
    onperipherique: (id: number) => void;
    onexclusif: (actif: boolean) => void;
    /** Appliquer tout de suite le volume de départ qu'on vient de régler. */
    onvolume: (v: number) => void;
  }

  let {
    etat,
    version,
    dossiers,
    sources,
    rapport,
    rapportReseau,
    occupe,
    scanEnCours,
    erreur,
    onajouterDossier,
    onerreur,
    onscanner,
    onajouterSource,
    onmotDePasse,
    onscannerSource,
    onperipherique,
    onexclusif,
    onvolume,
  }: Props = $props();
</script>

<section>
  <h3>Audio</h3>

  <!-- Un vrai `<select>` : la liste des sorties vient du HAL et peut changer pendant qu'on
       la regarde (un DAC débranché, un AirPlay qui disparaît). Un menu dessiné à la main
       devrait gérer ça lui-même. -->
  <label class="ligne">
    <span class="lab">Audio output</span>
    <select
      value={String(etat.peripherique_id)}
      onchange={(e) => onperipherique(Number((e.currentTarget as HTMLSelectElement).value))}
    >
      {#each etat.peripheriques as p (p.id)}
        <option value={String(p.id)}>{p.nom}</option>
      {/each}
    </select>
  </label>

  <div class="ligne">
    <span class="textes">
      <span class="lab">Exclusive mode</span>
      <span class="desc">Exclusive access to DAC for bit-perfect playback.</span>
    </span>
    <Interrupteur
      allume={etat.mode_exclusif}
      libelle="Exclusive mode"
      onbascule={(v) => onexclusif(v)}
    />
  </div>

  <!-- « Startup volume » de la planche. Il est appliqué TOUT DE SUITE en plus d'être retenu :
       un réglage de son dont on n'entend pas l'effet se règle à l'aveugle. -->
  <label class="ligne">
    <span class="textes">
      <span class="lab">Startup volume</span>
      <span class="desc">Applied when Hean opens.</span>
    </span>
    <span class="curseur">
      <input
        type="range"
        min="0"
        max="100"
        value={Math.round(preferences().volumeDeDepart * 100)}
        aria-label="Startup volume"
        oninput={(e) => {
          const v = Number((e.currentTarget as HTMLInputElement).value) / 100;
          changerUnePreference('volumeDeDepart', v);
          onvolume(v);
        }}
      />
      <span class="valeur">{Math.round(preferences().volumeDeDepart * 100)}%</span>
    </span>
  </label>

  {#if etat.message !== ''}
    <p class="message">{etat.message}</p>
  {/if}
</section>

<ReglagesBibliotheque
  {dossiers}
  {rapport}
  {occupe}
  {erreur}
  onajouter={onajouterDossier}
  {onscanner}
  {onerreur}
/>

<ReglagesReseau
  {sources}
  rapport={rapportReseau}
  {occupe}
  enCours={scanEnCours}
  onajouter={onajouterSource}
  {onmotDePasse}
  onscanner={onscannerSource}
/>

<ReglagesLecture />

<ReglagesRaccourcis />

<ReglagesMisesAJour {version} />

<ReglagesConfidentialite />

<section class="apropos">
  <h3>About</h3>
  <p class="desc">Hean {version ?? '—'}</p>
  <!-- Sur macOS, fermer la fenêtre ne quitte PAS le processus : sans ce bouton, la seule
       sortie depuis l'application est ⌘Q, qu'il faut connaître. La planche le pose en bas. -->
  <div class="quitter">
    <BoutonMono danger onclick={() => void quitApp()}>Quit Hean</BoutonMono>
  </div>
</section>

<style>
  section {
    padding: var(--sp-lg);
    display: flex;
    flex-direction: column;
    gap: var(--sp-md);
    border-bottom: 1px solid var(--glass-border);
  }

  .apropos {
    border-bottom: none;
  }

  h3 {
    margin: 0;
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.16em;
    text-transform: uppercase;
    font-weight: 400;
    color: var(--color-text-muted);
  }

  /* Le libellé et sa description à gauche, le contrôle à droite : un interrupteur dit
     l'état, le libellé décrit la chose. */
  .ligne {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--sp-base);
  }

  .textes {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .lab {
    font-size: var(--fs-body);
    color: var(--color-text-secondary);
  }

  .desc,
  .message {
    margin: 0;
    font-size: var(--fs-body);
    line-height: 1.6;
    color: var(--color-text-muted);
  }

  /* La planche mesure la description POSÉE SOUS UN LIBELLÉ, pas la prose d'état isolée : les
     deux portent la même classe, et seule la première descend à 10 px. */
  .textes .desc {
    font-size: var(--fs-caption);
  }

  .curseur {
    display: flex;
    align-items: center;
    gap: var(--sp-md);
    flex: 0 0 auto;
  }

  .curseur input[type='range'] {
    width: 104px;
    height: 3px;
    margin: 0;
    appearance: none;
    border-radius: 2px;
    background: var(--color-bg-elevated);
    box-shadow: var(--relief-audio);
  }

  .curseur input[type='range']::-webkit-slider-thumb {
    appearance: none;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--color-accent);
  }

  .valeur {
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    font-variant-numeric: tabular-nums;
    color: var(--color-text-muted);
    width: 34px;
    text-align: right;
  }

  .quitter {
    margin-top: var(--sp-sm);
  }

  select {
    max-width: 60%;
    height: 32px;
    padding: 0 var(--sp-sm);
    border-radius: var(--radius-md);
    border: 1px solid var(--color-border-light);
    background: var(--color-bg-light);
    color: var(--color-text);
    font-size: var(--fs-body);
  }
</style>
