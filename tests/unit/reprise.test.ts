// « Auto-resume » : ce qui est retrouvé au lancement, et ce qui NE joue pas.
//
// La promesse est en deux moitiés, et la seconde est la plus importante : la dernière piste
// revient dans la barre, et rien ne sort des enceintes. Une application qui se met à jouer
// toute seule au lancement surprend — V1 ne le faisait pas, et ce portage non plus.
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Track } from '../../src/ipc/client';

const piste = { path: '/m/a.flac', titre: 'A', artiste: 'X', cle_album: 'x|a' } as Track;

// Le dépôt est remplacé : ce test parle de la reprise, pas de SQLite. `indexParChemin` est la
// seule chose que la reprise lui demande.
vi.mock('../../src/lib/library/repository', () => ({
  indexParChemin: () => new Map<string, Track>([[piste.path, piste]]),
}));

const { changerUnePreference, preferences } = await import('../../src/lib/etat/preferences.svelte');
const { file, remplacerLaFile } = await import('../../src/lib/etat/file.svelte');
const { reprendre, pisteReprise, noterLEcoute, reinitialiserPourTest } = await import(
  '../../src/lib/ui/coquille/reprise.svelte'
);

describe('la reprise', () => {
  beforeEach(() => {
    reinitialiserPourTest();
    remplacerLaFile([], 0, '');
    changerUnePreference('repriseAuto', false);
    changerUnePreference('derniereEcoute', null);
  });

  it('ne fait rien quand le réglage est éteint', () => {
    changerUnePreference('derniereEcoute', piste.path);
    reprendre();
    expect(file()).toEqual([]);
    expect(pisteReprise()).toBeNull();
  });

  it('remet la dernière piste en file, sans la jouer', () => {
    changerUnePreference('repriseAuto', true);
    changerUnePreference('derniereEcoute', piste.path);
    reprendre();
    // Dans la FILE : la barre la montre, ⎵ la lance. Le moteur, lui, n'a rien reçu — la
    // reprise n'importe même pas le module de lecture, donc elle ne peut pas l'appeler.
    expect(file()).toEqual([piste.path]);
    expect(pisteReprise()).toBe(piste);
  });

  it('se tait quand la piste a quitté la bibliothèque', () => {
    // Disque débranché, fichier déplacé : ce n'est pas la question que l'utilisateur se pose
    // au lancement, et un message à ce moment-là ne lui sert à rien.
    changerUnePreference('repriseAuto', true);
    changerUnePreference('derniereEcoute', '/m/partie.flac');
    reprendre();
    expect(file()).toEqual([]);
    expect(pisteReprise()).toBeNull();
  });

  it('retient ce qui joue, et n’écrit que sur un changement', () => {
    noterLEcoute(piste.path);
    expect(preferences().derniereEcoute).toBe(piste.path);
    // Un arrêt n'effface pas la mémoire : c'est ce qu'on veut retrouver au prochain lancement.
    noterLEcoute('');
    expect(preferences().derniereEcoute).toBe(piste.path);
  });

  it('rend la barre au moteur dès que quelque chose joue', () => {
    changerUnePreference('repriseAuto', true);
    changerUnePreference('derniereEcoute', piste.path);
    reprendre();
    expect(pisteReprise()).toBe(piste);
    // Le moteur joue : la barre lit l'état réel, la piste retenue n'a plus à la suppléer —
    // sans quoi elle resterait affichée par-dessus ce qui joue vraiment.
    noterLEcoute('/m/autre.flac');
    expect(pisteReprise()).toBeNull();
  });
});
