// Ce que l'écran « Add a network source » dit quand ça rate.
//
// Un message d'erreur est une fonctionnalité : celui-ci a coûté une soirée le 2026-11-25,
// puis une autre le 2026-12-05, les deux fois en laissant croire à un mot de passe refusé.
// C'est donc la phrase elle-même qu'on éprouve, et pas seulement le fait qu'il y en ait une.
import { describe, expect, it } from 'vitest';

import { dire, titrer, type Origine } from '../../src/lib/ui/coquille/dits-source-reseau';

const TOUTES: readonly Origine[] = ['recherche', 'injoignable', 'connexion', 'partage', 'ajout'];

describe('ce que dit la source réseau', () => {
  it('a une cause ET un geste pour chaque origine', () => {
    // Une cause sans geste laisse devant un constat : c'est ce que « Connection failed »
    // faisait, et toute la table existe pour l'éviter.
    for (const origine of TOUTES) {
      const dit = dire(origine, 'dugstation.local');
      expect(dit.cause.length, `cause de ${origine}`).toBeGreaterThan(0);
      expect(dit.geste.length, `geste de ${origine}`).toBeGreaterThan(0);
    }
  });

  it('ne parle JAMAIS du mot de passe quand personne n’a répondu', () => {
    // La régression du 2026-12-05, dans sa forme exacte : l'adresse ne routait plus, rien
    // n'était parti, et l'écran demandait de vérifier les identifiants.
    const dit = dire('injoignable', '2a01:e0a:ee5:5ab0:200:3ff:fecb:8de3');
    expect(dit.cause).toContain('2a01:e0a:ee5:5ab0:200:3ff:fecb:8de3');
    expect(dit.cause.toLowerCase()).not.toContain('password');
    expect(dit.geste).toContain('Nothing was sent');
  });

  it('ne renvoie plus vers l’adresse quand la machine a répondu', () => {
    // L'inverse du test précédent : arrivé là, l'adresse est forcément bonne — elle vient
    // d'être vérifiée. Y renvoyer ferait chercher au mauvais endroit.
    const dit = dire('connexion', 'dugstation.local');
    expect(dit.cause).toContain('dugstation.local');
    expect(dit.geste.toLowerCase()).not.toContain('address');
  });

  it('nomme la machine, ou dit « that device » faute de nom', () => {
    expect(dire('connexion', '').cause).toContain('That device');
    expect(dire('injoignable', '').cause).toContain('that address');
  });

  it('titre la fenêtre selon l’étape, et nomme la machine avant le mot de passe', () => {
    expect(titrer('identifiants', 'dugstation.local')).toBe('Sign in to dugstation.local');
    expect(titrer('nom', 'dugstation.local')).toBe('Confirm this source');
    expect(titrer('machines', '')).toBe('Add a network source');
    expect(titrer('parcours', 'dugstation.local')).toBe('Add a network source');
  });
});
