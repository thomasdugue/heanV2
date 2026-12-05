// Quel panneau latéral est ouvert. **UN SEUL CHAMP, et c'est tout l'intérêt.**
//
// La règle de V1 est « un seul panneau ouvert à la fois », et V1 la tenait avec CINQ
// booléens (`isQueuePanelOpen`, `isTrackInfoPanelOpen`, `isSettingsPanelOpen`, l'état de
// l'égaliseur, celui des paroles) que chaque fonction d'ouverture devait remettre à faux
// dans les quatre autres. Cinq endroits à ne pas oublier, donc un sixième panneau aurait
// cassé la règle.
//
// Ici la règle est vraie par construction : il n'y a qu'une valeur, elle ne peut pas être
// deux choses. C'est le même raisonnement que la base unique côté backend.

/** Les cinq panneaux, plus `null` quand rien n'est ouvert. */
export type Panneau = 'file' | 'infos' | 'paroles' | 'egaliseur' | 'reglages';

/** Ce que chaque panneau porte dans son en-tête, et sa largeur. */
export const PANNEAUX: Record<Panneau, { titre: string; largeur: string; pleineHauteur: boolean }> = {
  file: { titre: 'Queue', largeur: 'var(--l-panneau)', pleineHauteur: false },
  egaliseur: { titre: 'Equalizer', largeur: 'var(--l-panneau)', pleineHauteur: false },
  infos: { titre: 'Track info', largeur: 'var(--l-panneau-large)', pleineHauteur: false },
  paroles: { titre: 'Lyrics', largeur: 'var(--l-panneau-large)', pleineHauteur: false },
  // Settings est la SEULE exception, et elle a un sens : les quatre autres parlent de ce qui
  // joue, donc la barre de lecture doit rester visible sous eux. Les réglages ne parlent pas
  // de la lecture ; ils peuvent la recouvrir.
  reglages: { titre: 'Settings', largeur: 'var(--l-panneau-reglages)', pleineHauteur: true },
};

let ouvert = $state<Panneau | null>(null);

export function panneauOuvert(): Panneau | null {
  return ouvert;
}

/** Ouvre un panneau — et ferme donc l'autre, sans avoir à le dire. */
export function ouvrirLePanneau(lequel: Panneau): void {
  ouvert = lequel;
}

export function fermerLePanneau(): void {
  ouvert = null;
}

/**
 * Bascule. C'est ce que font les boutons de la barre de lecture : cliquer sur « Queue »
 * quand la file est ouverte la ferme, cliquer dessus quand les paroles sont ouvertes
 * remplace les paroles par la file.
 */
export function basculerLePanneau(lequel: Panneau): void {
  ouvert = ouvert === lequel ? null : lequel;
}
