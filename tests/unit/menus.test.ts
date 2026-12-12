// Les MENUS CONTEXTUELS : ce qu'ils montrent, et ce que chaque entrée fait.
//
// Pourquoi ce test existe : la demande était « exactement les mêmes actions par item qu'en
// V1 ». « Exactement » est une promesse vérifiable, et c'est ici qu'elle l'est — les listes
// ci-dessous sont recopiées de `panels.js` et `playlists.js` de V1 (`showContextMenu`,
// `showAlbumContextMenu`, `showArtistContextMenu`, `showPlaylistContextMenu`). Une entrée qui
// disparaîtrait d'un menu, ou qui s'y ajouterait sans qu'on l'ait décidé, casse ce fichier.
//
// Le défaut que V1 collectionnait et que la seconde moitié du test attrape : **une entrée
// affichée qui n'appelle rien**. Là-bas, « Go to album » sur une sélection de douze pistes
// ouvrait l'album de la première sans le dire, et le « ⋯ » de la file d'attente lançait la
// piste. Ce qu'un verbe fait est donc éprouvé verbe par verbe, sur des capacités espionnes.

import { describe, expect, it } from 'vitest';
import { entreesDePlaylist, entreesDuMenu } from '../../src/lib/ui/menus';
import * as actions from '../../src/lib/ui/actions-de-menu';
import { cibleDAlbum, cibleDArtiste, cibleDeCollection } from '../../src/lib/ui/cibles';
import { piste } from '../ux/_faux-backend';
import type { Track } from '../../src/ipc/client';

const ids = (e: readonly { id: string }[]): string[] => e.map((x) => x.id);
const libelles = (e: readonly { libelle: string }[]): string[] => e.map((x) => x.libelle);

const a1 = piste({ path: '/m/a1.flac', titre: 'One', artiste: 'Nina', album: 'Live', cle_album: 'k' });
const a2 = piste({ path: '/m/a2.flac', titre: 'Two', artiste: 'Nina', album: 'Live', cle_album: 'k' });

describe('ce que les menus montrent', () => {
  it('une piste de la bibliothèque : les huit entrées de V1, dans son ordre', () => {
    expect(ids(entreesDuMenu({ genre: 'piste', pistes: [a1] }))).toEqual([
      'jouer',
      'file',
      'playlist',
      'album',
      'artiste',
      'infos',
      'paroles',
      'editer',
      'exclure',
    ]);
  });

  it('les libellés sont ceux de V1, au mot près', () => {
    expect(libelles(entreesDuMenu({ genre: 'piste', pistes: [a1] }))).toEqual([
      'Play',
      'Add to queue',
      'Add to playlist',
      'Go to album',
      'Go to artist',
      'Info',
      'Lyrics',
      'Edit metadata',
      'Remove from library',
    ]);
  });

  it('en sélection multiple, les quatre entrées du singulier partent et les nombres entrent', () => {
    const e = entreesDuMenu({ genre: 'piste', pistes: [a1, a2] });
    expect(ids(e)).toEqual(['jouer', 'file', 'playlist', 'editer', 'exclure']);
    expect(libelles(e)).toEqual([
      'Play 2 tracks',
      'Add 2 to queue',
      'Add 2 to playlist',
      'Edit 2 tracks',
      'Remove 2 tracks from library',
    ]);
  });

  it('on n’offre pas d’aller là où on est déjà', () => {
    const surLAlbum = ids(entreesDuMenu({ genre: 'piste', pistes: [a1] }, 'album'));
    expect(surLAlbum).not.toContain('album');
    expect(surLAlbum).toContain('artiste');

    const surLArtiste = ids(entreesDuMenu({ genre: 'piste', pistes: [a1] }, 'artiste'));
    expect(surLArtiste).toContain('album');
    expect(surLArtiste).not.toContain('artiste');

    // La même règle vaut pour le menu de l'ALBUM, et c'est le seul de ses quatre points
    // d'appel où la navigation n'aurait pas de sens : le clic droit sur l'en-tête de la page
    // de l'album ouvre ce menu-là. Les trois autres — les deux rangées de l'accueil, la vue
    // Albums, les albums d'une page artiste — l'offrent.
    const album = cibleDAlbum({ cle: 'k', nom: 'Live', pistes: [a1, a2] });
    expect(ids(entreesDuMenu(album, 'album'))).not.toContain('allerALAlbum');
    expect(ids(entreesDuMenu(album, 'albums'))).toContain('allerALAlbum');
    expect(ids(entreesDuMenu(album, 'artiste'))).toContain('allerALAlbum');
    expect(ids(entreesDuMenu(album, 'accueil'))).toContain('allerALAlbum');
  });

  it('le filet se pose sur la première entrée qui survit, jamais sur une disparue', () => {
    // Sinon le menu de la page d'album ouvrirait son second groupe par un filet orphelin.
    const e = entreesDuMenu({ genre: 'piste', pistes: [a1] }, 'album');
    const avecFilet = e.filter((x) => x.separateurAvant === true);
    expect(avecFilet[0]?.id).toBe('artiste');
    expect(e.find((x) => x.id === 'infos')?.separateurAvant).toBeUndefined();
  });

  it('la file dit « Remove from queue », et ne propose pas d’ajouter à la file', () => {
    const e = entreesDuMenu({ genre: 'file', pistes: [a1], index: 3 });
    expect(ids(e)).toContain('retirerFile');
    // Écart assumé : V1 affichait le menu de la bibliothèque, inchangé, dans la file.
    expect(e.find((x) => x.id === 'retirerFile')?.libelle).toBe('Remove from queue');
  });

  it('dans une playlist, le retrait de la playlist entre', () => {
    const e = entreesDuMenu({ genre: 'piste', pistes: [a1], contenant: 7 });
    expect(ids(e)).toContain('retirerPlaylist');
  });

  it('une seule entrée est destructive : le retrait de la bibliothèque', () => {
    const e = entreesDuMenu({ genre: 'piste', pistes: [a1], contenant: 7, index: 1 });
    expect(ids(e.filter((x) => x.destructive === true))).toEqual(['exclure']);
  });

  it('un album : les trois verbes de showAlbumContextMenu, plus « Go to album »', () => {
    const e = entreesDuMenu(cibleDAlbum({ cle: 'k', nom: 'Live', pistes: [a1, a2] }));
    // Les trois de V1 d'abord, dans son ordre, et le quatrième est un écart DATÉ : depuis que
    // « Recently Played » lance la lecture au clic (2026-12-05), cette rangée n'avait plus de
    // chemin vers la page de l'album. V1 n'en avait pas besoin — son clic gauche l'ouvrait.
    expect(libelles(e)).toEqual([
      'Play album',
      'Add to queue',
      'Create playlist from this album',
      'Go to album',
    ]);
    // La navigation vient APRÈS les verbes d'action et ouvre son propre groupe, comme le
    // « Go to album » du menu d'une piste : les deux menus se lisent dans le même ordre.
    expect(e.at(-1)?.separateurAvant, 'elle ouvre son groupe').toBe(true);
    expect(ids(e.filter((x) => x.destructive === true)), 'aucune n’est rouge').toEqual([]);
  });

  it('un artiste et une collection : les deux verbes de showArtistContextMenu', () => {
    const artiste = entreesDuMenu(cibleDArtiste({ nom: 'Nina', albums: [], pistes: [a1] }));
    expect(libelles(artiste)).toEqual(['Play all', 'Add to queue']);
    expect(libelles(entreesDuMenu(cibleDeCollection('Favorites', [a1])))).toEqual(libelles(artiste));
  });

  it('une playlist : Play, Rename, Export M3U, Delete — et Delete est le seul rouge', () => {
    const e = entreesDePlaylist();
    expect(libelles(e)).toEqual(['Play', 'Add to queue', 'Rename', 'Export M3U', 'Delete playlist']);
    expect(ids(e.filter((x) => x.destructive === true))).toEqual(['supprimer']);
  });

  it("le menu « … » de l'en-tête : Rename, Export M3U, Delete, sans séparateur en tête", () => {
    // La planche ne met que ces trois verbes derrière le « … » : « Play » et « Add to queue »
    // sont déjà des boutons visibles de l'en-tête, les répéter ferait deux chemins pour le
    // même verbe à 20 px d'écart.
    const e = entreesDePlaylist(false, true);
    expect(libelles(e)).toEqual(['Rename', 'Export M3U', 'Delete playlist']);
    // Un séparateur sur la PREMIÈRE entrée dessinerait un filet flottant en haut du menu.
    expect(e[0]?.separateurAvant ?? false).toBe(false);
    expect(ids(e.filter((x) => x.destructive === true))).toEqual(['supprimer']);
  });

  it('une playlist système ne se renomme ni ne se supprime', () => {
    // La règle de V1 : `playlist.isSystem || playlist.id === 'favorites'`.
    expect(ids(entreesDePlaylist(true))).toEqual(['jouerPlaylist', 'filePlaylist', 'exporter']);
  });
});

/** Des capacités espionnes : chaque verbe appelé laisse une trace, et rien n'est appelé deux
 *  fois sans qu'on le voie. */
function espion(): { trace: string[]; capacites: actions.Capacites } {
  const trace: string[] = [];
  const dire = (quoi: string): void => {
    trace.push(quoi);
  };
  return {
    trace,
    capacites: {
      jouer: (chemins, index, origine) => dire(`jouer ${chemins.length}@${index} (${origine})`),
      ajouterALaFile: (pistes) => dire(`file ${pistes.length}`),
      allerALAlbum: (cle) => dire(`album ${cle}`),
      allerALArtiste: (nom) => dire(`artiste ${nom}`),
      ouvrirSurLaPiste: (p, lequel) => dire(`${lequel} ${p.titre}`),
      editer: (pistes) => dire(`editer ${pistes.length}`),
      renommer: (p) => dire(`renommer ${p.nom}`),
      supprimer: (p) => dire(`supprimer ${p.nom}`),
      exporter: async (p) => dire(`exporter ${p.nom}`),
      choisirUnePlaylist: (pistes) => dire(`choisir ${pistes.length}`),
      creerDepuis: async (nom, chemins) => dire(`creer ${nom} ${chemins.length}`),
      retirerDeLaFile: (index) => dire(`retirerFile ${index}`),
      retirerDUnePlaylist: async (contenant, chemins) =>
        dire(`retirerPlaylist ${contenant} ${chemins.join('+')}`),
      exclure: async (chemin) => dire(`exclure ${chemin}`),
    },
  };
}

/**
 * Les entrées qui appellent leur capacité UNE FOIS PAR PISTE, et pourquoi.
 *
 * `exclure` écrit dans la base à chaque appel et l'exclusion est définitive (INV-06) : les
 * lancer en série garantit qu'un échec au milieu laisse un état lisible, ce qu'un appel
 * groupé ne donnerait pas. Toute autre entrée doit appeler une fois, lot compris.
 */
const BOUCLENT = new Set(['exclure']);

describe('ce que les entrées font', () => {
  it('aucune entrée affichée ne reste muette — c’est le défaut de V1', async () => {
    const cibles = [
      { genre: 'piste' as const, pistes: [a1], contenant: 7, index: 2 },
      { genre: 'file' as const, pistes: [a1], index: 2 },
      // La sélection multiple, entrée dans les cinq listes le 2026-12-06 : un menu qui
      // annonce « Play 2 tracks » et ne branche rien est le même défaut, au pluriel.
      { genre: 'piste' as const, pistes: [a1, a2], contenant: 7, index: 2 },
    ];
    for (const cible of cibles) {
      for (const entree of entreesDuMenu(cible)) {
        const { trace, capacites } = espion();
        await actions.surDesPistes(entree.id, cible, capacites);
        // Un appel par entrée, exactement — et les entrées qui bouclent sont NOMMÉES, avec
        // leur raison. Un `toBeGreaterThanOrEqual(1)` au pluriel aurait couvert les deux
        // sens à la fois : une entrée qui appelle N fois là où une suffit est le défaut
        // qu'on vient de corriger sur « Remove from this playlist », à l'envers.
        const attendu = BOUCLENT.has(entree.id) ? cible.pistes.length : 1;
        expect(trace, `${cible.genre}/${entree.id}`).toHaveLength(attendu);
      }
    }
  });

  it('« Remove from this playlist » retire TOUT le lot, en un seul appel', async () => {
    // Le défaut de V1, celui que le menu multiple rendait invisible : l'étiquette disait
    // douze, `panels.js` n'en retirait qu'une. Ici l'étiquette et l'action comptent pareil.
    const cible = { genre: 'piste' as const, pistes: [a1, a2], contenant: 7 };
    expect(
      entreesDuMenu(cible).find((e) => e.id === 'retirerPlaylist')?.libelle,
    ).toBe('Remove 2 from this playlist');
    const { trace, capacites } = espion();
    await actions.surDesPistes('retirerPlaylist', cible, capacites);
    expect(trace).toEqual([`retirerPlaylist 7 ${a1.path}+${a2.path}`]);
  });

  it('un album et un ensemble : chaque verbe appelle quelque chose', async () => {
    const album = cibleDAlbum({ cle: 'k', nom: 'Live', pistes: [a1, a2] });
    for (const entree of entreesDuMenu(album)) {
      const { trace, capacites } = espion();
      await actions.surUnAlbum(entree.id, album, capacites);
      expect(trace, entree.id).toHaveLength(1);
    }
    const ensemble = cibleDArtiste({ nom: 'Nina', albums: [], pistes: [a1, a2] });
    for (const entree of entreesDuMenu(ensemble)) {
      const { trace, capacites } = espion();
      actions.surUnEnsemble(entree.id, ensemble, capacites);
      expect(trace, entree.id).toHaveLength(1);
    }
  });

  it('une playlist : les cinq verbes de la barre latérale', async () => {
    const p = { id: 4, nom: 'Nuit', chemins: [a1.path, a2.path], pistes: [a1, a2] };
    for (const entree of entreesDePlaylist()) {
      const { trace, capacites } = espion();
      await actions.surUnePlaylist(entree.id, p, capacites);
      expect(trace, entree.id).toHaveLength(1);
    }
  });

  it('« Create playlist from this album » nomme la playlist « artiste - album »', async () => {
    const { trace, capacites } = espion();
    const album = cibleDAlbum({ cle: 'k', nom: 'Live', pistes: [a1, a2] });
    await actions.surUnAlbum('playlistDepuisAlbum', album, capacites);
    expect(trace).toEqual(['creer Nina - Live 2']);
  });

  it('un album sans artiste tagué ne donne pas une playlist nommée « - Album »', async () => {
    const orpheline: Track = piste({ path: '/m/x.flac', album: 'Live', cle_album: 'k' });
    const { trace, capacites } = espion();
    await actions.surUnAlbum(
      'playlistDepuisAlbum',
      cibleDAlbum({ cle: 'k', nom: 'Live', pistes: [orpheline] }),
      capacites,
    );
    expect(trace).toEqual(['creer Live 1']);
  });

  it('les entrées du singulier agissent sur la première piste, et pas en silence sur douze', async () => {
    // Double garde, voulue : `menus.ts` les retire de l'affichage, et `actions-de-menu` les
    // exige au singulier. V1 n'avait ni l'une ni l'autre.
    const { trace, capacites } = espion();
    await actions.surDesPistes('album', { genre: 'piste', pistes: [a1, a2] }, capacites);
    expect(trace).toEqual(['album k']);
  });

  it('« Remove from library » exclut CHAQUE piste de la sélection', async () => {
    const { trace, capacites } = espion();
    await actions.surDesPistes('exclure', { genre: 'piste', pistes: [a1, a2] }, capacites);
    expect(trace).toEqual([`exclure ${a1.path}`, `exclure ${a2.path}`]);
  });

  it('« Go to artist » suit l’album artist quand il existe', async () => {
    const invitee = piste({ path: '/m/f.flac', artiste: 'Nina feat. Ali', album_artiste: 'Nina' });
    const { trace, capacites } = espion();
    await actions.surDesPistes('artiste', { genre: 'piste', pistes: [invitee] }, capacites);
    expect(trace).toEqual(['artiste Nina']);
  });
});
