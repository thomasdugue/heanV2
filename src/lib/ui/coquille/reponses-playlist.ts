// Ce qui se passe quand on répond aux modales de playlist : créer, renommer, supprimer,
// choisir où ajouter.
//
// Quatre réponses de trois lignes chacune, sorties de la coquille pour la raison de taille
// habituelle. Elles partagent deux règles qu'on ne voit qu'en les mettant côte à côte :
//
//   - **la modale se ferme dans tous les cas**, succès comme échec. Une boîte qui reste
//     ouverte sur une erreur déjà affichée ailleurs donne l'impression que le clic n'a pas
//     pris, et on clique deux fois — ce qui crée deux playlists ;
//   - **seule la création navigue.** Renommer et vider ne déplacent pas l'écran, et supprimer
//     l'écran courant est traité à part (`oublierLaPlaylist`), parce qu'un retour ne doit pas
//     ramener sur une page qui n'existe plus.

import * as col from '../../library/collections.svelte';
import { aller, oublierLaPlaylist } from '../../etat/vue.svelte';

export interface Leviers {
  /** L'enveloppe « occupé / erreur affichée » de la coquille. */
  avec: <T>(action: () => Promise<T>) => Promise<T | null>;
  /** Ferme la modale et oublie ce qu'elle retenait. */
  fermer: () => void;
  /** Les chemins que « Add to playlist » attend de poser. */
  chemins: () => readonly string[];
}

export interface Reponses {
  creer: (nom: string) => Promise<void>;
  renommer: (id: number, nom: string) => Promise<void>;
  supprimer: (id: number) => Promise<void>;
  choisir: (id: number) => Promise<void>;
}

export function creerLesReponses(l: Leviers): Reponses {
  return {
    creer: async (nom) => {
      const neuve = await l.avec(() => col.creerUnePlaylist(nom));
      l.fermer();
      // On va dessus : on vient de la demander, et une playlist vide créée hors de la vue
      // ressemble à un geste perdu.
      if (neuve) aller({ nom: 'playlist', id: neuve.id });
    },
    renommer: async (id, nom) => {
      await l.avec(() => col.renommerUnePlaylist(id, nom));
      l.fermer();
    },
    supprimer: async (id) => {
      await l.avec(() => col.supprimerUnePlaylist(id));
      l.fermer();
      oublierLaPlaylist(id);
    },
    choisir: async (id) => {
      await l.avec(() => col.ajouterAUnePlaylist(id, l.chemins()));
      l.fermer();
    },
  };
}
