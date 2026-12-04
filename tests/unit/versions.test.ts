// La comparaison de versions. Le seul test qui compte vraiment est le neuvième/dixième :
// c'est celui qu'une comparaison de chaînes rate, et il rate en silence.
import { describe, expect, it } from 'vitest';

import { plusRecente } from '../../src/lib/ui/versions';

describe('plusRecente', () => {
  it('voit une version supérieure', () => {
    expect(plusRecente('0.2.1', '0.2.0')).toBe(true);
    expect(plusRecente('1.0.0', '0.9.9')).toBe(true);
    expect(plusRecente('0.2.0', '0.2.1')).toBe(false);
  });

  it('ne se trompe pas au passage de la neuvième à la dixième', () => {
    // `'0.10.0' < '0.9.0'` en lexicographie : la faute que ce fichier existe pour éviter.
    expect(plusRecente('0.10.0', '0.9.0')).toBe(true);
    expect(plusRecente('0.9.0', '0.10.0')).toBe(false);
  });

  it('tient la même version pour non plus récente', () => {
    expect(plusRecente('0.2.0', '0.2.0')).toBe(false);
    // Un morceau absent vaut zéro.
    expect(plusRecente('0.2', '0.2.0')).toBe(false);
    expect(plusRecente('0.2.0', '0.2')).toBe(false);
  });

  it('accepte le « v » des étiquettes GitHub', () => {
    expect(plusRecente('v0.3.0', '0.2.0')).toBe(true);
  });

  it('place une prépublication avant sa version finale', () => {
    expect(plusRecente('0.2.0', '0.2.0-beta.1')).toBe(true);
    // Sans cette règle, une bêta serait proposée à qui a déjà la version finale.
    expect(plusRecente('0.2.0-beta.1', '0.2.0')).toBe(false);
    expect(plusRecente('0.2.0-beta.2', '0.2.0-beta.1')).toBe(true);
    expect(plusRecente('0.2.0-beta.1', '0.2.0-alpha.9')).toBe(true);
    // Moins de morceaux = antérieur.
    expect(plusRecente('0.2.0-beta.1', '0.2.0-beta')).toBe(true);
  });

  it('voit toute publication comme plus récente que la version de développement', () => {
    // heanV2 est en 0.0.0 et n'a jamais été publié : c'est le cas de tous les jours.
    expect(plusRecente('0.1.0', '0.0.0')).toBe(true);
    expect(plusRecente('0.0.1-beta.1', '0.0.0')).toBe(true);
  });

  it('ne rend pas tout faux sur un numéro qui n’en est pas un', () => {
    // Un NaN propagé rendrait TOUTE comparaison fausse, donc muette.
    expect(plusRecente('0.2.x', '0.1.0')).toBe(true);
    expect(plusRecente('', '0.1.0')).toBe(false);
  });
});
