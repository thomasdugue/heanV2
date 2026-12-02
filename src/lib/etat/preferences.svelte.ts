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
}

const DEFAUTS: Preferences = { volumeDeDepart: 1 };

let courantes = $state<Preferences>(lire());

function lire(): Preferences {
  try {
    const brut = localStorage.getItem(CLE);
    if (brut === null) return { ...DEFAUTS };
    const lu: unknown = JSON.parse(brut);
    if (typeof lu !== 'object' || lu === null) return { ...DEFAUTS };
    const v = (lu as Partial<Preferences>).volumeDeDepart;
    return {
      // Une valeur hors bornes retombe sur le défaut : un volume de 1 500 % ne doit pas
      // arriver au moteur parce qu'un fichier de préférences a été édité à la main.
      volumeDeDepart: typeof v === 'number' && v >= 0 && v <= 1 ? v : DEFAUTS.volumeDeDepart,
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
