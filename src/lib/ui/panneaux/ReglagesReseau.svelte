<script lang="ts">
  // Les sources réseau. **C'est ici que 91 % de la bibliothèque de Thomas entre.**
  //
  // Ce que cet écran doit dire et que les autres n'ont pas à dire : **un scan réseau dure des
  // dizaines de minutes.** Il lit l'en-tête de chaque fichier — 36 minutes mesurées sur
  // 3 116 pistes, là où l'estimation disait deux. Le coût est la latence — ~690 ms mesurés par
  // fichier — et non le débit. Une attente annoncée est une attente ; une attente non annoncée
  // est une panne.
  //
  // Le mot de passe DESCEND et ne remonte jamais : il va au trousseau macOS, et aucune
  // colonne de la base ne peut l'accueillir.
  //
  // Le parcours en cinq étapes vit dans `ModaleSourceReseau` depuis le 2026-12-02. Jusque-là
  // ce panneau portait un formulaire de cinq champs, et son commentaire disait pourquoi :
  // « elle demande une commande qui liste un dossier distant, et il n'y en a pas ». La
  // commande existe maintenant (`list_remote_folder`), donc le chemin se parcourt au lieu de
  // se saisir — et le partage ne peut plus être déclaré sans avoir été ouvert une fois.
  //
  // ⚠️ **La modale ne peut PAS vivre ici.** Le panneau porte `backdrop-filter`, et une surface
  // filtrée devient le bloc conteneur de ses descendants en `position: fixed` : la modale se
  // retrouvait centrée dans les 360 px du panneau au lieu de la fenêtre, voile compris —
  // mesuré à l'écran, 359 × 800 à x = 921. C'est la mécanique même du système de design (le
  // verre) qui l'impose, donc elle vaut pour toute modale ouverte depuis une surface en
  // verre. Cet écran se contente donc de la demander ; `App.svelte` la pose.
  import Bouton from '../composants/Bouton.svelte';
  import type { RapportDeScan, SourceReseau } from '../../../ipc/client';

  interface Props {
    sources: readonly SourceReseau[];
    rapport: RapportDeScan | null;
    occupe: boolean;
    enCours: string | null;
    onajouter: () => void;
    onmotDePasse: (sourceId: string, motDePasse: string) => void;
    onscanner: (sourceId: string) => void;
  }

  let { sources, rapport, occupe, enCours, onajouter, onmotDePasse, onscanner }: Props = $props();

  let motsDePasse = $state<Record<string, string>>({});

  /** Le chiffre annoncé et son origine sur la même ligne, comme INV-28 l'exige. */
  const ATTENTE = 'Reading tags over SMB takes a while — about 40 minutes for 3 000 tracks. You can keep using Hean while it runs.'; // 36 min mesurées le 2026-11-25 sur 3 116 pistes (ADR 0016 §3)

  function envoyer(id: string): void {
    const mdp = motsDePasse[id] ?? '';
    if (mdp === '') return;
    onmotDePasse(id, mdp);
    // Effacé de l'état de la vue dès qu'il est parti : il n'a aucune raison d'y rester.
    motsDePasse = { ...motsDePasse, [id]: '' };
  }
</script>

<section>
  <h3>Network shares</h3>

  {#each sources as source (source.id)}
    <div class="source">
      <span class="nom">{source.nom || source.hote}</span>
      <code data-selectable>smb://{source.hote}/{source.partage}{source.chemin_distant}</code>
      {#if !source.invite}
        <div class="mdp">
          <input
            type="password"
            placeholder="Password for {source.utilisateur}"
            aria-label="Password for {source.utilisateur}"
            value={motsDePasse[source.id] ?? ''}
            oninput={(e) => {
              const v = (e.currentTarget as HTMLInputElement).value;
              motsDePasse = { ...motsDePasse, [source.id]: v };
            }}
          />
          <Bouton onclick={() => envoyer(source.id)} desactive={(motsDePasse[source.id] ?? '') === ''}>
            Save
          </Bouton>
        </div>
      {/if}
      <div class="actions">
        <Bouton onclick={() => onscanner(source.id)} desactive={occupe}>
          {enCours === source.id ? 'Scanning…' : 'Scan this share'}
        </Bouton>
      </div>
      {#if enCours === source.id}
        <p class="avertissement">{ATTENTE}</p>
      {/if}
    </div>
  {/each}

  <Bouton onclick={onajouter}>Add a share</Bouton>

  {#if rapport}
    <p class="rapport">
      {rapport.ajoutees} added · {rapport.modifiees} updated · {rapport.disparues} gone ·
      {rapport.illisibles} unreadable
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
    color: var(--color-text-muted);
  }

  .source {
    display: flex;
    flex-direction: column;
    gap: var(--sp-sm);
    padding: var(--sp-md);
    border-radius: var(--radius-md);
    background: var(--glass-xs);
    border: 1px solid var(--glass-md);
  }

  .nom {
    font-size: var(--fs-label);
    color: var(--color-text);
  }

  code {
    font-family: var(--font-mono);
    font-size: var(--fs-small);
    color: var(--color-text-muted);
    overflow-wrap: anywhere;
  }

  .mdp,
  .actions {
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
    font-size: var(--fs-body);
  }

  input:focus {
    outline: none;
    border-color: var(--color-border-muted);
  }

  .avertissement,
  .rapport {
    margin: 0;
    font-size: var(--fs-body);
    line-height: 1.6;
    color: var(--color-text-muted);
  }
</style>
