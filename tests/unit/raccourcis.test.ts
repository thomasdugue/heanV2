// Les raccourcis clavier : la table, la forme canonique, la réassignation.
//
// Ce qui est testé n'est PAS « la touche déclenche l'action » — l'écouteur appelle le moteur,
// et un moteur simulé ne prouverait rien. Ce qui est testé est ce qui peut se casser en
// silence : deux actions sur une même touche, une combinaison écrite dans deux ordres
// différents, et un défaut figé par un enregistrement.
import { beforeEach, describe, expect, it } from 'vitest';

import { changerUnePreference, preferences } from '../../src/lib/etat/preferences.svelte';
import {
  ACTIONS,
  combinaison,
  dejaPrise,
  ecrireLaTouche,
  raccourciDe,
  raccourcis,
  reinitialiserLesRaccourcis,
  changerLeRaccourci,
} from '../../src/lib/ui/raccourcis.svelte';

/** Un événement clavier réduit à ce que `combinaison` lit. */
function frappe(code: string, mods: Partial<Record<'meta' | 'ctrl' | 'alt' | 'shift', boolean>> = {}): KeyboardEvent {
  return {
    code,
    metaKey: mods.meta === true,
    ctrlKey: mods.ctrl === true,
    altKey: mods.alt === true,
    shiftKey: mods.shift === true,
  } as KeyboardEvent;
}

describe('les raccourcis', () => {
  beforeEach(() => {
    changerUnePreference('raccourcis', {});
  });

  it('porte les treize actions de V1', () => {
    // V1 en avait quatorze ; la quatorzième (Échap) est volontairement absente, parce qu'en V2
    // chaque surface fermable écoute Échap elle-même. Voir l'en-tête du module.
    expect(ACTIONS).toHaveLength(13);
    expect(new Set(ACTIONS.map((a) => a.id)).size, 'aucun identifiant en double').toBe(13);
    expect(new Set(ACTIONS.map((a) => a.defaut)).size, 'aucun défaut en double').toBe(13);
  });

  it('écrit une combinaison dans un ordre FIXE', () => {
    // Sans ordre fixe, `Meta+Shift+KeyS` et `Shift+Meta+KeyS` seraient deux raccourcis
    // différents pour la même frappe — donc une touche qui ne répond qu'une fois sur deux.
    expect(combinaison(frappe('KeyS', { shift: true, meta: true }))).toBe('Meta+Shift+KeyS');
    expect(combinaison(frappe('KeyS', { meta: true, shift: true }))).toBe('Meta+Shift+KeyS');
    expect(combinaison(frappe('Space'))).toBe('Space');
  });

  it('retire la combinaison à qui la tenait', () => {
    // Deux actions sur une même touche donnent une touche qui en déclenche deux, ou une seule
    // au hasard de l'ordre de la table. C'est ce que cette règle empêche.
    const aleatoire = ACTIONS.find((a) => a.id === 'aleatoire');
    const muet = ACTIONS.find((a) => a.id === 'muet');
    expect(aleatoire && muet).toBeTruthy();
    if (!aleatoire || !muet) return;

    expect(raccourciDe(aleatoire)).toBe('KeyS');
    changerLeRaccourci('muet', 'KeyS');
    expect(raccourciDe(muet)).toBe('KeyS');
    expect(raccourciDe(aleatoire), 'l’ancienne propriétaire n’a plus de touche').toBe('');
    expect(dejaPrise('KeyS', 'muet'), 'et plus personne d’autre ne la revendique').toBeUndefined();
  });

  it('n’enregistre que les écarts, jamais la table entière', () => {
    // Écrite en entier, elle figerait les défauts du jour de l'enregistrement : changer un
    // défaut dans le code n'aurait plus aucun effet chez les gens. Règle de V1, et elle est juste.
    changerLeRaccourci('muet', 'KeyN');
    expect(Object.keys(preferences().raccourcis)).toEqual(['muet']);
    // Remettre le défaut RETIRE l'écart, au lieu de l'enregistrer comme un choix.
    changerLeRaccourci('muet', 'KeyM');
    expect(preferences().raccourcis.muet).toBeUndefined();
  });

  it('remet les défauts', () => {
    changerLeRaccourci('muet', 'KeyN');
    reinitialiserLesRaccourcis();
    expect(preferences().raccourcis).toEqual({});
    expect(raccourcis().every((r) => !r.change)).toBe(true);
  });

  it('écrit les touches avec les glyphes de macOS', () => {
    expect(ecrireLaTouche('Meta+ArrowRight')).toBe('⌘→');
    expect(ecrireLaTouche('Shift+ArrowUp')).toBe('⇧↑');
    expect(ecrireLaTouche('Meta+Comma')).toBe('⌘,');
    expect(ecrireLaTouche('KeyS')).toBe('S');
    // Une action sans touche se lit comme telle, au lieu d'un bouton vide.
    expect(ecrireLaTouche('')).toBe('—');
  });
});
