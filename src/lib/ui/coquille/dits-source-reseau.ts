// Ce que l'écran « Add a network source » dit quand ça rate — et pourquoi chaque phrase est
// différente.
//
// **D'où vient l'échec, et pas seulement qu'il y en a un.** Chercher sur le réseau, joindre
// une machine, s'y connecter et lire un partage échouent pour des raisons qui ne se réparent
// pas du même geste. Un seul booléen faisait dire « cette machine a refusé la connexion » à
// une recherche réseau qui n'avait contacté aucune machine — vu à l'écran.
//
// **Et `injoignable` est le plus important des cinq.** SMB rend le même échec pour des
// identifiants refusés et pour une adresse morte (`network/erreur.rs` raconte ce que cette
// confusion a coûté). Quand on sait que personne n'a répondu, le dire **et dire que rien
// n'est parti** est la seule phrase qui évite de ressaisir un mot de passe pour rien.
//
// Tout ce que cet écran DIT est ici — son titre comme ses erreurs — plutôt que dans la
// modale, pour deux raisons : la modale touchait son plafond de lignes, et un message
// d'erreur est une fonctionnalité, donc il s'éprouve comme telle —
// `tests/unit/dits-source-reseau.test.ts` le fait.

/** Les quatre temps du parcours, dans l'ordre où on les traverse. */
export type Etape = 'machines' | 'identifiants' | 'parcours' | 'nom';

/**
 * Le titre de la fenêtre. Il nomme la machine dès l'étape de connexion : c'est la même règle
 * que pour les erreurs, et c'est là qu'on saisit un mot de passe — savoir à qui on le donne
 * fait partie de la question.
 */
export function titrer(etape: Etape, hote: string): string {
  if (etape === 'identifiants') return `Sign in to ${hote}`;
  if (etape === 'nom') return 'Confirm this source';
  return 'Add a network source';
}

/** D'où vient l'échec. L'ordre est celui du parcours. */
export type Origine = 'recherche' | 'injoignable' | 'connexion' | 'partage' | 'ajout';

/** La cause, puis le geste : ce qui s'est passé, puis quoi faire. */
export interface Dit {
  cause: string;
  geste: string;
}

/**
 * La phrase à afficher. `hote` est nommé dès qu'on en connaît un : « Connection failed » est
 * précisément ce que le système de design interdit.
 */
export function dire(origine: Origine, hote: string): Dit {
  switch (origine) {
    case 'recherche':
      return {
        cause: 'Hean could not search the local network.',
        geste: 'Type the address of your NAS instead — the share works the same way once it answers.',
      };
    case 'injoignable':
      return {
        cause: `Nothing answered at ${hote || 'that address'}.`,
        geste:
          'Nothing was sent, so this is not about the password. Check that the device is on and on this network — and note that an address goes stale when a box renews its IPv6 prefix, while a .local name survives that.',
      };
    case 'connexion':
      return {
        cause: `${hote || 'That device'} did not accept this connection.`,
        geste:
          'Check the user name and password. A share that works in Finder works here with the same account.',
      };
    case 'partage':
      return {
        cause: `${hote} answered, then refused to list this share.`,
        geste:
          'The server accepted the connection but will not list this share. On a Synology, open DSM › Control Panel › Shared Folder › Permissions and give your user read access. If you connected as a guest, this share most likely needs a real account.',
      };
    case 'ajout':
      return {
        cause: 'Hean could not save this source.',
        geste: 'The share itself answered. Try again, and if it keeps failing the detail below is what to report.',
      };
  }
}
