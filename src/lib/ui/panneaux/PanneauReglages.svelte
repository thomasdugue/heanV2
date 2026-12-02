<script lang="ts">
  // Les réglages : la bibliothèque, le réseau, la sortie audio, et la version.
  //
  // C'est le seul panneau qui descend jusqu'en bas de la fenêtre, et l'exception est motivée :
  // les quatre autres parlent de ce qui joue, donc la barre de lecture doit rester visible
  // sous eux. Les réglages ne parlent pas de la lecture ; ils peuvent la recouvrir.
  import Interrupteur from '../composants/Interrupteur.svelte';
  import ReglagesBibliotheque from './ReglagesBibliotheque.svelte';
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
    onscanner: () => void;
    onajouterSource: (nom: string, hote: string, partage: string, chemin: string, utilisateur: string) => void;
    onmotDePasse: (sourceId: string, motDePasse: string) => void;
    onscannerSource: (sourceId: string) => void;
    onperipherique: (id: number) => void;
    onexclusif: (actif: boolean) => void;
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
    onscanner,
    onajouterSource,
    onmotDePasse,
    onscannerSource,
    onperipherique,
    onexclusif,
  }: Props = $props();
</script>

<ReglagesBibliotheque
  {dossiers}
  {rapport}
  {occupe}
  {erreur}
  onajouter={onajouterDossier}
  {onscanner}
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

<section>
  <h3>Audio output</h3>

  <!-- Un vrai `<select>` : la liste des sorties vient du HAL et peut changer pendant qu'on
       la regarde (un DAC débranché, un AirPlay qui disparaît). Un menu dessiné à la main
       devrait gérer ça lui-même. -->
  <label class="ligne">
    <span class="lab">Device</span>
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
      <span class="desc">
        Hean takes the device for itself. Other apps go silent, and nothing resamples behind
        your back.
      </span>
    </span>
    <Interrupteur
      allume={etat.mode_exclusif}
      libelle="Exclusive mode"
      onbascule={(v) => onexclusif(v)}
    />
  </div>

  {#if etat.message !== ''}
    <p class="message">{etat.message}</p>
  {/if}
</section>

<section class="apropos">
  <h3>About</h3>
  <p class="desc">Hean {version ?? '—'}</p>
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
    letter-spacing: 0.18em;
    text-transform: uppercase;
    font-weight: 500;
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
    font-size: var(--fs-label);
    color: var(--color-text);
  }

  .desc,
  .message {
    margin: 0;
    font-size: var(--fs-body);
    line-height: 1.6;
    color: var(--color-text-muted);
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
