// W005 par la racine : une commande qui attend le réseau ou le disque ne doit pas s'exécuter
// sur le fil qui porte la fenêtre.
//
// Le macro de Tauri développe une commande non-`async` en appel **direct** — le corps tourne
// sur le fil qui reçoit le message IPC, sans aucun `spawn` (`tauri-macros`, `body_blocking` ;
// la branche `async`, elle, passe par `respond_async_serialized`, qui confie la tâche au
// runtime). `scan_network_source` a été mesurée à trente-six minutes : tant qu'elle était
// synchrone, l'application entière attendait avec elle.
//
// `async` sort la commande de ce fil-là ; `hors_du_fil` l'empêche d'immobiliser un ouvrier du
// runtime asynchrone, qui n'en compte qu'un par cœur. Les deux vont ensemble, et c'est les
// deux que ce test exige — une commande `async` dont le corps bloque quand même serait le
// défaut à moitié corrigé, c'est-à-dire celui qui revient.
//
// La liste des commandes concernées est **dérivée du code**, pas écrite à la main : elle est
// faite de celles dont le corps nomme un appel qui attend — directement, ou à travers les
// fonctions privées du même fichier. Cette seconde moitié n'est pas un raffinement : quatre
// des treize commandes concernées délèguent leur travail à un `resoudre`, `paroles_de` ou
// `confirmer` voisin, et une première version de ce test, qui ne lisait que le corps de la
// commande, ne les voyait pas. Elle était verte, et aveugle là où le défaut pouvait revenir.
import { describe, expect, it } from 'vitest';
import { sources } from './_lecture';

/** Les appels qui attendent quelque chose : le réseau, le trousseau, un fichier audio. */
const ATTENTES = [
  /\bnetwork::/,
  /\.scanner\(\)/,
  /\.editer(_en_lot)?\(/,
  /\bdepuis_le_fichier\b/,
  /\bdepuis_les_octets\b/,
];

export interface Commande {
  readonly nom: string;
  readonly asynchrone: boolean;
  readonly corps: string;
  /** Rempli par `TOUTES()`, qui seul connaît les fonctions voisines du fichier. */
  readonly attend?: boolean;
}

/** Les commandes IPC d'un fichier Rust, avec leur corps. */
export function commandesDe(code: string): Commande[] {
  const out: Commande[] = [];
  for (const m of code.matchAll(/#\[tauri::command\][\s\S]*?pub (async )?fn (\w+)\s*\(/g)) {
    const corps = corpsApres(code, m.index + m[0].length);
    out.push({ nom: m[2] as string, asynchrone: m[1] !== undefined, corps });
  }
  return out;
}

/** Le corps d'une fonction, à partir d'un point situé dans sa liste d'arguments. */
function corpsApres(code: string, depuis: number): string {
  const ouvrante = code.indexOf('{', code.indexOf(')', depuis));
  if (ouvrante < 0) return '';
  let profondeur = 0;
  for (let i = ouvrante; i < code.length; i += 1) {
    if (code[i] === '{') profondeur += 1;
    else if (code[i] === '}') {
      profondeur -= 1;
      if (profondeur === 0) return code.slice(ouvrante + 1, i);
    }
  }
  return code.slice(ouvrante + 1);
}

/** Vrai si ce corps nomme au moins un appel qui attend. */
export function attendQuelqueChose(corps: string): boolean {
  return ATTENTES.some((r) => r.test(corps));
}

/** Toutes les fonctions d'un fichier, commandes comprises, avec leur corps. */
export function fonctionsDe(code: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const m of code.matchAll(/\bfn (\w+)\s*(?:<[^>]*>)?\s*\(/g)) {
    out.set(m[1] as string, corpsApres(code, m.index + m[0].length));
  }
  return out;
}

/**
 * Vrai si ce corps attend, directement ou en déléguant à une fonction du même fichier.
 *
 * La transitivité est bornée par l'ensemble déjà visité, donc deux fonctions qui s'appellent
 * l'une l'autre ne font pas tourner ce parcours sans fin.
 */
export function attendEnProfondeur(
  corps: string,
  voisines: Map<string, string>,
  vues = new Set<string>(),
): boolean {
  if (attendQuelqueChose(corps)) return true;
  for (const [nom, sien] of voisines) {
    if (vues.has(nom)) continue;
    if (!new RegExp(`\\b${nom}\\s*\\(`).test(corps)) continue;
    vues.add(nom);
    if (attendEnProfondeur(sien, voisines, vues)) return true;
  }
  return false;
}

const TOUTES = (): Commande[] =>
  sources('src-tauri/src/commands', ['.rs']).flatMap(([, c]) => {
    const voisines = fonctionsDe(c);
    return commandesDe(c).map((cmd) => ({
      ...cmd,
      attend: attendEnProfondeur(cmd.corps, voisines, new Set([cmd.nom])),
    }));
  });

describe('W005 — une commande qui attend ne bloque pas la fenêtre', () => {
  it('toute commande qui attend le réseau ou un fichier est async', () => {
    const fautes = TOUTES()
      .filter((c) => c.attend === true && !c.asynchrone)
      .map((c) => c.nom);
    expect(fautes, 'une commande sync tourne sur le fil qui porte la fenêtre').toEqual([]);
  });

  it('et elle passe son attente à hors_du_fil', () => {
    const fautes = TOUTES()
      .filter((c) => c.attend === true && !c.corps.includes('hors_du_fil'))
      .map((c) => c.nom);
    expect(fautes, 'async seul laisse l’attente sur un ouvrier du runtime').toEqual([]);
  });

  it('le détecteur voit la matière réelle du projet', () => {
    // La question qu'un détecteur doit savoir répondre par une assertion : « est-ce que je
    // reconnais quelque chose de réel ? ». Sans ces lignes, un renommage de `hors_du_fil`
    // laisserait les deux règles vertes sur un ensemble vide.
    const concernees = TOUTES().filter((c) => c.attend === true);
    expect(concernees.length, 'aucune commande reconnue : le détecteur regarde à côté')
      .toBeGreaterThan(10);
    expect(concernees.map((c) => c.nom)).toContain('scan_network_source');
    // Celles qui délèguent : elles n'ont AUCUN marqueur dans leur propre corps, et c'est
    // précisément ce que la première version de ce test ratait.
    expect(concernees.map((c) => c.nom)).toContain('cover_for_album');
    expect(concernees.map((c) => c.nom)).toContain('lyrics_for_track');
    expect(TOUTES().map((c) => c.nom)).toContain('app_version');
  });

  it('le détecteur voit une commande sync qui attend', () => {
    // L'auto-test, sur la forme exacte qu'avait `scan_network_source` avant ce passage.
    const fautif = `
      #[tauri::command]
      #[specta::specta]
      pub fn scan_network_source(source_id: String) -> Result<(), String> {
          network::scanner_une_source(&source_id).map_err(|e| echec("scan", e))
      }`;
    const [vue] = commandesDe(fautif);
    expect(vue?.asynchrone).toBe(false);
    expect(attendQuelqueChose(vue?.corps ?? '')).toBe(true);

    // Et la même faute cachée derrière une fonction voisine, qui est la forme qu'elle prend
    // réellement dans ce projet.
    const indirect = `
      #[tauri::command]
      pub fn cover_for_album(cle: String) -> Option<String> { resoudre(&cle) }
      fn resoudre(cle: &str) -> Option<String> { depuis_le_fichier(Path::new(cle)) }`;
    const [cmd] = commandesDe(indirect);
    expect(attendQuelqueChose(cmd?.corps ?? ''), 'rien dans son corps à elle').toBe(false);
    expect(attendEnProfondeur(cmd?.corps ?? '', fonctionsDe(indirect), new Set(['cover_for_album'])))
      .toBe(true);

    // Et il ne se déclenche pas sur une commande qui ne fait qu'un calcul.
    const sage = `
      #[tauri::command]
      pub fn app_version() -> String { env!("CARGO_PKG_VERSION").to_string() }`;
    expect(attendQuelqueChose(commandesDe(sage)[0]?.corps ?? '')).toBe(false);
  });
});
