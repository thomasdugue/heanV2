// Lire un fichier M3U, et dire honnêtement ce qu'on a retrouvé.
//
// La planche `Main` pose un bouton « Import M3U » à côté de « New playlist ». Il n'existait
// pas, et la fonction derrière n'existait pas non plus : c'est la seule chose que les planches
// demandent et que le backend ne sait pas faire du tout.
//
// **Pourquoi un `<input type="file">` et pas le sélecteur natif.** Le sélecteur de macOS
// demande `tauri-plugin-dialog` — une dépendance et une permission de plus, décision ouverte
// de Thomas (voir `ReglagesBibliotheque.svelte`). Le champ de fichier du navigateur ouvre le
// même sélecteur système sans rien ajouter, et il donne le CONTENU, qui est tout ce dont la
// lecture d'un M3U a besoin.
//
// **Ce que ça coûte, dit franchement.** Un `File` de WebView n'a pas de chemin : on reçoit
// `playlist.m3u`, jamais `/Volumes/music/playlist.m3u`. Donc une entrée RELATIVE
// (`../Miles/01.flac`) ne peut pas être résolue — il n'y a pas de dossier de référence. Les
// entrées absolues sont rapprochées au chemin exact ; les autres au nom de fichier, qui est
// une correspondance faillible et non un appariement. Le rapport dit combien d'entrées sur
// combien ont été retrouvées, et c'est à l'écran que ça se lit : une playlist de 40 titres
// qui en importe 12 sans le dire est pire que pas d'import du tout.

/** Ce qu'une lecture a donné. `trouvees` est dans l'ordre du fichier, doublons retirés. */
export interface Rapport {
  /** Les chemins de bibliothèque retenus, dans l'ordre du M3U. */
  trouvees: readonly string[];
  /** Combien d'entrées le fichier portait, commentaires exclus. */
  entrees: number;
  /** Les entrées qu'aucune piste de la bibliothèque ne porte. */
  manquantes: readonly string[];
}

/** Le nom de playlist que porte un fichier : son nom sans l'extension. */
export function nomDepuisLeFichier(nomDeFichier: string): string {
  const sansChemin = nomDeFichier.split(/[\\/]/).pop() ?? nomDeFichier;
  // Insensible à la casse : macOS ne distingue pas `Road Trip.m3u` de `Road Trip.M3u`, et
  // la seconde forme gardait son extension dans le nom de la playlist.
  const sansExtension = sansChemin.replace(/\.m3u8?$/i, '');
  return sansExtension.trim() === '' ? 'Imported playlist' : sansExtension.trim();
}

/** Les lignes qui désignent un fichier. `#EXTINF` et compagnie n'en sont pas. */
export function entreesDuM3U(texte: string): readonly string[] {
  return texte
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l !== '' && !l.startsWith('#'));
}

/** Le chemin que porte une entrée. Une URL `file://` mal échappée reste telle quelle. */
function cheminDeLEntree(entree: string): string {
  if (!entree.startsWith('file://')) return entree;
  try {
    return decodeURIComponent(entree.slice(7));
  } catch {
    return entree.slice(7);
  }
}

function nomDeFichier(chemin: string): string {
  return (chemin.split(/[\\/]/).pop() ?? chemin).toLowerCase();
}

/**
 * Rapproche les entrées d'un M3U des pistes de la bibliothèque.
 *
 * `chemins` est la liste des chemins de la bibliothèque — elle vient du dépôt, jamais d'ici
 * (INV-06). L'ordre du M3U est celui de la playlist : c'est son intérêt.
 */
export function rapprocher(texte: string, chemins: readonly string[]): Rapport {
  const parChemin = new Set(chemins);
  // Un nom de fichier peut désigner deux pistes (le même album en deux qualités, 21 % de la
  // bibliothèque de Thomas est en double). On garde la PREMIÈRE dans l'ordre du dépôt, qui
  // est déterministe : album, disque, piste, chemin.
  const parNom = new Map<string, string>();
  for (const c of chemins) {
    const n = nomDeFichier(c);
    if (!parNom.has(n)) parNom.set(n, c);
  }

  const entrees = entreesDuM3U(texte);
  const trouvees: string[] = [];
  const manquantes: string[] = [];
  const dejaVues = new Set<string>();

  for (const entree of entrees) {
    // Une entrée peut être une URL `file://` : on la ramène à un chemin avant de chercher.
    // ⚠️ `decodeURIComponent` LÈVE sur un échappement invalide (`%zz`). Non protégé, une
    // seule ligne douteuse dans un M3U de quarante titres abandonnait l'import entier sur un
    // « URI malformed » — alors que la raison d'être de ce module est l'import partiel
    // honnête. Une entrée illisible est une entrée manquante, pas un import perdu.
    const brut = cheminDeLEntree(entree);
    const exact = parChemin.has(brut) ? brut : parNom.get(nomDeFichier(brut));
    if (exact === undefined) {
      manquantes.push(entree);
      continue;
    }
    if (dejaVues.has(exact)) continue;
    dejaVues.add(exact);
    trouvees.push(exact);
  }

  return { trouvees, entrees: entrees.length, manquantes };
}

