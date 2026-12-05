// Ce qui a été écouté récemment : la section « Recently Played » de l'accueil, et le mélange
// « Discover », qui s'en sert à l'envers (ce qui n'y est PAS).
//
// **Pourquoi en local et pas en base.** V1 affichait un « Recently played » tiré de son
// historique de lecture, et le backend de V2 n'en a pas : rien ne mémorise ce qui a été joué.
// Deux issues possibles — une table et une commande de plus, ou un relevé côté interface. La
// seconde a été retenue pour cette passe, parce que c'est une préférence d'affichage propre à
// la machine, pas une donnée de bibliothèque : la perdre ne perd rien.
//
// Conséquence à dire franchement : **cette section-là est vide au premier lancement**, et
// elle se remplit à l'usage. « Recently Added », elle, vient de la base dès le premier scan.
//
// **Une entrée par ALBUM, et elle porte la dernière piste qu'on y a jouée** (2026-12-05).
// C'est la forme qui tient les deux lecteurs d'un seul relevé, et c'est une décision, pas un
// détail :
//
//   - La grille de l'accueil montre des PISTES — titre et artiste, comme V1 —, donc il faut
//     retenir laquelle.
//   - Mais la dédup se fait par album (INV-02 🟡) : six titres du même disque ne sont pas six
//     choses à réécouter. V1 dédupliquait en `artiste|||album` ; ici c'est la clé d'album du
//     backend, jamais recalculée (INV-01), sans quoi un album avec des invités « feat. »
//     réapparaît N fois — la faute d'INV-11.
//   - Et « Discover » veut des albums. Une entrée par album les lui rend **sans changer ce
//     que douze promet** : le plafond comptait douze albums avant, il en compte douze après.
//     C'est pour ça que la piste est portée PAR l'entrée d'album au lieu d'avoir sa propre
//     liste — deux listes plafonnées séparément auraient fait dériver la promesse de la carte
//     (`library/melanges.ts`).
//
// ⚠️ Le plafond de douze n'est donc pas qu'une borne de mémoire : il définit ce que
// « Discover » peut promettre. Voir `library/melanges.ts`.

const CLE = 'hean.ecoutes';
const COMBIEN = 12;

interface Ecoute {
  /** La clé d'album, celle du backend. Jamais recalculée ici (INV-01). */
  cle: string;
  /**
   * Le chemin de la dernière piste jouée de cet album. **Peut être vide**, et c'est voulu :
   * les entrées écrites avant le 2026-12-05 n'avaient pas ce champ. Elles comptent toujours
   * pour « Discover », et la grille les saute — elle se remplit à la prochaine écoute. Les
   * jeter aurait fait mentir la carte « outside your last 12 » le temps d'un redémarrage.
   */
  path: string;
  quand: number;
}

let recentes = $state<readonly Ecoute[]>(lire());

function lire(): readonly Ecoute[] {
  try {
    return analyserLesEcoutes(localStorage.getItem(CLE));
  } catch {
    // Un stockage illisible ou bloqué (fenêtre privée, données effacées) ne doit pas
    // empêcher l'accueil de s'afficher : il s'affiche vide, ce qui est exact.
    return [];
  }
}

/**
 * Ce que le stockage contient, interprété.
 *
 * Sortie du lecteur et exportée pour être **éprouvée** : la tolérance aux entrées de l'ancienne
 * forme est le genre de chose qu'on croit vraie jusqu'au jour où un `undefined` vide la section
 * de quelqu'un. Elle ne se prouve pas depuis un test qui ne peut pas écrire dans `localStorage`.
 */
export function analyserLesEcoutes(brut: string | null): readonly Ecoute[] {
  if (brut === null) return [];
  const lu: unknown = JSON.parse(brut);
  if (!Array.isArray(lu)) return [];
  return lu
    .filter((e): e is Partial<Ecoute> => typeof e?.cle === 'string' && typeof e?.quand === 'number')
    .map((e) => ({
      cle: e.cle as string,
      path: typeof e.path === 'string' ? e.path : '',
      quand: e.quand as number,
    }))
    .slice(0, COMBIEN);
}

/** Les clés d'album écoutées, de la plus récente à la plus ancienne. Douze au plus. */
export function albumsRecents(): readonly string[] {
  return recentes.map((e) => e.cle);
}

/**
 * Les chemins des pistes récemment jouées, la plus récente d'abord — **une par album**, parce
 * que c'est une entrée par album qui est mémorisée. C'est ce que lit la grille de l'accueil.
 */
export function pistesRecentes(): readonly string[] {
  return recentes.filter((e) => e.path !== '').map((e) => e.path);
}

/**
 * Note une écoute. Le même ALBUM remonte en tête au lieu d'apparaître deux fois, et son entrée
 * prend la piste qu'on vient de jouer : écouter trois morceaux d'un disque le laisse à une
 * seule place, celle du dernier.
 */
export function noterUneEcoute(cleAlbum: string, chemin: string): void {
  if (cleAlbum === '') return;
  const sansLui = recentes.filter((e) => e.cle !== cleAlbum);
  recentes = [{ cle: cleAlbum, path: chemin, quand: Date.now() }, ...sansLui].slice(0, COMBIEN);
  try {
    localStorage.setItem(CLE, JSON.stringify(recentes));
  } catch {
    // Même raison que ci-dessus : l'historique vit alors le temps de la session.
  }
}

/** Remet à zéro. Réservé aux tests. */
export function reinitialiserPourTest(): void {
  recentes = [];
}
