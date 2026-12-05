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
}

const PLAT = [0, 0, 0, 0, 0, 0, 0, 0];

const DEFAUTS: Preferences = {
  volumeDeDepart: 1,
  egaliseurActif: false,
  egaliseurGains: [...PLAT],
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
    };
  } catch {
    return { ...DEFAUTS };
  }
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
