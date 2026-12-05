// Comparer deux numéros de version. C'est tout ce que fait ce fichier.
//
// **Pourquoi ici et non dans le Rust.** La commande rend ce que GitHub a publié ; décider si
// c'est « plus récent que moi » demande de connaître sa propre version, et le frontend la
// connaît déjà (`appVersion`). Un `semver` npm pour trois lignes serait une dépendance de plus
// à auditer dans une application qui en a deux.
//
// **Pourquoi pas une comparaison de chaînes.** `'0.10.0' < '0.9.0'` est vrai en lexicographie
// et faux en version : c'est la faute classique, et elle rend muet exactement au moment où
// elle compte — au passage de la neuvième à la dixième publication.
//
// Les règles sont celles de semver, réduites à ce dont Hean se sert : trois nombres, puis une
// prépublication facultative (`0.2.0-beta.1`). Une prépublication est ANTÉRIEURE à la version
// de même numéro : `0.2.0-beta.1` vient avant `0.2.0`, sans quoi une bêta serait proposée à
// qui a déjà la version finale.

interface Analysee {
  nombres: number[];
  /** Les morceaux après le `-`, vides pour une version finale. */
  pre: string[];
}

function analyser(brut: string): Analysee {
  const propre = brut.trim().replace(/^v/, '');
  const [tete = '', queue = ''] = propre.split('-', 2);
  return {
    // `Number.NaN` ramené à 0 : un morceau qui n'est pas un nombre (`0.2.x`) ne doit pas
    // propager un NaN, qui rendrait TOUTE comparaison fausse — donc silencieuse.
    nombres: tete.split('.').map((n) => (Number.isFinite(Number(n)) ? Number(n) : 0)),
    pre: queue === '' ? [] : queue.split('.'),
  };
}

/** -1, 0 ou 1, au sens de semver réduit. */
function comparerLesMorceaux(a: string, b: string): number {
  const na = Number(a);
  const nb = Number(b);
  const deuxNombres = Number.isFinite(na) && Number.isFinite(nb);
  if (deuxNombres) return na === nb ? 0 : na < nb ? -1 : 1;
  // `beta` contre `rc` : l'ordre alphabétique, qui est ce que semver prescrit et qui place
  // `alpha` avant `beta` avant `rc` par chance autant que par convention.
  return a === b ? 0 : a < b ? -1 : 1;
}

/** Vrai si `candidate` est strictement postérieure à `courante`. */
export function plusRecente(candidate: string, courante: string): boolean {
  const c = analyser(candidate);
  const m = analyser(courante);

  const taille = Math.max(c.nombres.length, m.nombres.length);
  for (let i = 0; i < taille; i += 1) {
    // Un morceau absent vaut 0 : `0.2` et `0.2.0` sont la même version.
    const a = c.nombres[i] ?? 0;
    const b = m.nombres[i] ?? 0;
    if (a !== b) return a > b;
  }

  // Même numéro : la version finale gagne sur sa prépublication.
  if (c.pre.length === 0 && m.pre.length > 0) return true;
  if (c.pre.length > 0 && m.pre.length === 0) return false;

  for (let i = 0; i < Math.max(c.pre.length, m.pre.length); i += 1) {
    const a = c.pre[i];
    const b = m.pre[i];
    // Moins de morceaux = antérieur : `beta` vient avant `beta.1`.
    if (a === undefined) return false;
    if (b === undefined) return true;
    const ordre = comparerLesMorceaux(a, b);
    if (ordre !== 0) return ordre > 0;
  }

  return false;
}
