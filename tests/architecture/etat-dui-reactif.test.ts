// INV-32 — un état d'UI partagé qui pilote un affichage doit lire un signal.
//
// `$state(new Set())` et `$state(new Map())` ne sont PAS réactifs. Interdits, donc.
//
// **Le défaut, mesuré le 2026-12-06** : la sélection de pistes s'écrivait
// `const choisies = $state(new Set<string>())`. Ça compile, ça s'exécute, la sélection est
// juste — et aucune ligne ne se repeint. `proxy()` rend intact tout objet dont le prototype
// n'est ni `Object.prototype` ni `Array.prototype`
// (`node_modules/svelte/src/internal/client/proxy.js:51-54`), donc un `Set` ressort tel
// quel : `estSelectionnee()` ne lisait aucune source, et le `class:selectionnee` de la ligne
// n'était jamais réévalué. **Rien n'échouait.** C'est la famille de l'accueil noir et muet
// (`bibliotheque-reactive.test.ts`) et le mode de défaut d'INV-30 : une fonction qui a l'air
// présente et ne l'est pas se signale moins qu'une panne franche. Relevé par
// `invariant-guardian` le jour où la sélection est entrée dans les cinq listes — 18 tests
// unitaires et 3 d'architecture étaient verts.
//
// **Ce que ce test prouve, et ce qu'il ne prouve pas.** Il interdit la FORME qui empêche le
// repaint ; il ne prouve pas que le repaint a lieu. Cette preuve-là n'est pas à notre portée
// ici et il faut le dire : la réactivité de `SvelteSet` vit DANS `svelte/reactivity`, pas
// dans notre code émis — `has()` y lit une source par clé (`svelte/src/reactivity/set.js:141`,
// lu le 2026-12-06), `add`, `delete` et `clear` l'incrémentent. Le corps compilé de
// `estSelectionnee` ne contient donc aucun `$.get(` même quand tout est correct, et une
// assertion qui en exigerait un échouerait sur du code juste — essayée, retirée. Et exécuter
// la réactivité est hors d'atteinte : en environnement `node`, `svelte` résout vers sa
// version serveur, où il n'y a aucun signal (`vitest.config.ts` le dit). Reste la forme, qui
// est exactement la faute, et l'œil, qui est dans le protocole.
import { describe, expect, it } from 'vitest';
import { lire, sansCommentaires, sources } from './_lecture';

const SELECTION = 'src/lib/etat/selection.svelte.ts';

/**
 * Les constructeurs que `$state()` ne rend pas réactifs, et leur remplaçant.
 *
 * La liste est celle de `proxy()` lue à l'envers : tout ce dont le prototype n'est ni celui
 * d'un objet littéral ni celui d'un tableau. `svelte/reactivity` en fournit quatre versions
 * réactives — c'est du Svelte, donc aucune dépendance npm nouvelle et aucun ADR à écrire.
 */
const FAUX_REACTIFS: readonly { quoi: RegExp; mettre: string }[] = [
  { quoi: /\$state(?:\.raw)?\(\s*new Set\b/, mettre: 'SvelteSet' },
  { quoi: /\$state(?:\.raw)?\(\s*new Map\b/, mettre: 'SvelteMap' },
  { quoi: /\$state(?:\.raw)?\(\s*new Date\b/, mettre: 'SvelteDate' },
  { quoi: /\$state(?:\.raw)?\(\s*new URL\b/, mettre: 'SvelteURL' },
];

/** Ce qu'un fichier enveloppe dans `$state()` sans le rendre réactif. Vide = en règle. */
export function fauxReactifs(code: string): string[] {
  const propre = sansCommentaires(code);
  return FAUX_REACTIFS.filter(({ quoi }) => quoi.test(propre)).map(
    ({ quoi, mettre }) => `${quoi.source} → ${mettre}`,
  );
}

describe('l’état d’UI est réactif', () => {
  // Tout le frontend, et non la seule liste des modules d'état : la faute est une faute où
  // qu'elle soit écrite, et un composant peut tenir son propre `$state`. C'est la leçon de
  // `check-sizes.sh` — on mesure tout, et les exceptions s'écrivent.
  const frontend = sources('src', ['.ts', '.svelte']);

  it('aucun `$state(new Set/Map/Date/URL)` : `proxy()` les rend intacts', () => {
    const fautifs = frontend
      .map(([chemin, code]) => [chemin, fauxReactifs(code)] as const)
      .filter(([, mauvais]) => mauvais.length > 0)
      .map(([chemin, mauvais]) => `${chemin} : ${mauvais.join(', ')}`);
    expect(fautifs).toEqual([]);
  });

  it('et la sélection, qui a payé la règle, passe bien par `SvelteSet`', () => {
    // La contrepartie de l'interdit : sans elle, remplacer le `SvelteSet` par un `Set`
    // ordinaire — non enveloppé, donc invisible au détecteur ci-dessus — remettrait le
    // défaut en place en passant au vert.
    const code = sansCommentaires(lire(SELECTION));
    expect(code, 'la sélection pilote cinq listes : elle doit être un signal').toMatch(
      /new SvelteSet\b/,
    );
    expect(code).toMatch(/from 'svelte\/reactivity'/);
    expect(code, 'et pas un Set ordinaire à côté').not.toMatch(/=\s*new Set\b/);
  });

  it('le détecteur voit la faute, et ne crie pas sur la forme correcte', () => {
    // La forme exacte qu'avait la sélection, et celle qui l'a remplacée.
    expect(fauxReactifs('const choisies = $state(new Set<string>());')).toHaveLength(1);
    expect(fauxReactifs('const vus = $state( new Map());')).toHaveLength(1);
    expect(fauxReactifs('const t = $state.raw(new Date());')).toHaveLength(1);
    expect(fauxReactifs('const choisies = new SvelteSet<string>();')).toEqual([]);
    expect(fauxReactifs('let n = $state(0);')).toEqual([]);
    expect(fauxReactifs('const p = $state({ a: 1 });')).toEqual([]);
    // Et il ne se laisse pas satisfaire par un commentaire d'archéologie — la façon dont
    // cette faute sera racontée dans chaque fichier qui l'a portée, celui-ci compris.
    expect(fauxReactifs('// avant : $state(new Set<string>())\nconst c = new SvelteSet();')).toEqual(
      [],
    );
  });
});
