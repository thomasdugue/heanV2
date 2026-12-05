// Ce que les verbes de menu ont le droit d'appeler, assemblé en un endroit.
//
// `actions-de-menu.ts` sait ce qu'un verbe VEUT DIRE ; ce fichier-ci dit avec quoi il le fait.
// Les deux sont séparés de la coquille pour la raison de taille habituelle — `App.svelte`
// franchissait les 400 lignes — et la frontière tient : rien n'est décidé ici que la coquille
// ne pourrait décider, puisque toutes les capacités arrivent en paramètres.

import type { Track } from '../../../ipc/client';
import { exporterPlaylistM3u } from '../../../ipc/client';
import { indexParChemin } from '../../library/etat.svelte';
import type { CibleDeMenu } from '../gestes';
import type { Depot } from '../../library/repository';
import * as actions from '../actions-de-menu';
import * as col from '../../library/collections.svelte';
import * as lecture from '../../etat/lecture.svelte';
import { ajouterALaFile } from '../../etat/file.svelte';
import { aller } from '../../etat/vue.svelte';
import { poserUnAvis } from '../avis.svelte';

/** Les quelques leviers que seule la coquille possède. */
export interface Contexte {
  depot: Depot;
  /** L'enveloppe « occupé / erreur affichée / jamais d'exception perdue » de la coquille. */
  avec: <T>(action: () => Promise<T>) => Promise<T | null>;
  /** Ouvrir un panneau SUR une piste précise — la coquille tient `pisteInfos`. */
  ouvrirSurLaPiste: (piste: Track, lequel: 'infos' | 'paroles') => void;
  /** Ouvrir l'écran d'édition des métadonnées — la coquille tient la modale. */
  editer: (pistes: readonly Track[]) => void;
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
    editer: ctx.editer,
    renommer: ctx.renommer,
    supprimer: ctx.supprimer,
    choisirUnePlaylist: ctx.choisirUnePlaylist,
    retirerDeLaFile: ctx.retirerDeLaFile,
    // Créer PUIS remplir, en deux temps : la commande de création ne prend pas de pistes, et
    // c'est voulu — une playlist vide créée puis remplie est le même état final qu'une
    // création atomique, et l'échec du remplissage laisse une playlist visible plutôt qu'un
    // silence. On va dessus, parce qu'on vient de la demander.
    creerDepuis: async (nom, chemins) => {
      const neuve = await ctx.avec(() => col.creerUnePlaylist(nom));
      if (!neuve) return;
      await ctx.avec(() => col.ajouterAUnePlaylist(neuve.id, [...chemins]));
      aller({ nom: 'playlist', id: neuve.id });
      poserUnAvis(`${nom} — ${chemins.length} tracks.`);
    },
    // `null` quand la boîte d'enregistrement a été annulée : rien à dire dans ce cas-là, et
    // un avis « export annulé » après un geste d'annulation est du bruit.
    exporter: async (p) => {
      const ou = await ctx.avec(() => exporterPlaylistM3u(p.id));
      if (ou) poserUnAvis(`${p.nom} exported to ${ou.split('/').pop() ?? ou}.`);
    },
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
 * Exécute le verbe choisi : sur la playlist, ou sur ce que la cible désigne.
 *
 * La branche « playlist » est ici et non dans `actions-de-menu` parce que seule celle-ci a
 * besoin de retrouver les pistes d'une playlist dans la bibliothèque — une playlist ne porte
 * que des chemins, et une piste absente (NAS muet) n'est pas perdue, elle revient avec sa
 * source.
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
    await actions.surUnePlaylist(id, { id: p.id, nom: p.nom, chemins: p.pistes, pistes }, capacites);
    return;
  }
  const cible = ouvert.cible;
  if (!cible) return;
  // `switch` pour la raison expliquée dans `menus.ts` : il rétrécit là où un `||` ne le fait
  // pas.
  switch (cible.genre) {
    case 'album':
      await actions.surUnAlbum(id, cible, capacites);
      break;
    case 'artiste':
    case 'collection':
      actions.surUnEnsemble(id, cible, capacites);
      break;
    default:
      await actions.surDesPistes(id, cible, capacites);
  }
}
