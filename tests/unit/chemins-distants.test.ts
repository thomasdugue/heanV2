// Les chemins du navigateur de partage : descendre, remonter, retenir.
//
// Trois expressions régulières d'une ligne, donc exactement le genre de code qu'on relit
// sans le voir. Ce qui est éprouvé ici, ce sont les bords : la racine, la barre finale, et le
// chemin qu'on enregistrera pour des années de scans.
import { describe, expect, it } from 'vitest';

import {
  cheminRetenu,
  descendre,
  remonterDe,
} from '../../src/lib/ui/coquille/chemins-distants';

describe('les chemins distants', () => {
  it('descend sans jamais produire de double barre', () => {
    expect(descendre('/', 'LOSSLESS')).toBe('/LOSSLESS');
    expect(descendre('/LOSSLESS', 'complete')).toBe('/LOSSLESS/complete');
    expect(descendre('/LOSSLESS/', 'complete')).toBe('/LOSSLESS/complete');
  });

  it('remonte d’un cran, et s’arrête à la racine', () => {
    expect(remonterDe('/LOSSLESS/complete')).toBe('/LOSSLESS');
    // Le cas qui compte : sans le repli, remonter depuis le premier niveau rendait la chaîne
    // vide, et un chemin vide n'est pas la racine.
    expect(remonterDe('/LOSSLESS')).toBe('/');
    expect(remonterDe('/')).toBe('/');
  });

  it('retient le dossier sélectionné, ou celui où l’on est', () => {
    expect(cheminRetenu('/LOSSLESS', null)).toBe('/LOSSLESS');
    expect(cheminRetenu('/LOSSLESS', 'complete')).toBe('/LOSSLESS/complete');
    expect(cheminRetenu('/', 'LOSSLESS')).toBe('/LOSSLESS');
  });
});
