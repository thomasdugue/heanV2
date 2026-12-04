// Le CÂBLAGE : ce que chaque geste de l'interface appelle réellement.
//
// Il vivait dans `App.svelte`, qui est la coquille, et il en sort pour la raison de taille
// habituelle — 400 lignes, refusées par `./check` — au moment où les menus contextuels se
// sont multipliés : il y en a quatre (pistes, album, artiste, playlist), plus l'édition de
// métadonnées, et chacun ajoute une ligne de branchement.
//
// La frontière est la même que pour `capacites.ts` : **rien n'est décidé ici que la coquille
// ne pourrait décider.** Tous les leviers qu'elle seule possède — son enveloppe « occupé /
// erreur affichée », ses états de modale — arrivent en paramètres. Ce module ne tient aucun
// état.

import type { Track } from '../../../ipc/client';
import { basculerLeFavori } from '../../library/collections.svelte';
import type { Depot } from '../../library/repository';
import * as lecture from '../../etat/lecture.svelte';
import { ajouterALaFile } from '../../etat/file.svelte';
import { vue } from '../../etat/vue.svelte';
import { brancherLesGestes, type CibleDeMenu } from '../gestes';
import { entreesDuMenu, type EntreeDeMenu } from '../menus';
import * as actions from '../actions-de-menu';
import { creerLesCapacites } from './capacites';
import type { Demande } from './demandes';

/** Un menu contextuel à ouvrir, tel que la coquille le tient. */
export interface MenuAOuvrir {
  x: number;
  y: number;
  entrees: EntreeDeMenu[];
  cible: CibleDeMenu | null;
  /** L'identifiant de la playlist, quand le menu s'ouvre sur elle dans la barre latérale. */
  playlist?: number;
}

/** Les leviers que seule la coquille possède. */
export interface Leviers {
  depot: Depot;
  /** L'enveloppe « occupé / erreur affichée / jamais d'exception perdue » de la coquille. */
  avec: <T>(action: () => Promise<T>) => Promise<T | null>;
  erreur: (message: string) => void;
  ouvrirUnMenu: (menu: MenuAOuvrir) => void;
  /** Ouvrir un panneau SUR une piste précise — la coquille tient `pisteInfos`. */
  panneauSurLaPiste: (piste: Track, lequel: 'infos' | 'paroles') => void;
  demander: (demande: Demande) => void;
  /** Retenir les pistes qu'une playlist va recevoir, le temps du choix. */
  retenirPourPlaylist: (pistes: readonly Track[]) => void;
  /** Ouvrir l'écran d'édition des métadonnées. */
  editer: (pistes: readonly Track[]) => void;
  retirerDeLaFile: (index: number) => void;
  /** Vrai si le moteur joue. Lu au moment du geste, jamais capturé. */
  enLecture: () => boolean;
}

/**
 * Branche les gestes de l'interface **une fois**, et rend les capacités des menus.
 *
 * Une vue qui appellerait un geste avant ce branchement lève — fort et tôt — au lieu de ne
 * rien faire en silence, qui est la façon dont V1 perdait des clics.
 */
export function cabler(l: Leviers): actions.Capacites {
  const choisirUnePlaylist = (pistes: readonly Track[]): void => {
    l.retenirPourPlaylist(pistes);
    l.demander({ genre: 'choisir', combien: pistes.length });
  };

  brancherLesGestes({
    jouer: (pistes, index, origine) => {
      void lecture.lancer(pistes.map((p) => p.path), index, origine);
    },
    ajouterALaFile: (pistes) => {
      const nouvelle = ajouterALaFile(pistes);
      // Rien ne joue : la file qu'on vient de remplir démarre. Quelque chose joue : elle
      // attend son tour.
      if (!l.enLecture()) void lecture.lancer(nouvelle, 0, 'Queue');
    },
    basculerFavori: (chemin) => {
      void basculerLeFavori(chemin).catch((e: unknown) => l.erreur(String(e)));
    },
    // La vue courante décide de deux entrées : on n'offre pas d'aller là où on est déjà. Elle
    // est lue ICI et non dans les vues, qui n'ont pas à savoir comment elles s'appellent.
    ouvrirLeMenu: (cible, e) => {
      l.ouvrirUnMenu({ x: e.clientX, y: e.clientY, entrees: entreesDuMenu(cible, vue().nom), cible });
    },
    ouvrirLesInfos: (piste) => l.panneauSurLaPiste(piste, 'infos'),
    ajouterAUnePlaylist: choisirUnePlaylist,
  });

  return creerLesCapacites({
    depot: l.depot,
    avec: l.avec,
    ouvrirSurLaPiste: l.panneauSurLaPiste,
    editer: l.editer,
    renommer: (p) => l.demander({ genre: 'renommer', id: p.id, nom: p.nom }),
    supprimer: (p) => l.demander({ genre: 'supprimer', id: p.id, nom: p.nom }),
    choisirUnePlaylist,
    retirerDeLaFile: l.retirerDeLaFile,
  });
}
