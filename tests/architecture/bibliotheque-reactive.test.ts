// La bibliothèque doit être RÉACTIVE, et ce test le prouve sur le code émis.
//
// Le défaut qu'il épingle a coûté l'écran d'accueil. `bibliotheque` était un objet gelé
// exporté d'un `.ts` ordinaire : un `$derived` qui ne lisait que lui n'avait **aucune
// dépendance**, donc Svelte le calculait une fois au montage — sur une bibliothèque encore
// vide, puisque `depot.charger()` répond plus tard — et ne le recalculait plus jamais. Rien
// n'échouait, rien ne s'affichait : l'accueil, les compteurs, la recherche, les mélanges et
// les rails A–Z ne se remplissaient qu'après avoir navigué ailleurs puis être revenu, ce qui
// recréait le composant. Trouvé en relecture, vérifié à la compilation.
//
// Pourquoi lire le code émis plutôt que l'exécuter : en environnement `node`, le plugin
// Svelte compile les modules `.svelte.ts` en mode **serveur**, où `$state` redevient une
// variable ordinaire et où il n'y a pas de signal à observer. Le même module compilé en mode
// client porte `$.state` / `$.get` / `$.set`. Un test d'exécution mesurerait donc la version
// qui ne tourne jamais dans l'application ; la compilation, elle, dit la vérité sur celle
// qui tourne. C'est la différence entre affirmer et mesurer.
import { compileModule } from 'svelte/compiler';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { lire } from './_lecture';

const ETAT = 'src/lib/library/etat.svelte.ts';

/**
 * Un module `.svelte.ts` compilé comme il l'est dans l'application : les types retirés
 * d'abord (c'est Vite qui le fait, et `compileModule` ne lit que du JavaScript), puis les
 * runes traduites en mode client.
 */
function emis(source: string, fichier = ETAT): string {
  const js = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext },
  }).outputText;
  return compileModule(js, { generate: 'client', filename: fichier }).js.code;
}

/** Le corps d'une fonction exportée, dans le code émis. */
export function corpsDe(code: string, nom: string): string {
  const depart = code.indexOf(`export function ${nom}(`);
  if (depart < 0) throw new Error(`${nom} n’est pas exportée par le code émis`);
  const ouvrante = code.indexOf('{', depart);
  let profondeur = 0;
  for (let i = ouvrante; i < code.length; i += 1) {
    if (code[i] === '{') profondeur += 1;
    else if (code[i] === '}') {
      profondeur -= 1;
      if (profondeur === 0) return code.slice(ouvrante + 1, i);
    }
  }
  throw new Error(`corps de ${nom} non terminé`);
}

describe('la bibliothèque est réactive', () => {
  it('les deux accesseurs lisent un signal', () => {
    // `$.get(...)` est la lecture d'un signal dans le code émis par Svelte. Sans elle, le
    // `$derived` appelant n'a aucune dépendance et ne se recalcule jamais : c'est le défaut,
    // mot pour mot. Les accesseurs étant le SEUL chemin vers les pistes, ces deux lignes
    // couvrent toutes les vues d'un coup.
    const code = emis(lire(ETAT));
    for (const nom of ['toutesLesPistes', 'indexParChemin']) {
      expect(corpsDe(code, nom), `${nom} doit lire le compteur de versions`).toContain('$.get(');
    }
  });

  it('les trois mutateurs écrivent ce signal', () => {
    // Un accesseur qui s'abonne à un signal que personne n'incrémente serait réactif sur le
    // papier et mort à l'usage — l'autre moitié du même défaut.
    const code = emis(lire(ETAT));
    for (const nom of ['remplacerLesPistes', 'majDesPistes', 'oublierLaPiste']) {
      expect(corpsDe(code, nom), `${nom} doit incrémenter le compteur de versions`).toContain(
        '$.set(',
      );
    }
  });

  it('« chargée ? » est un signal aussi', () => {
    // L'écran de bienvenue et le bloc d'indexation lisent `estChargee()` dans un `$derived`.
    expect(corpsDe(emis(lire(ETAT)), 'estChargee')).toContain('$.get(');
  });

  it('le détecteur voit un accesseur non réactif', () => {
    // L'auto-test, sur la forme exacte qu'avait le défaut : l'objet gelé lu directement,
    // sans un signal à l'horizon. Une règle qu'on n'a jamais vue refuser quelque chose ne
    // garantit rien.
    const fautif = emis(
      [
        'const bibliotheque = Object.freeze({ pistes: [] as string[] });',
        'export function toutesLesPistes(): readonly string[] { return bibliotheque.pistes; }',
      ].join('\n'),
      'faux.svelte.ts',
    );
    expect(corpsDe(fautif, 'toutesLesPistes')).not.toContain('$.get(');
  });
});
