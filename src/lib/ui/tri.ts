// Les initiales d'une liste, pour le rail alphabétique des planches `Albums` et `Artists`.
//
// **Une seule définition de « l'initiale de ce nom ».** Deux vues emploient le rail ; deux
// implémentations finiraient par diverger sur le cas qui compte — « Édith Piaf » et « The
// Beatles » — et le rail cesserait d'amener là où il dit.

/** Les articles qu'on saute, parce qu'une bibliothèque rangée aux T n'est pas rangée.
 *  ⚠️ L'espace est OPTIONNEL après l'apostrophe : exigé, il rendait `l'` inatteignable et
 *  « L'Impératrice » restait sous L au lieu de I. Mesuré en relecture. */
const ARTICLES = /^(the|a|an|le|la|les|l')(?:\s+|(?<=')\s*)/i;

/**
 * Les lettres accentuées, rangées sous leur lettre de base.
 *
 * ⚠️ **Une table explicite et PAS `normalize()`.** Un détecteur d'architecture refuse toute
 * normalisation Unicode hors du Rust (INV-01), et il a raison de ne faire aucune exception :
 * V1 avait `normalizeKey()` écrite à plusieurs endroits, et deux formats de clé ont fini par
 * coexister. Une règle à exceptions est une règle qu'on contourne. Ce qu'on fait ici n'est
 * d'ailleurs pas une normalisation de chaîne : c'est le choix d'un CASIER de rail pour un
 * caractère, et la table se lit — on voit tout de suite que « Ø » va sous O.
 */
const CASIERS: Record<string, string> = {
  À: 'A', Á: 'A', Â: 'A', Ã: 'A', Ä: 'A', Å: 'A', Æ: 'A',
  Ç: 'C', È: 'E', É: 'E', Ê: 'E', Ë: 'E',
  Ì: 'I', Í: 'I', Î: 'I', Ï: 'I',
  Ñ: 'N', Ò: 'O', Ó: 'O', Ô: 'O', Õ: 'O', Ö: 'O', Ø: 'O', Œ: 'O',
  Ù: 'U', Ú: 'U', Û: 'U', Ü: 'U', Ý: 'Y', Ÿ: 'Y',
  Š: 'S', Ž: 'Z', Ð: 'D', Þ: 'T',
};

/**
 * Le nom tel qu'il se RANGE : sans son article initial.
 *
 * ⚠️ Le casier du rail et l'ordre de la liste qu'il parcourt doivent venir d'ici tous les
 * deux. Tant que les vues triaient sur le nom brut pendant que le rail retirait l'article,
 * le rail sortait désordonné sans que rien ne rougisse — mesuré : « Air, Édith Piaf,
 * L'Impératrice, Nirvana, Queen, Radiohead, The Beatles, Zazie » donnait le rail
 * « A E L N Q R B Z », le B après le R.
 */
export function cleDeTri(nom: string): string {
  return nom.trim().replace(ARTICLES, '');
}

/**
 * L'initiale d'un nom : majuscule, accent ramené à sa lettre de base, article initial ignoré.
 * Tout ce qui ne commence pas par une lettre va sous `#` — un album nommé « 1999 » existe.
 */
export function initiale(nom: string): string {
  const c = cleDeTri(nom).charAt(0).toUpperCase();
  const base = CASIERS[c] ?? c;
  // ⚠️ L'ancre compte. `'ß'.toUpperCase()` rend DEUX caractères — `'SS'` — et `'ﬁ'` rend
  // `'FI'` : un test non ancré les acceptait, et le rail fabriquait un casier « SS » où
  // aucun autre nom ne tombe, qu'aucun clic n'atteignait. Relevé en relecture, en exécutant.
  return /^[A-Z]$/.test(base) ? base : '#';
}

/** Les initiales présentes, dans l'ordre de la liste, sans doublon. */
export function initiales(noms: readonly string[]): string[] {
  const vues = new Set<string>();
  const out: string[] = [];
  for (const n of noms) {
    const i = initiale(n);
    if (vues.has(i)) continue;
    vues.add(i);
    out.push(i);
  }
  return out;
}
