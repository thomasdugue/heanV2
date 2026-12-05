<script lang="ts">
  // Le premier lancement : la planche `Onboard`, en entier.
  //
  // **Il n'existait rien avant.** Une bibliothèque vide affichait un état vide avec un bouton
  // « Add music » — correct, et muet sur l'essentiel : d'où vient la musique. 91 % de celle de
  // Thomas est sur un NAS, et rien à l'écran ne disait que Hean savait en lire un.
  //
  // **Et jusqu'au 2026-12-04 ce fichier n'était que la PORTE.** Il posait la question, puis
  // ouvrait la modale `SourceNAS` : les étapes 2 et 3 n'étaient pas portées, au motif que les
  // reporter ici ferait deux implémentations du même aller-retour SMB. Thomas a tranché le
  // contraire — « je veux une intégration fidèle », les six écrans dans la boîte — et la
  // crainte était adressable autrement : **les écrans sont dupliqués, les appels SMB non.**
  // `bienvenue.svelte.ts` tient le parcours, `ipc/client` tient les quatre commandes, et la
  // modale continue d'appeler les mêmes. Il y a deux parcours à l'écran et un seul au backend.
  //
  // **Ce que ce fichier fait, et rien d'autre** : il fabrique les services, il choisit l'écran,
  // il écrit le titre et il pose le pied. Les six écrans sont six composants, la boîte en est
  // un septième, et les sept pannes vivent dans le module du parcours — là où elles
  // s'éprouvent sans NAS (`tests/unit/bienvenue.test.ts`).
  //
  // **Il ne revient pas.** « I'll do this later » le referme pour de bon sur cette machine :
  // un écran de bienvenue qui réapparaît à chaque lancement cesse d'être une bienvenue.
  import BoiteBienvenue from './BoiteBienvenue.svelte';
  import BienvenueChoix from './BienvenueChoix.svelte';
  import BienvenueMachines from './BienvenueMachines.svelte';
  import BienvenueConnexion from './BienvenueConnexion.svelte';
  import BienvenueDossier from './BienvenueDossier.svelte';
  import BienvenueIndexation from './BienvenueIndexation.svelte';
  import BienvenueFin from './BienvenueFin.svelte';
  import Bouton from '../composants/Bouton.svelte';
  import { creerLeParcours } from './bienvenue.svelte';
  import {
    closeNetworkBrowser,
    connectToHost,
    discoverNasDevices,
    listRemoteFolder,
    type SourceReseau,
  } from '../../../ipc/client';
  import type { Depot } from '../../library/repository';

  interface Props {
    depot: Depot;
    onlocal: () => void;
    /** Le parcours est allé au bout : la liste des sources est à jour. */
    onfini: (sources: readonly SourceReseau[]) => void;
    onplusTard: () => void;
  }

  let { depot, onlocal, onfini, onplusTard }: Props = $props();

  const p = creerLeParcours({
    chercherDesMachines: () => discoverNasDevices(),
    seConnecter: (hote, utilisateur, motDePasse, invite) =>
      connectToHost(hote, utilisateur, motDePasse, invite),
    lireUnDossier: (partage, chemin) => listRemoteFolder(partage, chemin),
    fermerLaSession: async () => {
      // `close_network_browser` rend `null` et non rien : on l'avale ici plutôt que de
      // laisser le type du service porter une valeur dont le parcours n'a que faire.
      await closeNetworkBrowser();
    },
    // Le nom vide laisse le backend nommer la source d'après la machine : un champ « Name
    // (optional) » dans un premier lancement est une question de plus pour rien.
    enregistrerLaSource: (nom, hote, partage, chemin) =>
      depot.confirmerUneSourceReseau(nom, hote, partage, chemin),
    scanner: (id) => depot.scannerUneSourceReseau(id),
  });

  const ecran = $derived(p.ecran());

  /** Le surtitre, le titre et la phrase, par écran. Ils vivent ici et non dans les six
   *  composants : c'est la même boîte qui parle, et deux titres écrits à deux endroits
   *  finissent par ne plus se répondre. */
  const mots = $derived.by(() => {
    switch (ecran) {
      case 'choix':
        return {
          sur: 'Welcome to Hean',
          titre: 'Where is your music?',
          sous: 'Point Hean to your library and start listening.',
        };
      case 'machines':
        return {
          sur: 'Network drive',
          titre: 'Which machine?',
          sous: 'Hean looks for SMB devices announcing themselves on this network.',
        };
      case 'connexion':
        return {
          sur: 'Network drive',
          titre: `Sign in to ${p.hote()}`,
          sous: 'SMB needs an account that is allowed to read the share.',
        };
      case 'dossier':
        return p.partage() === ''
          ? {
              sur: 'Network drive',
              titre: 'Which share?',
              sous: `These are the shares ${p.hote()} is willing to show this account.`,
            }
          : {
              sur: 'Network drive',
              titre: 'Which folder?',
              sous: 'Hean indexes this folder and everything under it.',
            };
      case 'indexation':
        return { sur: '', titre: 'Indexing', sous: 'This is the long part, and it runs once.' };
      default:
        return (p.rapport()?.ajoutees ?? 0) === 0
          ? { sur: '', titre: 'Nothing to index', sous: '' }
          : { sur: '', titre: 'Your library is ready', sous: '' };
    }
  });

  /** Quitter le parcours, par la sortie ou par la fin. Dans les deux cas la session SMB
   *  meurt : c'est elle qui tient le mot de passe. */
  function partir(fini: boolean): void {
    p.fermerLaSession();
    if (fini) onfini(p.sources());
    else onplusTard();
  }
</script>

<BoiteBienvenue etape={p.etape()} sur={mots.sur} titre={mots.titre} sous={mots.sous}>
  {#if ecran === 'choix'}
    <BienvenueChoix
      onlocal={() => {
        onplusTard();
        onlocal();
      }}
      onreseau={() => void p.chercher()}
      onplusTard={() => partir(false)}
    />
  {:else if ecran === 'machines'}
    <BienvenueMachines parcours={p} />
  {:else if ecran === 'connexion'}
    <BienvenueConnexion parcours={p} />
  {:else if ecran === 'dossier'}
    <BienvenueDossier parcours={p} />
  {:else if ecran === 'indexation'}
    <BienvenueIndexation parcours={p} ongarder={() => partir(true)} />
  {:else}
    <BienvenueFin parcours={p} onecouter={() => partir(true)} />
  {/if}

  {#snippet pied()}
    {#if ecran === 'machines'}
      <Bouton variante="discret" onclick={() => partir(false)}>Cancel</Bouton>
      {#if !p.saisieManuelle()}
        <Bouton onclick={() => p.ouvrirLaSaisie()}>Type the address</Bouton>
      {/if}
      <Bouton onclick={() => void p.chercher()} desactive={p.recherche()}>
        {p.recherche() ? 'Searching…' : 'Search again'}
      </Bouton>
      {#if p.saisieManuelle()}
        <Bouton
          variante="primaire"
          desactive={p.hote().trim() === ''}
          onclick={() => p.choisirLaMachine(p.hote().trim())}
        >
          Connect
        </Bouton>
      {/if}
    {:else if ecran === 'connexion'}
      <Bouton variante="discret" onclick={() => void p.chercher()}>Another machine</Bouton>
    {:else if ecran === 'dossier'}
      <Bouton variante="discret" onclick={() => partir(false)}>Cancel</Bouton>
      <Bouton
        variante="primaire"
        desactive={p.occupe() || p.partage() === ''}
        onclick={() => void p.enregistrerPuisIndexer()}
      >
        Add selected folder
      </Bouton>
    {/if}
  {/snippet}
</BoiteBienvenue>
