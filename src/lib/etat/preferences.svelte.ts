// Les préférences d'interface : propres à cette machine, pas à la bibliothèque.
//
// **Pourquoi pas en base.** « Quel volume au démarrage » n'est pas une donnée de
// bibliothèque : la perdre ne perd rien, et la ranger dans SQLite demanderait une migration
// pour chaque case à cocher. La largeur de la barre latérale et l'historique d'écoutes suivent
// déjà cette règle, et elle est la même ici.
//
// **Une seule clé, un seul objet.** V1 avait quinze clés `localStorage` écrites à quinze
// endroits ; une faute de frappe dans l'une donnait un réglage qui ne revenait jamais.

const CLE = 'hean.preferences';

export interface Preferences {
  /** Le volume appliqué au lancement, de 0 à 1. */
  volumeDeDepart: number;
  /** L'interrupteur de l'égaliseur. */
  egaliseurActif: boolean;
  /** Les huit gains de l'égaliseur, en dB, dans l'ordre des bandes. */
  egaliseurGains: number[];
  /** « Auto-resume » : reprendre la dernière piste au lancement, en pause. */
  repriseAuto: boolean;
  /**
   * Le chemin de la dernière piste jouée. Écrit pendant la lecture, relu au lancement si
   * `repriseAuto`.
   *
   * Le chemin SEUL, sans position : reprendre à 12:34 demanderait de lancer la lecture puis de
   * se déplacer, donc de laisser passer un instant de son au lancement. Voir
   * `ui/coquille/reprise.svelte.ts`.
   */
  derniereEcoute: string | null;
  /** « Auto-check » : demander à GitHub s'il existe une version plus récente, au lancement. */
  verifierLesMisesAJour: boolean;
  /**
   * Les raccourcis clavier RÉASSIGNÉS, par identifiant d'action.
   *
   * Seuls les écarts sont rangés, jamais la table entière : écrite en entier, elle figerait
   * les défauts du jour de l'enregistrement, et changer un défaut dans le code n'aurait plus
   * aucun effet chez les gens. C'est la règle de `saveShortcuts` de V1, et elle est juste.
   */
  raccourcis: Record<string, string>;
}

const PLAT = [0, 0, 0, 0, 0, 0, 0, 0];

const DEFAUTS: Preferences = {
  volumeDeDepart: 1,
  egaliseurActif: false,
  egaliseurGains: [...PLAT],
  // Faux comme en V1 : une application qui se met à jouer toute seule au lancement surprend.
  // La reprise charge la piste et se met en PAUSE — voir `coquille/reprise.ts`.
  repriseAuto: false,
  derniereEcoute: null,
  verifierLesMisesAJour: true,
  raccourcis: {},
};

let courantes = $state<Preferences>(lire());

function lire(): Preferences {
  try {
    const brut = localStorage.getItem(CLE);
    if (brut === null) return { ...DEFAUTS };
    const lu: unknown = JSON.parse(brut);
    if (typeof lu !== 'object' || lu === null) return { ...DEFAUTS };
    const p = lu as Partial<Preferences>;
    const v = p.volumeDeDepart;
    const g = p.egaliseurGains;
    return {
      // Une valeur hors bornes retombe sur le défaut : un volume de 1 500 % ne doit pas
      // arriver au moteur parce qu'un fichier de préférences a été édité à la main.
      volumeDeDepart: typeof v === 'number' && v >= 0 && v <= 1 ? v : DEFAUTS.volumeDeDepart,
      egaliseurActif: p.egaliseurActif === true,
      // Huit nombres, et huit exactement : une courbe tronquée laisserait des bandes au
      // hasard de ce que le moteur avait déjà. Le moteur borne aussi, mais une courbe lue
      // ici sert d'abord à dessiner les curseurs.
      egaliseurGains:
        Array.isArray(g) && g.length === 8 && g.every((x) => typeof x === 'number' && x >= -12 && x <= 12)
          ? [...g]
          : [...PLAT],
      repriseAuto: p.repriseAuto === true,
      derniereEcoute: uneEcoute(p.derniereEcoute),
      // Absent = vrai : quelqu'un qui avait réglé ses préférences avant que ce réglage
      // existe ne doit pas se retrouver avec la vérification éteinte sans l'avoir demandé.
      verifierLesMisesAJour: p.verifierLesMisesAJour !== false,
      raccourcis: desRaccourcis(p.raccourcis),
    };
  } catch {
    return { ...DEFAUTS };
  }
}

/** Une dernière écoute lue du disque, ou `null`. Un chemin vide n'en est pas une. */
function uneEcoute(brut: unknown): Preferences['derniereEcoute'] {
  return typeof brut === 'string' && brut !== '' ? brut : null;
}

/** Les réassignations de raccourcis, filtrées : seules des chaînes, et pas trop longues. */
function desRaccourcis(brut: unknown): Record<string, string> {
  if (typeof brut !== 'object' || brut === null) return {};
  const out: Record<string, string> = {};
  for (const [cle, valeur] of Object.entries(brut)) {
    if (typeof valeur === 'string' && valeur.length > 0 && valeur.length <= 40) out[cle] = valeur;
  }
  return out;
}

export function preferences(): Preferences {
  return courantes;
}

export function changerUnePreference<K extends keyof Preferences>(cle: K, valeur: Preferences[K]): void {
  courantes = { ...courantes, [cle]: valeur };
  try {
    localStorage.setItem(CLE, JSON.stringify(courantes));
  } catch {
    // Les préférences vivent alors le temps de la session, et c'est tout ce qu'on perd.
  }
}
