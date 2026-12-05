// Le parcours du premier lancement, et ses sept pannes.
//
// **C'est pour ça que le parcours est un module et non un composant.** Les sept états d'échec
// de l'écart 15 et de l'écart 19 ne se vérifient autrement qu'avec un NAS qu'on éteint au bon
// moment : un mot de passe faux, un partage sans droits, un serveur qui s'endort pendant le
// scan. Ici, un faux backend les produit tous en quelques lignes, et ce qui est éprouvé est
// exactement ce que l'écran lira — `panne()`, `dit()`, et l'état où le parcours retombe.
//
// Ce qu'ils NE prouvent pas : que l'écran les affiche. Ça se regarde, et c'est dans
// `docs/PROTOCOLE-PREMIER-LANCEMENT.md`.
import { describe, expect, it } from 'vitest';
import {
  creerLeParcours,
  dit,
  etape,
  type Panne,
  type ServicesBienvenue,
} from '../../src/lib/ui/coquille/bienvenue.svelte';
import type {
  Appareil,
  EntreeDistante,
  RapportDeScan,
  SourceReseau_Serialize as SourceReseau,
} from '../../src/ipc/bindings';

const RIEN: RapportDeScan = { ajoutees: 0, modifiees: 0, disparues: 0, illisibles: 0 };

const MACHINE: Appareil = { nom: 'dugstation', hote: 'dugstation.local', adresse: '192.168.1.42' };

function source(id: string, chemin: string): SourceReseau {
  return {
    id,
    nom: 'dugstation',
    hote: '192.168.1.42',
    partage: 'Music',
    chemin_distant: chemin,
    utilisateur: 'thomas',
    domaine: null,
    invite: false,
    active: true,
  };
}

function dossier(nom: string): EntreeDistante {
  return { nom, dossier: true };
}

/** Un backend complaisant, dont chaque test casse une seule promesse. */
function services(sur: Partial<ServicesBienvenue> = {}): ServicesBienvenue {
  return {
    chercherDesMachines: async () => [MACHINE],
    seConnecter: async () => ['Music', 'Photos'],
    lireUnDossier: async () => [dossier('FLAC 24-bit')],
    fermerLaSession: async () => {},
    enregistrerLaSource: async (_n, _h, _p, chemin) => [source('s-1', chemin)],
    scanner: async () => ({ ...RIEN, ajoutees: 3116 }),
    ...sur,
  };
}

/** Mène le parcours jusqu'à l'écran du dossier, sur un partage ouvert. */
async function jusquAuDossier(s: ServicesBienvenue = services()) {
  const p = creerLeParcours(s);
  await p.chercher();
  p.choisirLaMachine('192.168.1.42');
  await p.connecter(false);
  await p.ouvrirLePartage('Music');
  return p;
}

describe('les sept pannes du premier lancement', () => {
  it('la recherche qui échoue n’est pas la recherche qui ne trouve rien', async () => {
    const casse = creerLeParcours(
      services({
        chercherDesMachines: () => {
          throw new Error('local network denied');
        },
      }),
    );
    await casse.chercher();
    expect(casse.panne()).toBe('reseau-muet');
    expect(casse.brut()).toContain('local network denied');

    const vide = creerLeParcours(services({ chercherDesMachines: async () => [] }));
    await vide.chercher();
    expect(vide.panne()).toBe('personne');
    // Pas d'erreur brute : rien n'a échoué, personne n'a répondu.
    expect(vide.brut()).toBeNull();
  });

  it('une connexion refusée nomme la machine et reste sur l’écran', async () => {
    const p = creerLeParcours(
      services({
        seConnecter: () => {
          throw new Error('bad file descriptor');
        },
      }),
    );
    await p.chercher();
    p.choisirLaMachine('192.168.1.42');
    await p.connecter(false);
    expect(p.panne()).toBe('connexion');
    expect(p.ecran()).toBe('connexion');
    expect(p.dit()?.cause).toContain('192.168.1.42');
  });

  it('une machine sans partage est une panne, et non une liste vide', async () => {
    const p = creerLeParcours(services({ seConnecter: async () => [] }));
    await p.chercher();
    p.choisirLaMachine('192.168.1.42');
    await p.connecter(true);
    expect(p.panne()).toBe('sans-partage');
    expect(p.ecran()).toBe('dossier');
  });

  it('un partage qui refuse sa liste vide les entrées et le dit', async () => {
    const p = await jusquAuDossier(
      services({
        lireUnDossier: () => {
          throw new Error('permission denied');
        },
      }),
    );
    expect(p.panne()).toBe('partage-refuse');
    expect(p.entrees()).toEqual([]);
  });

  it('un enregistrement qui échoue ne lance pas d’indexation', async () => {
    const p = await jusquAuDossier(
      services({
        enregistrerLaSource: () => {
          throw new Error('disque plein');
        },
      }),
    );
    await p.enregistrerPuisIndexer();
    expect(p.panne()).toBe('enregistrement');
    // L'écran NE passe pas à l'indexation : il n'y a rien à indexer.
    expect(p.ecran()).toBe('dossier');
  });

  it('un scan interrompu laisse la source enregistrée — c’est ce qui rend son geste vrai', async () => {
    const p = await jusquAuDossier(
      services({
        scanner: () => {
          throw new Error('Connection timed out (os error 60)');
        },
      }),
    );
    await p.enregistrerPuisIndexer();
    expect(p.panne()).toBe('scan-interrompu');
    expect(p.ecran()).toBe('indexation');
    // Le geste promet « the source itself is saved ». Il faut que ce soit vrai.
    expect(p.sources().map((s) => s.id)).toEqual(['s-1']);
  });

  it('les sept pannes ont sept textes différents', () => {
    const toutes: Panne[] = [
      'reseau-muet',
      'personne',
      'connexion',
      'sans-partage',
      'partage-refuse',
      'enregistrement',
      'scan-interrompu',
    ];
    const causes = new Set(toutes.map((p) => dit(p, 'nas.local').cause));
    const gestes = new Set(toutes.map((p) => dit(p, 'nas.local').geste));
    expect(causes.size).toBe(7);
    expect(gestes.size).toBe(7);
    // Aucune ne dit « Connection failed » : c'est ce que le système de design interdit.
    for (const c of causes) expect(c).not.toMatch(/^Connection failed/);
  });

  it('une panne sans machine connue ne parle pas d’une machine anonyme', () => {
    expect(dit('connexion', '').cause).toBe('That device did not accept this connection.');
  });
});

describe('le parcours', () => {
  it('va de la machine à la bibliothèque', async () => {
    const p = await jusquAuDossier();
    expect(p.ecran()).toBe('dossier');
    await p.enregistrerPuisIndexer();
    expect(p.panne()).toBeNull();
    expect(p.ecran()).toBe('fin');
    expect(p.rapport()?.ajoutees).toBe(3116);
  });

  it('retrouve SA source par ses champs, et non à la fin de la liste', async () => {
    // `confirm_network_source` rend TOUTES les sources, dans un ordre que rien ne promet.
    const p = await jusquAuDossier(
      services({
        enregistrerLaSource: async (_n, _h, _p, chemin) => [
          // La voisine est PREMIÈRE, et c'est le point du test : prendre la première ou la
          // dernière de la liste scannerait la mauvaise source — 36 min, mesurées le
          // 2026-11-25 sur 3 116 pistes, sur un partage que personne n'a demandé.
          source('s-voisine', '/Autre'),
          source('s-1', chemin),
        ],
        scanner: async (id) => {
          expect(id).toBe('s-1');
          return { ...RIEN, ajoutees: 12 };
        },
      }),
    );
    await p.enregistrerPuisIndexer();
    expect(p.rapport()?.ajoutees).toBe(12);
  });

  it('refuse d’indexer une source absente de la liste rendue', async () => {
    const p = await jusquAuDossier(services({ enregistrerLaSource: async () => [] }));
    await p.enregistrerPuisIndexer();
    // Pas d'écran d'indexation sans fin : la panne nomme l'enregistrement.
    expect(p.panne()).toBe('enregistrement');
    expect(p.ecran()).toBe('dossier');
  });

  it('distingue où l’on est de ce qui sera ajouté (écart 17)', async () => {
    const p = await jusquAuDossier();
    expect(p.chemin()).toBe('/');
    expect(p.cheminChoisi()).toBe('/');
    p.choisir('FLAC 24-bit');
    expect(p.chemin()).toBe('/');
    expect(p.cheminChoisi()).toBe('/FLAC 24-bit');
    // Re-cliquer déselectionne : c'est le geste de V1.
    p.choisir('FLAC 24-bit');
    expect(p.cheminChoisi()).toBe('/');
  });

  it('nomme la destination du retour (écart 18)', async () => {
    const p = await jusquAuDossier();
    expect(p.retour()).toBe('All shares');
    await p.entrerDans('FLAC 24-bit');
    expect(p.chemin()).toBe('/FLAC 24-bit');
    expect(p.retour()).toBe('Back to Music');
    await p.entrerDans('Jazz');
    expect(p.retour()).toBe('Back to FLAC 24-bit');
    await p.remonter();
    expect(p.chemin()).toBe('/FLAC 24-bit');
  });

  it('n’a pas de retour hors d’un partage', () => {
    expect(creerLeParcours(services()).retour()).toBeNull();
  });

  it('remonter depuis la racine revient à la liste des partages, sans relire', async () => {
    let lectures = 0;
    const p = await jusquAuDossier(
      services({
        lireUnDossier: async () => {
          lectures += 1;
          return [dossier('FLAC 24-bit')];
        },
      }),
    );
    expect(lectures).toBe(1);
    await p.remonter();
    expect(p.partage()).toBe('');
    // Rien à lire : la liste des partages est déjà en main.
    expect(lectures).toBe(1);
  });

  it('les trois traits avancent, et s’éteignent après la troisième question', () => {
    expect(etape('choix')).toBe(1);
    expect(etape('machines')).toBe(2);
    expect(etape('connexion')).toBe(2);
    expect(etape('dossier')).toBe(3);
    expect(etape('indexation')).toBe(0);
    expect(etape('fin')).toBe(0);
  });

  it('le mot de passe quitte l’écran dès que la connexion a réussi', async () => {
    const p = creerLeParcours(services());
    await p.chercher();
    p.choisirLaMachine('192.168.1.42');
    p.direLUtilisateur('thomas');
    p.direLeMotDePasse('hunter2');
    await p.connecter(false);
    expect(p.motDePasse()).toBe('');
  });

  it('une connexion invité n’envoie ni nom ni mot de passe', async () => {
    let vu: readonly unknown[] = [];
    const p = creerLeParcours(
      services({
        seConnecter: async (hote, utilisateur, motDePasse, invite) => {
          vu = [hote, utilisateur, motDePasse, invite];
          return ['Music'];
        },
      }),
    );
    await p.chercher();
    p.choisirLaMachine('192.168.1.42');
    p.direLUtilisateur('thomas');
    p.direLeMotDePasse('hunter2');
    await p.connecter(true);
    expect(vu).toEqual(['192.168.1.42', '', '', true]);
  });
});
