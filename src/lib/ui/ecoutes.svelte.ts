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
// ⚠️ Le plafond de douze n'est pas qu'une borne de mémoire : il définit ce que « Discover »
// peut promettre. Voir `library/melanges.ts`.

const CLE = 'hean.ecoutes';
const COMBIEN = 12;

interface Ecoute {
  /** La clé d'album, celle du backend. Jamais recalculée ici (INV-01). */
  cle: string;
  quand: number;
}

let recentes = $state<readonly Ecoute[]>(lire());

function lire(): readonly Ecoute[] {
  try {
    const brut = localStorage.getItem(CLE);
    if (brut === null) return [];
    const lu: unknown = JSON.parse(brut);
    if (!Array.isArray(lu)) return [];
    return lu
      .filter((e): e is Ecoute => typeof e?.cle === 'string' && typeof e?.quand === 'number')
      .slice(0, COMBIEN);
  } catch {
    // Un stockage illisible ou bloqué (fenêtre privée, données effacées) ne doit pas
    // empêcher l'accueil de s'afficher : il s'affiche vide, ce qui est exact.
    return [];
  }
}

/** Les clés d'album écoutées, de la plus récente à la plus ancienne. */
export function albumsRecents(): readonly string[] {
  return recentes.map((e) => e.cle);
}

/** Note une écoute. Le même album remonte en tête au lieu d'apparaître deux fois. */
export function noterUneEcoute(cleAlbum: string): void {
  if (cleAlbum === '') return;
  const sansLui = recentes.filter((e) => e.cle !== cleAlbum);
  recentes = [{ cle: cleAlbum, quand: Date.now() }, ...sansLui].slice(0, COMBIEN);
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
