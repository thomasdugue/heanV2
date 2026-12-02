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
  // ⚠️ Le parcours de V1 a cinq étapes dont une navigation dans l'arborescence du partage.
  // Elle demande une commande qui liste un dossier distant, et il n'y en a pas : le chemin se
  // saisit donc. C'est une pièce manquante nommée, pas un oubli.
  import Bouton from '../composants/Bouton.svelte';
  import type { RapportDeScan, SourceReseau } from '../../../ipc/client';

  interface Props {
    sources: readonly SourceReseau[];
    rapport: RapportDeScan | null;
    occupe: boolean;
    enCours: string | null;
    onajouter: (nom: string, hote: string, partage: string, chemin: string, utilisateur: string) => void;
    onmotDePasse: (sourceId: string, motDePasse: string) => void;
    onscanner: (sourceId: string) => void;
  }

  let { sources, rapport, occupe, enCours, onajouter, onmotDePasse, onscanner }: Props = $props();

  let ouvert = $state(false);
  let nom = $state('');
  let hote = $state('');
  let partage = $state('');
  let chemin = $state('');
  let utilisateur = $state('');
  let motsDePasse = $state<Record<string, string>>({});

  const pret = $derived(hote.trim() !== '' && partage.trim() !== '');

  /** Le chiffre annoncé et son origine sur la même ligne, comme INV-28 l'exige. */
  const ATTENTE = 'Reading tags over SMB takes a while — about 40 minutes for 3 000 tracks. You can keep using Hean while it runs.'; // 36 min mesurées le 2026-11-25 sur 3 116 pistes (ADR 0016 §3)

  function ajouter(): void {
    if (!pret) return;
    onajouter(nom.trim(), hote.trim(), partage.trim(), chemin.trim() || '/', utilisateur.trim());
    nom = '';
    hote = '';
    partage = '';
    chemin = '';
    utilisateur = '';
    ouvert = false;
  }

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

  {#if !ouvert}
    <Bouton onclick={() => (ouvert = true)}>Add a share</Bouton>
  {:else}
    <div class="formulaire">
      <input type="text" placeholder="Name (optional)" aria-label="Name" bind:value={nom} />
      <input type="text" placeholder="Host — 192.168.1.42" aria-label="Host" bind:value={hote} />
      <input type="text" placeholder="Share — music" aria-label="Share" bind:value={partage} />
      <input type="text" placeholder="Path inside the share — /" aria-label="Path" bind:value={chemin} />
      <input type="text" placeholder="User (empty for guest)" aria-label="User" bind:value={utilisateur} />
      <div class="actions">
        <Bouton variante="primaire" onclick={ajouter} desactive={!pret}>Add</Bouton>
        <Bouton onclick={() => (ouvert = false)}>Cancel</Bouton>
      </div>
    </div>
  {/if}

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

  .formulaire {
    display: flex;
    flex-direction: column;
    gap: var(--sp-sm);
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
