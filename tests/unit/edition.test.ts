// L'ENREGISTREMENT d'une édition de métadonnées. Trois chemins, et ce qu'ils écrivent.
//
// Pourquoi ce test est l'un des rares à mériter sa place ici (ADR 0017, le harnais est gelé) :
// **chaque écriture réécrit un fichier audio**, parfois sur un partage SMB. Un champ envoyé
// pour rien n'est pas une seconde perdue, c'est un fichier de l'utilisateur réécrit sans
// raison ; et une édition en lot qui prendrait le chemin du singulier écrirait N fois au lieu
// d'une. C'est la famille du défaut W006, et elle touche aux données.

import { describe, expect, it } from 'vitest';
import { enregistrerLEdition, neDemandeRien } from '../../src/lib/ui/edition';
import type { Depot } from '../../src/lib/library/repository';
import type { Edition } from '../../src/ipc/client';
import { piste } from '../ux/_faux-backend';

const RIEN: Edition = { titre: null, artiste: null, album: null, annee: null, piste: null, genre: null };

const a = piste({ path: '/m/a.flac' });
const b = piste({ path: '/m/b.flac' });

/** Un dépôt qui n'écrit nulle part et note tout. Seules deux de ses méthodes sont appelées. */
function faux(): { trace: string[]; depot: Depot } {
  const trace: string[] = [];
  const depot = {
    editer: async (chemin: string, e: Edition) => {
      trace.push(`editer ${chemin} ${JSON.stringify(e)}`);
    },
    editerEnLot: async (chemins: readonly string[], e: Edition) => {
      trace.push(`lot ${chemins.join(',')} ${JSON.stringify(e)}`);
    },
  } as Pick<Depot, 'editer' | 'editerEnLot'> as Depot;
  return { trace, depot };
}

describe('enregistrerLEdition', () => {
  it('une édition qui ne demande rien n’écrit rien', async () => {
    expect(neDemandeRien(RIEN)).toBe(true);
    const { trace, depot } = faux();
    await enregistrerLEdition(depot, [a], RIEN, false);
    expect(trace).toEqual([]);
  });

  it('une piste passe par `editer`', async () => {
    const { trace, depot } = faux();
    await enregistrerLEdition(depot, [a], { ...RIEN, genre: 'Jazz' }, false);
    expect(trace).toHaveLength(1);
    expect(trace[0]).toContain('editer /m/a.flac');
    expect(trace[0]).toContain('"genre":"Jazz"');
  });

  it('un lot passe par `editerEnLot` — UNE écriture, pas deux', async () => {
    const { trace, depot } = faux();
    await enregistrerLEdition(depot, [a, b], { ...RIEN, album: 'Live' }, false);
    expect(trace).toEqual(['lot /m/a.flac,/m/b.flac ' + JSON.stringify({ ...RIEN, album: 'Live' })]);
  });

  it('numéroter donne 1, 2, 3… dans l’ordre reçu, qui est l’ordre affiché', async () => {
    const { trace, depot } = faux();
    await enregistrerLEdition(depot, [a, b], RIEN, true);
    expect(trace).toHaveLength(2);
    expect(trace[0]).toContain('"piste":1');
    expect(trace[1]).toContain('"piste":2');
  });

  it('numéroter écrit même quand aucun autre champ ne change', async () => {
    // `neDemandeRien` est vraie ici : la numérotation ne doit pas tomber dans ce garde-fou,
    // sinon la case « Auto-number tracks » ne ferait rien du tout.
    const { trace, depot } = faux();
    await enregistrerLEdition(depot, [a], RIEN, true);
    expect(trace).toHaveLength(1);
  });

  it('numéroter emporte les autres champs avec lui', async () => {
    const { trace, depot } = faux();
    await enregistrerLEdition(depot, [a, b], { ...RIEN, artiste: 'Nina' }, true);
    expect(trace[0]).toContain('"artiste":"Nina"');
    expect(trace[1]).toContain('"artiste":"Nina"');
  });
});
