<script lang="ts">
  // « Add a network source » : chercher une machine, s'y connecter, choisir un partage,
  // descendre jusqu'au dossier de musique, le nommer.
  //
  // **C'est la planche `SourceNAS` du canevas, et elle n'était pas portée.** Ce qui existait
  // à sa place était un formulaire de cinq champs où il fallait savoir par cœur l'adresse de
  // sa machine, le nom de son partage et le chemin du dossier — et où la seule façon
  // d'apprendre qu'on s'était trompé était de lancer un scan de 36 min (mesurées le
  // 2026-11-25 sur 3 116 pistes) qui ne trouvait rien. Le commentaire de `ReglagesReseau` le disait : « c'est une pièce manquante
  // nommée, pas un oubli ».
  //
  // **Rien ne s'enregistre avant la dernière étape.** La source n'existe qu'une fois le
  // dossier choisi, et le mot de passe ne va au trousseau qu'à ce moment-là : un essai annulé
  // ne laisse ni source morte ni entrée de trousseau orpheline.
  //
  // **Les erreurs nomment la machine.** « dugstation.local refused this user and password »
  // et non « Connection failed » — c'est la règle du système de design, et c'est la panne la
  // plus probable du produit.
  import Bouton from '../composants/Bouton.svelte';
  import BlocErreur from '../composants/BlocErreur.svelte';
  import LigneAjout from '../composants/LigneAjout.svelte';
  import Modale from '../composants/Modale.svelte';
  import ParcoursDistant from './ParcoursDistant.svelte';
  import {
    closeNetworkBrowser,
    connectToHost,
    discoverNasDevices,
    listRemoteFolder,
    type Appareil,
    type EntreeDistante,
  } from '../../../ipc/client';

  interface Props {
    onfermer: () => void;
    /** Confirme la source. Rend la main quand le backend l'a enregistrée. */
    onconfirmer: (nom: string, hote: string, partage: string, chemin: string) => Promise<void>;
  }

  let { onfermer, onconfirmer }: Props = $props();

  type Etape = 'machines' | 'identifiants' | 'parcours' | 'nom';

  let etape = $state<Etape>('machines');
  let machines = $state.raw<readonly Appareil[]>([]);
  let recherche = $state(true);
  let saisieManuelle = $state(false);

  let hote = $state('');
  let utilisateur = $state('');
  let motDePasse = $state('');

  let partages = $state.raw<readonly string[]>([]);
  let partage = $state('');
  let chemin = $state('/');
  let entrees = $state.raw<readonly EntreeDistante[]>([]);
  let selection = $state<string | null>(null);

  let nom = $state('');
  let occupe = $state(false);
  let erreur = $state<string | null>(null);
  /** D'OÙ vient l'échec, et pas seulement qu'il y en a un : chercher sur le réseau, se
   *  connecter et lire un partage échouent pour des raisons différentes, donc le geste à
   *  proposer diffère. Un seul booléen faisait dire « cette machine a refusé la connexion »
   *  à une recherche réseau qui n'avait contacté aucune machine — vu à l'écran. */
  let origine = $state<'recherche' | 'connexion' | 'partage' | 'ajout'>('recherche');

  /** La cause et le geste, par origine. Le nom de la machine y figure quand on en connaît un :
   *  « Connection failed » est précisément ce que le système de design interdit. */
  const DITS = $derived({
    recherche: {
      cause: 'Hean could not search the local network.',
      geste: 'Type the address of your NAS instead — the share works the same way once it answers.',
    },
    connexion: {
      cause: `${hote || 'That device'} did not accept this connection.`,
      geste: 'Check the address, then the user name and password. A share that works in Finder works here with the same account.',
    },
    partage: {
      cause: `${hote} answered, then refused to list this share.`,
      geste: 'The server accepted the connection but will not list this share. On a Synology, open DSM › Control Panel › Shared Folder › Permissions and give your user read access. If you connected as a guest, this share most likely needs a real account.',
    },
    ajout: {
      cause: 'Hean could not save this source.',
      geste: 'The share itself answered. Try again, and if it keeps failing the detail below is what to report.',
    },
  }[origine]);

  /** Le chemin qui sera enregistré : le dossier courant, ou celui qui est sélectionné. */
  const cheminChoisi = $derived(
    selection === null ? chemin : `${chemin.replace(/\/$/, '')}/${selection}`,
  );

  const titre = $derived(
    etape === 'identifiants'
      ? `Sign in to ${hote}`
      : etape === 'nom'
        ? 'Confirm this source'
        : 'Add a network source',
  );

  void chercher();

  async function chercher(): Promise<void> {
    recherche = true;
    erreur = null;
    origine = 'recherche';
    try {
      machines = await discoverNasDevices();
    } catch (e) {
      erreur = String(e);
    } finally {
      recherche = false;
    }
  }

  function choisirLaMachine(adresse: string): void {
    hote = adresse;
    erreur = null;
    etape = 'identifiants';
  }

  /** Se connecte, et passe au choix du partage. `invite` saute le nom et le mot de passe. */
  async function connecter(invite: boolean): Promise<void> {
    occupe = true;
    erreur = null;
    origine = 'connexion';
    try {
      partages = await connectToHost(hote, invite ? '' : utilisateur, invite ? '' : motDePasse, invite);
      // Le mot de passe quitte l'écran dès qu'il est parti. Il vit côté Rust le temps de
      // l'exploration, et nulle part ici.
      motDePasse = '';
      partage = '';
      chemin = '/';
      selection = null;
      etape = 'parcours';
    } catch (e) {
      erreur = String(e);
    } finally {
      occupe = false;
    }
  }

  async function ouvrirLePartage(lequel: string): Promise<void> {
    partage = lequel;
    chemin = '/';
    selection = null;
    await lire();
  }

  async function lire(): Promise<void> {
    occupe = true;
    erreur = null;
    origine = 'partage';
    try {
      entrees = await listRemoteFolder(partage, chemin);
    } catch (e) {
      erreur = String(e);
      entrees = [];
    } finally {
      occupe = false;
    }
  }

  async function entrerDans(dossier: string): Promise<void> {
    chemin = `${chemin.replace(/\/$/, '')}/${dossier}`;
    selection = null;
    await lire();
  }

  /** Remonte d'un cran — ou revient à la liste des partages quand on est à la racine. */
  async function remonter(): Promise<void> {
    if (chemin === '/' || chemin === '') {
      partage = '';
      entrees = [];
      selection = null;
      return;
    }
    chemin = chemin.replace(/\/[^/]+$/, '') || '/';
    selection = null;
    await lire();
  }

  async function confirmer(): Promise<void> {
    occupe = true;
    erreur = null;
    origine = 'ajout';
    try {
      await onconfirmer(nom.trim(), hote, partage, cheminChoisi);
      fermer();
    } catch (e) {
      erreur = String(e);
    } finally {
      occupe = false;
    }
  }

  function fermer(): void {
    // La session d'exploration meurt avec l'écran : c'est elle qui tient le mot de passe.
    void closeNetworkBrowser().catch(() => {
      // Une session déjà fermée n'est pas un échec à montrer : la modale s'en va de toute
      // façon, et l'utilisateur n'a rien à faire de cette information.
    });
    onfermer();
  }
</script>

<Modale {titre} largeur={520} onfermer={fermer}>
  {#if erreur !== null}
    <BlocErreur cause={DITS.cause} geste={DITS.geste} brut={erreur} />
  {/if}

  {#if etape === 'machines'}
    <p class="aide">
      {recherche ? 'Looking on the local network…' : machines.length > 0 ? 'Devices that answered:' : 'No device answered.'}
    </p>

    <div class="choix">
      {#each machines as m (m.hote)}
        <button type="button" class="ligne" onclick={() => choisirLaMachine(m.adresse)}>
          <span class="nom">{m.nom}</span>
          <span class="detail">{m.adresse}</span>
        </button>
      {/each}
    </div>

    {#if saisieManuelle}
      <label class="champ">
        <span>Host or IP address</span>
        <input type="text" bind:value={hote} placeholder="192.168.1.42" />
      </label>
    {/if}
  {:else if etape === 'identifiants'}
    <label class="champ">
      <span>Username</span>
      <input type="text" bind:value={utilisateur} autocomplete="username" />
    </label>
    <label class="champ">
      <span>Password</span>
      <input type="password" bind:value={motDePasse} autocomplete="current-password" />
    </label>
    <p class="aide">Stored in the macOS Keychain, never in the app.</p>
  {:else if etape === 'parcours'}
    {#if partage === ''}
      <p class="aide">Pick a share on {hote}.</p>
      <div class="choix">
        {#each partages as p (p)}
          <button type="button" class="ligne" onclick={() => void ouvrirLePartage(p)}>
            <span class="nom">{p}</span>
          </button>
        {/each}
      </div>
    {:else}
      <p class="chemin" data-selectable>smb://{hote}/{partage}{chemin}</p>
      <ParcoursDistant
        {entrees}
        {selection}
        onchoisir={(n) => (selection = selection === n ? null : n)}
        onentrer={(n) => void entrerDans(n)}
      />
      <p class="aide">Click to select · double-click to open</p>
      <!-- La ligne du dessus dit OÙ ON EST, celle-ci ce qui sera AJOUTÉ. L'écart 17 vaut ici
           autant que dans le premier lancement : les deux écrans posent la même question, et
           n'y répondre que d'un côté ferait diverger deux parcours du même geste. -->
      <LigneAjout chemin={`//${hote}/${partage}${cheminChoisi}`} />
    {/if}
  {:else}
    <p class="chemin" data-selectable>smb://{hote}/{partage}{cheminChoisi}</p>
    <label class="champ">
      <span>Name (optional)</span>
      <input type="text" bind:value={nom} placeholder={hote} />
    </label>
  {/if}

  {#snippet pied()}
    <Bouton onclick={fermer}>Cancel</Bouton>

    {#if etape === 'machines'}
      {#if !saisieManuelle}
        <Bouton onclick={() => (saisieManuelle = true)}>Type the address</Bouton>
      {/if}
      <Bouton onclick={() => void chercher()} desactive={recherche}>
        {recherche ? 'Searching…' : 'Search again'}
      </Bouton>
      {#if saisieManuelle}
        <Bouton variante="primaire" desactive={hote.trim() === ''} onclick={() => choisirLaMachine(hote.trim())}>
          Connect
        </Bouton>
      {/if}
    {:else if etape === 'identifiants'}
      <Bouton onclick={() => void connecter(true)} desactive={occupe}>Connect as guest</Bouton>
      <Bouton
        variante="primaire"
        desactive={occupe || utilisateur.trim() === '' || motDePasse === ''}
        onclick={() => void connecter(false)}
      >
        {occupe ? 'Connecting…' : 'Connect'}
      </Bouton>
    {:else if etape === 'parcours'}
      <Bouton onclick={() => void remonter()} desactive={occupe || partage === ''}>Up one level</Bouton>
      <Bouton
        variante="primaire"
        desactive={occupe || partage === ''}
        onclick={() => {
          nom = '';
          etape = 'nom';
        }}
      >
        Add selected folder
      </Bouton>
    {:else}
      <Bouton onclick={() => (etape = 'parcours')} desactive={occupe}>Back</Bouton>
      <Bouton variante="primaire" desactive={occupe} onclick={() => void confirmer()}>
        {occupe ? 'Adding…' : 'Confirm add source'}
      </Bouton>
    {/if}
  {/snippet}
</Modale>

<style>
  .aide {
    margin: 0;
    font-size: var(--fs-body);
    line-height: 1.6;
    color: var(--color-text-muted);
  }

  .choix {
    display: flex;
    flex-direction: column;
    gap: 2px;
    max-height: 260px;
    overflow-y: auto;
  }

  .ligne {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--sp-md);
    width: 100%;
    padding: var(--sp-sm) var(--sp-md);
    border-radius: var(--radius-md);
    text-align: left;
    color: var(--color-text-muted);
  }

  .ligne:hover {
    background: var(--glass-lo);
    color: var(--color-text);
  }

  .nom {
    font-size: var(--fs-label);
  }

  .detail {
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    color: var(--color-text-faint);
  }

  .chemin {
    margin: 0;
    font-family: var(--font-mono);
    font-size: var(--fs-small);
    color: var(--color-text-muted);
    overflow-wrap: anywhere;
  }

  .champ {
    display: flex;
    flex-direction: column;
    gap: var(--sp-xs);
    font-size: var(--fs-body);
    color: var(--color-text-muted);
  }

  input {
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
</style>
