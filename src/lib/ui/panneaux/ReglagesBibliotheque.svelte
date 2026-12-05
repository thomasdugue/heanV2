<script lang="ts">
  // Les dossiers de musique, et le scan.
  //
  // ⚠️ **Un champ texte, pas un sélecteur de dossier macOS.** Le sélecteur natif demande
  // `tauri-plugin-dialog`, donc une dépendance et une permission de plus — une décision de
  // Thomas, pas un détail d'intégration. En attendant, le champ accepte un chemin collé, ce
  // qui marche et ne promet rien d'autre.
  import Bouton from '../composants/Bouton.svelte';
  import BlocErreur from '../composants/BlocErreur.svelte';
  import type { RapportDeScan } from '../../../ipc/client';
  import { compte } from '../affichage';

  interface Props {
    dossiers: readonly string[];
    rapport: RapportDeScan | null;
    occupe: boolean;
    erreur: string | null;
    onajouter: (chemin: string) => void;
    onscanner: () => void;
  }

  let { dossiers, rapport, occupe, erreur, onajouter, onscanner }: Props = $props();

  let saisie = $state('');

  function ajouter(): void {
    const chemin = saisie.trim();
    if (chemin === '') return;
    onajouter(chemin);
    saisie = '';
  }
</script>

<section>
  <h3>Music folders</h3>

  {#if dossiers.length === 0}
    <p class="aucun">No folder yet. Paste the path of a folder on this Mac, then scan.</p>
  {:else}
    <ul>
      {#each dossiers as dossier (dossier)}
        <li><code data-selectable>{dossier}</code></li>
      {/each}
    </ul>
  {/if}

  <div class="ajout">
    <!-- `~/Music` et non un chemin complet : un chemin de machine ne se résout que chez une
         personne, et un test d'architecture le refuse — à raison, puisque le dépôt est public. -->
    <input
      type="text"
      placeholder="~/Music"
      aria-label="Folder path"
      bind:value={saisie}
      onkeydown={(e) => {
        if (e.key === 'Enter') ajouter();
      }}
    />
    <Bouton onclick={ajouter} desactive={occupe || saisie.trim() === ''}>Add</Bouton>
  </div>

  <div class="actions">
    <Bouton variante="primaire" onclick={onscanner} desactive={occupe || dossiers.length === 0}>
      {occupe ? 'Scanning…' : 'Scan now'}
    </Bouton>
  </div>

  {#if erreur}
    <BlocErreur
      cause="The scan could not finish."
      geste="Check that the folder still exists and that Hean can read it."
      brut={erreur}
    />
  {:else if rapport}
    <!-- On le dit même quand rien n'a changé : « 0 added » est une information, l'absence de
         message serait une ambiguïté. Le rechargement conditionnel, lui, vit dans le dépôt
         (V004) et pas ici. -->
    <p class="rapport">
      {compte(rapport.ajoutees, 'track added', 'tracks added')} ·
      {rapport.modifiees} updated · {rapport.disparues} gone · {rapport.illisibles} unreadable
    </p>
  {/if}
</section>

<style>
  section {
    padding: var(--sp-lg);
    display: flex;
    flex-direction: column;
    gap: var(--sp-md);
    border-bottom: 1px solid var(--glass-border);
  }

  h3 {
    margin: 0;
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.18em;
    text-transform: uppercase;
    font-weight: 500;
    /* Les titres de section des réglages de V1 étaient à 2,9:1 de contraste ; la revue les a
       remontés au plancher avec les autres gris. */
    color: var(--color-text-muted);
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: var(--sp-xs);
  }

  code {
    font-family: var(--font-mono);
    font-size: var(--fs-small);
    color: var(--color-text);
    overflow-wrap: anywhere;
  }

  .aucun,
  .rapport {
    margin: 0;
    font-size: var(--fs-body);
    line-height: 1.6;
    color: var(--color-text-muted);
  }

  .ajout {
    display: flex;
    gap: var(--sp-sm);
  }

  input {
    flex: 1 1 auto;
    min-width: 0;
    height: 32px;
    padding: 0 var(--sp-md);
    border-radius: var(--radius-md);
    border: 1px solid var(--color-border-light);
    background: var(--color-bg-light);
    color: var(--color-text);
    font-family: var(--font-mono);
    font-size: var(--fs-body);
  }

  input:focus {
    outline: none;
    border-color: var(--color-border-muted);
  }

  .actions {
    display: flex;
    gap: var(--sp-sm);
  }
</style>
