// La file des pochettes : ce qui part, dans quel ordre, et ce qui n'attend pas l'autre.
//
// **Pourquoi ce test existe.** Le 2026-12-03, la file était UNE file bornée à quatre. Sondée
// avec quatre lectures distantes qui ne répondent pas, la cinquième demande — purement
// locale — ne partait jamais : elle attendait un jeton tenu par un NAS muet. La fenêtre
// répondait (c'est W005, et il tient), mais la grille des albums du disque restait grise
// pendant que le réseau cherchait. 91 % de la bibliothèque de Thomas étant distante, la file
// était distante presque tout le temps.
//
// Ce qui est éprouvé ici est donc l'INDÉPENDANCE des deux files, pas leur vitesse : on
// mesure quels appels sont partis, jamais en combien de temps.
import { beforeEach, describe, expect, it, vi } from 'vitest';

/** Les clés dont l'appel IPC est réellement parti, dans l'ordre. */
const partis: string[] = [];
/** De quoi laisser une lecture en vol aussi longtemps qu'on veut : un NAS muet. */
const muettes: ((v: string | null) => void)[] = [];

vi.mock('../../src/ipc/client', () => ({
  coverForAlbum: (cle: string) => {
    partis.push(cle);
    return new Promise<string | null>((r) => muettes.push(r));
  },
  coverForTrack: (chemin: string) => {
    partis.push(chemin);
    return new Promise<string | null>((r) => muettes.push(r));
  },
  // La vraie, recopiée ici volontairement : c'est le marqueur du distant, et le mock doit
  // dire la même chose que le module qu'il remplace, sinon le test choisit la file.
  estDistant: (chemin: string) => chemin.startsWith('smb://'),
  urlDeFichier: (chemin: string) => `asset://${chemin}`,
}));

const { pochetteDAlbum, pochetteDePiste, reinitialiserPourTest } = await import(
  '../../src/lib/library/pochettes'
);

/** Laisse partir les microtâches : une demande traverse `await jeton()` avant d'appeler. */
const souffler = (): Promise<void> => new Promise((suite) => setTimeout(suite, 0));

beforeEach(() => {
  reinitialiserPourTest();
  partis.length = 0;
  muettes.length = 0;
});

describe('la file des pochettes', () => {
  it('une pochette locale ne fait pas la queue derrière un NAS muet', async () => {
    // Quatre albums distants saturent la file distante, et ne répondent jamais.
    for (const n of ['n1', 'n2', 'n3', 'n4']) void pochetteDAlbum(n, [`smb://src/${n}/a.flac`]);
    await souffler();
    expect(partis, 'les quatre distantes sont parties').toEqual(['n1', 'n2', 'n3', 'n4']);

    // Le cinquième album est sur le disque. Il ne partage rien avec les quatre autres.
    void pochetteDAlbum('local', ['/Users/t/Music/a.flac']);
    await souffler();
    expect(partis, 'la locale part malgré les quatre distantes en vol').toContain('local');

    // Et une piste locale non plus — c'est l'autre porte d'entrée de la file.
    void pochetteDePiste('/Users/t/Music/b.flac');
    await souffler();
    expect(partis).toContain('/Users/t/Music/b.flac');
  });

  it('une cinquième pochette DISTANTE attend son tour', async () => {
    // L'autre moitié : la borne de quatre existe pour le mutex de `libsmbclient`, donc elle
    // doit tenir. Sans cette moitié, « les files sont indépendantes » passerait aussi avec
    // une file distante déplafonnée, qui est le défaut que la borne ferme.
    for (const n of ['n1', 'n2', 'n3', 'n4', 'n5']) void pochetteDAlbum(n, [`smb://src/${n}/a.flac`]);
    await souffler();
    expect(partis, 'quatre au plus, en vol, sur le réseau').toEqual(['n1', 'n2', 'n3', 'n4']);

    // Dès qu'une répond, la cinquième part.
    muettes.shift()?.('/cache/n1.jpg');
    await souffler();
    expect(partis).toContain('n5');
  });

  it('un album mixte compte comme distant', async () => {
    // Un album dont UNE piste est sur le NAS peut faire une lecture distante : la décision
    // se prend sur les candidats, et le doute va dans la file distante. L'inverse — un album
    // mixte dans la file locale — rendrait la borne du mutex contournable.
    for (const n of ['n1', 'n2', 'n3', 'n4']) void pochetteDAlbum(n, [`smb://src/${n}/a.flac`]);
    await souffler();
    void pochetteDAlbum('mixte', ['/Users/t/Music/a.flac', 'smb://src/x/b.flac']);
    await souffler();
    expect(partis, 'le mixte attend un jeton distant').not.toContain('mixte');
  });
});
