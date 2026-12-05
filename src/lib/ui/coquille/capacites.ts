// Ce que les verbes de menu ont le droit d'appeler, assemblé en un endroit.
//
// `actions-de-menu.ts` sait ce qu'un verbe VEUT DIRE ; ce fichier-ci dit avec quoi il le fait.
// Les deux sont séparés de la coquille pour la raison de taille habituelle — `App.svelte`
// franchissait les 400 lignes — et la frontière tient : rien n'est décidé ici que la coquille
// ne pourrait décider, puisque toutes les capacités arrivent en paramètres.

import type { Track } from '../../../ipc/client';
import { indexParChemin } from '../../library/etat.svelte';
import type { CibleDeMenu } from '../gestes';
import type { Depot } from '../../library/repository';
import * as actions from '../actions-de-menu';
import * as col from '../../library/collections.svelte';
import * as lecture from '../../etat/lecture.svelte';
import { ajouterALaFile } from '../../etat/file.svelte';
import { aller } from '../../etat/vue.svelte';

/** Les quelques leviers que seule la coquille possède. */
export interface Contexte {
  depot: Depot;
  /** L'enveloppe « occupé / erreur affichée / jamais d'exception perdue » de la coquille. */
  avec: <T>(action: () => Promise<T>) => Promise<T | null>;
  /** Ouvrir un panneau SUR une piste précise — la coquille tient `pisteInfos`. */
  ouvrirSurLaPiste: (piste: Track, lequel: 'infos' | 'paroles') => void;
  renommer: (p: actions.SurUnePlaylist) => void;
  supprimer: (p: actions.SurUnePlaylist) => void;
  choisirUnePlaylist: (pistes: readonly Track[]) => void;
  retirerDeLaFile: (index: number) => void;
}

export function creerLesCapacites(ctx: Contexte): actions.Capacites {
  return {
    jouer: (chemins, index, origine) => void lecture.lancer(chemins, index, origine),
    ajouterALaFile: (pistes) => ajouterALaFile(pistes),
    allerALAlbum: (cle) => aller({ nom: 'album', cle }),
    allerALArtiste: (artiste) => aller({ nom: 'artiste', artiste }),
    ouvrirSurLaPiste: ctx.ouvrirSurLaPiste,
    renommer: ctx.renommer,
    supprimer: ctx.supprimer,
    choisirUnePlaylist: ctx.choisirUnePlaylist,
    retirerDeLaFile: ctx.retirerDeLaFile,
    retirerDUnePlaylist: async (c, chemin) =>
      void (await ctx.avec(() => col.retirerDUnePlaylist(c, [chemin]))),
    exclure: async (chemin) => void (await ctx.avec(() => ctx.depot.exclure(chemin))),
  };
}


/** Le menu ouvert, tel que la coquille le tient. */
export interface MenuOuvert {
  cible: CibleDeMenu | null;
  /** L'identifiant de la playlist, quand le menu s'ouvre sur elle dans la barre latérale. */
  playlist?: number;
}

/**
 * Exécute le verbe choisi, sur la playlist ou sur les pistes.
 *
 * Les deux branches sont ici et non dans `actions-de-menu` parce que seule celle-ci a besoin
 * de retrouver les pistes d'une playlist dans la bibliothèque — une playlist ne porte que des
 * chemins, et une piste absente (NAS muet) n'est pas perdue, elle revient avec sa source.
 */
export async function executerLeMenu(
  id: string,
  ouvert: MenuOuvert,
  capacites: actions.Capacites,
): Promise<void> {
  if (ouvert.playlist !== undefined) {
    const p = col.playlistParId(ouvert.playlist);
    if (!p) return;
    const pistes = p.pistes.map((c) => indexParChemin().get(c)).filter((x) => x !== undefined);
    actions.surUnePlaylist(id, { id: p.id, nom: p.nom, chemins: p.pistes, pistes }, capacites);
    return;
  }
  if (ouvert.cible) await actions.surDesPistes(id, ouvert.cible, capacites);
}
