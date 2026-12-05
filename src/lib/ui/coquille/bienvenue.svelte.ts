// Le parcours du premier lancement : six écrans, sept pannes, et aucune devinette.
//
// **Il vit à part des écrans.** Ce fichier ne dessine rien : il tient où l'on en est, ce
// qu'on a trouvé, et ce qu'il faut dire quand ça casse. Les composants `Bienvenue*.svelte`
// l'affichent. La frontière n'est pas une élégance : c'est elle qui rend les sept pannes
// éprouvables sans monter un composant ni toucher un NAS — `tests/unit/bienvenue.test.ts`
// les parcourt toutes avec un faux backend.
//
// **Les sept pannes sont nommées par le GESTE qui a échoué, jamais par une cause devinée.**
// C'est imposé par le backend, pas par un choix de style : `network/erreur.rs` l'écrit noir
// sur blanc — « `pavao` rend "server returned a bad file descriptor" pour un accès refusé
// comme pour un chemin absent. Alors on ne devine pas ». Un classificateur qui renifflerait
// la chaîne d'erreur pour distinguer un mot de passe faux d'un dossier disparu mentirait une
// fois sur deux, et enverrait l'utilisateur vérifier la mauvaise chose. On sait en revanche
// toujours ce que l'utilisateur venait de faire — chercher, se connecter, lire, enregistrer,
// indexer — et c'est assez pour poser le bon geste.
//
// **V1 n'avait aucun de ces états.** `onboarding.js` 533-535 faisait
// `showToast('Connection failed: ' + e)` : un bandeau qui s'efface en portant la ligne brute
// de libsmbclient, identique pour un mot de passe refusé, un serveur éteint et un partage
// interdit (écart 15). Et l'étape d'indexation n'écoutait que `scan_progress` et
// `scan_complete` (`onboarding.js` 848-905) : si le NAS s'endormait, l'écran restait là, sans
// bouton, définitivement (écart 19).
import type { Appareil, EntreeDistante, RapportDeScan, SourceReseau } from '../../../ipc/client';

/** Les écrans. `dossier` couvre le choix du partage ET la descente dedans : c'est une seule
 *  question — « lequel de tes dossiers ? » — et la planche en fait une seule étape. */
export type Ecran = 'choix' | 'machines' | 'connexion' | 'dossier' | 'indexation' | 'fin';

/** Les sept pannes, chacune nommée par le geste qui a échoué. */
export type Panne =
  | 'reseau-muet'
  | 'personne'
  | 'connexion'
  | 'sans-partage'
  | 'partage-refuse'
  | 'enregistrement'
  | 'scan-interrompu';

/** Ce que le parcours demande au reste de l'application. Injecté pour que les tests n'aient
 *  ni Tauri ni NAS : c'est le motif de `library/repository.ts`, pour la même raison. */
export interface ServicesBienvenue {
  chercherDesMachines: () => Promise<readonly Appareil[]>;
  seConnecter: (
    hote: string,
    utilisateur: string,
    motDePasse: string,
    invite: boolean,
  ) => Promise<readonly string[]>;
  lireUnDossier: (partage: string, chemin: string) => Promise<readonly EntreeDistante[]>;
  fermerLaSession: () => Promise<void>;
  enregistrerLaSource: (
    nom: string,
    hote: string,
    partage: string,
    chemin: string,
  ) => Promise<readonly SourceReseau[]>;
  scanner: (sourceId: string) => Promise<RapportDeScan>;
}

export interface Dit {
  cause: string;
  geste: string;
}

/** La cause et le geste de chaque panne. Le nom de la machine y figure dès qu'on en connaît
 *  un : « Connection failed » est précisément ce que le système de design interdit. */
export function dit(panne: Panne, hote: string): Dit {
  const qui = hote === '' ? 'That device' : hote;
  switch (panne) {
    case 'reseau-muet':
      return {
        cause: 'Hean could not search the local network.',
        geste:
          'macOS may be withholding local network access: open System Settings › Privacy & Security › Local Network and allow Hean. You can also type the address of your NAS yourself — a share works the same way once it answers.',
      };
    case 'personne':
      return {
        cause: 'No device answered on the local network.',
        geste:
          'The usual reason is a NAS whose SMB service is running but whose announcement is off — it still appears in Finder, because Finder remembers it. Type its address, or search again.',
      };
    case 'connexion':
      return {
        cause: `${qui} did not accept this connection.`,
        geste:
          'SMB does not say which of three things failed, so check them in this order: the user name and password, then whether that account may read this machine at all, then the address. A share that opens in Finder opens here with the same account.',
      };
    case 'sans-partage':
      return {
        cause: `${qui} accepted the connection, then offered no share.`,
        geste:
          'The account signed in and can see nothing. On a Synology, open DSM › Control Panel › Shared Folder › Permissions and give this user read access. A guest connection usually lands here.',
      };
    case 'partage-refuse':
      return {
        cause: `${qui} answered, then refused to list this folder.`,
        geste:
          'The server accepted the connection but will not open this folder. Check that your account may read it — on a Synology, DSM › Control Panel › Shared Folder › Permissions. If you connected as a guest, this folder most likely needs a real account.',
      };
    case 'enregistrement':
      return {
        cause: 'Hean could not save this source.',
        geste:
          'The share itself answered, so this one is on Hean. Try again — and if it keeps failing, the detail below is what to report.',
      };
    case 'scan-interrompu':
      return {
        cause: `${qui} stopped answering while Hean was reading the share.`,
        geste:
          'The source itself is saved. Start the scan again now, or later from Settings › Network › Scan this share — your library stays usable in the meantime, with whatever was already read.',
      };
  }
}

/** Le numéro de l'étape qu'un écran occupe, pour les trois traits de la planche. `0` pour les
 *  écrans d'après : l'indexation n'est pas une quatrième question, c'est le travail. */
export function etape(ecran: Ecran): number {
  if (ecran === 'choix') return 1;
  if (ecran === 'machines' || ecran === 'connexion') return 2;
  if (ecran === 'dossier') return 3;
  return 0;
}

export function creerLeParcours(services: ServicesBienvenue) {
  let ecran = $state<Ecran>('choix');
  let panne = $state<Panne | null>(null);
  let brut = $state<string | null>(null);
  let occupe = $state(false);

  let machines = $state.raw<readonly Appareil[]>([]);
  let recherche = $state(false);
  let saisieManuelle = $state(false);

  let hote = $state('');
  let utilisateur = $state('');
  let motDePasse = $state('');

  let partages = $state.raw<readonly string[]>([]);
  let partage = $state('');
  let chemin = $state('/');
  let entrees = $state.raw<readonly EntreeDistante[]>([]);
  let selection = $state<string | null>(null);

  let sources = $state.raw<readonly SourceReseau[]>([]);
  let rapport = $state<RapportDeScan | null>(null);

  /** Le chemin qui sera enregistré : le dossier sélectionné, ou celui où l'on se trouve.
   *  Les deux peuvent différer, et c'est l'écart 17 — V1 affichait l'un et ajoutait l'autre. */
  function cheminChoisi(): string {
    return selection === null ? chemin : `${chemin.replace(/\/$/, '')}/${selection}`;
  }

  function oublierLaPanne(): void {
    panne = null;
    brut = null;
  }

  function poser(laquelle: Panne, e?: unknown): void {
    panne = laquelle;
    brut = e === undefined ? null : String(e);
  }

  async function chercher(): Promise<void> {
    recherche = true;
    oublierLaPanne();
    ecran = 'machines';
    try {
      machines = await services.chercherDesMachines();
      // Une recherche qui finit sans rien est une panne à part entière, et non une liste
      // vide : V1 laissait « Scanning network… » tourner sans fin (écart 16).
      if (machines.length === 0) poser('personne');
    } catch (e) {
      machines = [];
      poser('reseau-muet', e);
    } finally {
      recherche = false;
    }
  }

  function choisirLaMachine(adresse: string): void {
    hote = adresse;
    oublierLaPanne();
    ecran = 'connexion';
  }

  /** Se connecte, et passe au choix du partage. `invite` saute le nom et le mot de passe. */
  async function connecter(invite: boolean): Promise<void> {
    occupe = true;
    oublierLaPanne();
    try {
      partages = await services.seConnecter(
        hote,
        invite ? '' : utilisateur,
        invite ? '' : motDePasse,
        invite,
      );
      // Le mot de passe quitte l'écran dès qu'il est parti : il vit côté Rust le temps de
      // l'exploration, et nulle part ici.
      motDePasse = '';
      partage = '';
      chemin = '/';
      selection = null;
      entrees = [];
      ecran = 'dossier';
      // Connecté et pas un seul partage : l'écran suivant serait une liste vide sans issue.
      if (partages.length === 0) poser('sans-partage');
    } catch (e) {
      poser('connexion', e);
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
    oublierLaPanne();
    try {
      entrees = await services.lireUnDossier(partage, chemin);
    } catch (e) {
      entrees = [];
      poser('partage-refuse', e);
    } finally {
      occupe = false;
    }
  }

  async function entrerDans(dossier: string): Promise<void> {
    chemin = `${chemin.replace(/\/$/, '')}/${dossier}`;
    selection = null;
    await lire();
  }

  /** Remonte d'un cran — ou revient à la liste des partages depuis la racine. C'est l'écart
   *  18 : la destination est NOMMÉE à l'écran, parce qu'on la connaît déjà ici. */
  async function remonter(): Promise<void> {
    if (chemin === '/' || chemin === '') {
      partage = '';
      entrees = [];
      selection = null;
      oublierLaPanne();
      return;
    }
    chemin = chemin.replace(/\/[^/]+$/, '') || '/';
    selection = null;
    await lire();
  }

  /** Où le bouton de retour mène, dit en clair. `null` quand il n'y a nulle part à remonter. */
  function retour(): string | null {
    if (partage === '') return null;
    if (chemin === '/' || chemin === '') return 'All shares';
    const parent = chemin.replace(/\/[^/]+$/, '');
    return parent === '' ? `Back to ${partage}` : `Back to ${parent.split('/').pop()}`;
  }

  /** Enregistre la source, puis lance le premier scan. Les deux sont séparés parce qu'ils
   *  échouent séparément : une source enregistrée dont le scan casse reste enregistrée, et
   *  c'est ce qui rend le geste de `scan-interrompu` vrai. */
  async function enregistrerPuisIndexer(): Promise<void> {
    occupe = true;
    oublierLaPanne();
    const vise = cheminChoisi();
    try {
      sources = await services.enregistrerLaSource('', hote, partage, vise);
    } catch (e) {
      poser('enregistrement', e);
      occupe = false;
      return;
    }
    occupe = false;
    ecran = 'indexation';
    await indexer(vise);
  }

  /** Scanne la source qu'on vient d'enregistrer. On la retrouve par ses champs et non par la
   *  dernière place de la liste : `confirm_network_source` rend TOUTES les sources, et rien
   *  ne promet que la nouvelle soit à la fin. */
  async function indexer(vise = cheminChoisi()): Promise<void> {
    const sienne = sources.find(
      (s) => s.hote === hote && s.partage === partage && s.chemin_distant === vise,
    );
    if (sienne === undefined) {
      // La source n'est pas dans la liste rendue : on ne sait pas quoi scanner, et prétendre
      // indexer afficherait un écran qui ne finit jamais.
      poser('enregistrement');
      ecran = 'dossier';
      return;
    }
    occupe = true;
    oublierLaPanne();
    try {
      rapport = await services.scanner(sienne.id);
      ecran = 'fin';
    } catch (e) {
      poser('scan-interrompu', e);
    } finally {
      occupe = false;
    }
  }

  function fermerLaSession(): void {
    // La session d'exploration meurt avec l'écran : c'est elle qui tient le mot de passe. Une
    // session déjà fermée n'est pas un échec à montrer.
    void services.fermerLaSession().catch(() => {});
  }

  return {
    ecran: () => ecran,
    etape: () => etape(ecran),
    panne: () => panne,
    dit: () => (panne === null ? null : dit(panne, hote)),
    brut: () => brut,
    occupe: () => occupe,
    recherche: () => recherche,
    machines: () => machines,
    saisieManuelle: () => saisieManuelle,
    hote: () => hote,
    utilisateur: () => utilisateur,
    motDePasse: () => motDePasse,
    partages: () => partages,
    partage: () => partage,
    chemin: () => chemin,
    entrees: () => entrees,
    selection: () => selection,
    cheminChoisi,
    retour,
    sources: () => sources,
    rapport: () => rapport,

    direLAdresse: (v: string) => (hote = v),
    direLUtilisateur: (v: string) => (utilisateur = v),
    direLeMotDePasse: (v: string) => (motDePasse = v),
    ouvrirLaSaisie: () => (saisieManuelle = true),
    choisir: (nom: string) => (selection = selection === nom ? null : nom),
    oublierLaPanne,

    chercher,
    choisirLaMachine,
    connecter,
    ouvrirLePartage,
    entrerDans,
    remonter,
    enregistrerPuisIndexer,
    indexer: () => indexer(),
    fermerLaSession,
  };
}

export type Parcours = ReturnType<typeof creerLeParcours>;
