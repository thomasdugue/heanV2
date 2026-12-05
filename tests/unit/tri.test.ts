// Le rail alphabétique : son casier, et l'ordre de la liste qu'il parcourt.
//
// Les trois défauts ci-dessous ont été trouvés en EXÉCUTANT le module pendant la relecture du
// 2026-12-03, pas en le lisant. Aucun détecteur ne les voyait, et chacun ne se serait
// manifesté qu'à l'écran — un casier inatteignable, un rail désordonné.
import { describe, expect, it } from 'vitest';
import { cleDeTri, initiale, initiales } from '../../src/lib/ui/tri';

describe('initiale', () => {
  it('ne rend jamais un casier de deux lettres', () => {
    // `'ß'.toUpperCase()` rend « SS » et `'ﬁ'` rend « FI » : avec un `/[A-Z]/` NON ancré, les
    // deux passaient, et le rail affichait un casier où aucun autre nom ne tombe.
    expect(initiale('ßeta')).toBe('#');
    expect(initiale('ﬁoretti')).toBe('#');
  });

  it('range sous `#` ce qui ne commence pas par une lettre', () => {
    expect(initiale('1999')).toBe('#');
    expect(initiale('')).toBe('#');
  });

  it('replie une capitale accentuée sur sa lettre de base', () => {
    // Une table explicite, pas `normalize()` : INV-01 ne fait aucune exception, et les deux
    // formes Unicode de « É » doivent tomber dans le même casier.
    expect(initiale('Édith Piaf')).toBe('E');
    expect(initiale('Édith Piaf')).toBe('E');
  });
});

describe('cleDeTri', () => {
  it("retire l'article initial, apostrophe comprise", () => {
    // L'espace après l'apostrophe était EXIGÉ : `l'` était donc inatteignable, et
    // « L'Impératrice » restait sous L au lieu de I.
    expect(cleDeTri("L'Impératrice")).toBe('Impératrice');
    expect(cleDeTri('The Beatles')).toBe('Beatles');
    expect(cleDeTri('Les Rita Mitsouko')).toBe('Rita Mitsouko');
  });

  it("ne coupe pas un mot qui commence comme un article", () => {
    expect(cleDeTri('Last Train')).toBe('Last Train');
    expect(cleDeTri('Anna')).toBe('Anna');
  });
});

describe('le rail et la liste', () => {
  it("rend des lettres croissantes sur une liste triée par la même clé", () => {
    // LE défaut que ce module existe pour empêcher : tant que les vues triaient sur le nom
    // brut pendant que le rail retirait l'article, le rail sortait désordonné —
    // « A E L N Q R B Z », le B après le R — sans que rien ne rougisse.
    const noms = ['The Beatles', 'Air', 'Zazie', "L'Impératrice", 'Édith Piaf', 'Queen'];
    const triees = [...noms].sort((a, b) => cleDeTri(a).localeCompare(cleDeTri(b)));
    const lettres = initiales(triees);
    expect(lettres).toEqual([...lettres].sort());
  });
});
