// Les gestes d'une ligne de piste, et la sélection sur laquelle ils portent.
//
// Ce qui est éprouvé ici est le MÉCANISME partagé par les cinq listes de l'app, pas une vue :
// `ui/lignes` ne touche au monde extérieur que par le médiateur des gestes, qui est injecté,
// et par la sélection, qui est un module. Les deux sont remplaçables, donc le clic, le clic
// droit et le `mousedown` se jouent ici sans navigateur.
//
// Ce qu'ils NE prouvent pas : que les cinq vues branchent bien ces fonctions. C'est le travail
// d'un test de forme — `tests/architecture/listes-de-pistes.test.ts` — parce qu'une vue qui
// oublie le branchement laisserait ces tests verts, et c'est exactement la faute que la
// sélection de V1 a payée : elle vivait dans UNE liste, et les trois autres l'ignoraient.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// `saisir` arme un glissement sur la fenêtre : ici on ne veut que ce qu'il REÇOIT — le lot.
// Le geste lui-même est éprouvé de bout en bout par V005 (`tests/ux/interface.test.ts`).
const saisies: unknown[][] = [];
vi.mock('../../src/lib/ui/glisser.svelte', () => ({
  saisir: (pistes: readonly unknown[]) => saisies.push([...pistes]),
}));

const { auClicDeLigne, auClicDelegue, auMenuDeLigne, auMenuDelegue, auPresseDeLigne, lotDe } =
  await import('../../src/lib/ui/lignes');
const { brancherLesGestes, debrancherPourTest } = await import('../../src/lib/ui/gestes');
const { cliquer, selection, viderLaSelection } = await import('../../src/lib/etat/selection.svelte');
const { aller, reinitialiserPourTest, revenir } = await import('../../src/lib/etat/vue.svelte');
const { piste } = await import('../ux/_faux-backend');
type CibleDeMenu = Parameters<
  Parameters<typeof brancherLesGestes>[0]['ouvrirLeMenu']
>[0];

const UNE = piste({ path: '/m/1.flac', titre: 'One' });
const DEUX = piste({ path: '/m/2.flac', titre: 'Two' });
const TROIS = piste({ path: '/m/3.flac', titre: 'Three' });
const TOUTES = [UNE, DEUX, TROIS];
const LISTE = { pistes: TOUTES, origine: 'Album' };

/** Ce que le médiateur a reçu. Une absence compte autant qu'un appel : d'où les tableaux. */
let joue: { pistes: readonly unknown[]; index: number; origine: string }[] = [];
let file: unknown[][] = [];
let favoris: string[] = [];
let menus: CibleDeMenu[] = [];

beforeEach(() => {
  joue = [];
  file = [];
  favoris = [];
  menus = [];
  saisies.length = 0;
  viderLaSelection();
  brancherLesGestes({
    jouer: (pistes, index, origine) => joue.push({ pistes, index, origine }),
    ajouterALaFile: (pistes) => file.push([...pistes]),
    basculerFavori: (chemin) => favoris.push(chemin),
    ouvrirLeMenu: (cible) => menus.push(cible),
    ouvrirLesInfos: () => undefined,
    ajouterAUnePlaylist: () => undefined,
  });
});

afterEach(() => {
  debrancherPourTest();
  viderLaSelection();
});

/** Un `MouseEvent` réduit à ce que ces fonctions lui demandent. */
function clic(opts: Partial<MouseEvent> = {}): MouseEvent {
  return {
    button: 0,
    detail: 1,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    preventDefault: () => undefined,
    ...opts,
  } as MouseEvent;
}

const chemins = (pistes: readonly unknown[]): string[] => pistes.map((p) => (p as { path: string }).path);

describe('lignes — le lot sur lequel un geste porte', () => {
  it('une piste hors de la sélection : elle seule', () => {
    cliquer(UNE.path, chemins(TOUTES), { commande: false, majuscule: false });
    expect(chemins(lotDe(TROIS, TOUTES))).toEqual(['/m/3.flac']);
  });

  it('une piste DANS la sélection : toute la sélection, dans l’ordre affiché', () => {
    cliquer(TROIS.path, chemins(TOUTES), { commande: false, majuscule: false });
    cliquer(UNE.path, chemins(TOUTES), { commande: true, majuscule: false });
    // Cliquée en dernier, mais rendue en premier : c'est l'ordre de la liste qui décide, et
    // c'est ce qui compte pour un ajout à une playlist.
    expect(chemins(lotDe(UNE, TOUTES))).toEqual(['/m/1.flac', '/m/3.flac']);
  });
});

describe('lignes — le clic', () => {
  it('un clic simple ne garde qu’une piste', () => {
    auClicDeLigne('jouer', 0, clic(), LISTE);
    auClicDeLigne('jouer', 2, clic(), LISTE);
    expect([...selection()]).toEqual(['/m/3.flac']);
  });

  it('Cmd+clic ajoute, puis retire', () => {
    auClicDeLigne('jouer', 0, clic(), LISTE);
    auClicDeLigne('jouer', 2, clic({ metaKey: true }), LISTE);
    expect([...selection()].sort()).toEqual(['/m/1.flac', '/m/3.flac']);
    auClicDeLigne('jouer', 2, clic({ metaKey: true }), LISTE);
    expect([...selection()]).toEqual(['/m/1.flac']);
  });

  it('Shift+clic prend la plage de l’ordre AFFICHÉ', () => {
    // La liste est à l'envers de la bibliothèque : une plage calculée sur autre chose que ce
    // qu'on voit prendrait les mauvaises pistes.
    const envers = { pistes: [TROIS, DEUX, UNE], origine: 'Album' };
    auClicDeLigne('jouer', 0, clic(), envers);
    auClicDeLigne('jouer', 1, clic({ shiftKey: true }), envers);
    expect([...selection()].sort()).toEqual(['/m/2.flac', '/m/3.flac']);
  });

  it('un clic ne joue rien ; un double-clic joue la LISTE depuis la ligne', () => {
    auClicDeLigne('jouer', 0, clic(), LISTE);
    auClicDeLigne('jouer', 2, clic({ metaKey: true }), LISTE);
    expect(joue).toEqual([]);
    auClicDeLigne('jouer', 2, clic({ detail: 2 }), LISTE);
    // Trois pistes étaient sélectionnées : la lecture part quand même de la liste entière,
    // sinon un double-clic jouerait un bout de liste que personne n'a demandé.
    expect(joue).toHaveLength(1);
    expect(joue[0]?.index).toBe(2);
    expect(chemins(joue[0]?.pistes ?? [])).toEqual(['/m/1.flac', '/m/2.flac', '/m/3.flac']);
    expect(joue[0]?.origine).toBe('Album');
  });
});

describe('lignes — les boutons de la ligne', () => {
  beforeEach(() => {
    auClicDeLigne('jouer', 0, clic(), LISTE);
    auClicDeLigne('jouer', 1, clic({ metaKey: true }), LISTE);
  });

  it('le cœur et le « + » ne portent QUE sur leur ligne, sélection ou pas', () => {
    auClicDeLigne('favori', 1, clic(), LISTE);
    auClicDeLigne('file', 1, clic(), LISTE);
    expect(favoris).toEqual(['/m/2.flac']);
    expect(file.map(chemins)).toEqual([['/m/2.flac']]);
  });

  it('le menu de la ligne, lui, porte sur le lot', () => {
    auClicDeLigne('menu', 1, clic(), LISTE);
    expect(menus).toHaveLength(1);
    const cible = menus[0];
    expect(cible?.genre).toBe('piste');
    expect(chemins(cible?.pistes ?? [])).toEqual(['/m/1.flac', '/m/2.flac']);
  });

  it('« Remove » rend la main à la vue, qui seule sait d’où retirer', () => {
    const retires: string[] = [];
    auClicDeLigne('retirer', 1, clic(), { ...LISTE, retirer: (c) => retires.push(c) });
    expect(retires).toEqual(['/m/2.flac']);
  });

  it('le contenant suit : c’est lui qui met « Remove from this playlist » au menu', () => {
    auClicDeLigne('menu', 0, clic(), { ...LISTE, contenant: 7 });
    expect(menus[0]).toMatchObject({ contenant: 7 });
  });
});

describe('lignes — le clic droit', () => {
  it('coupe le menu natif et ouvre le menu de piste sur le lot', () => {
    let coupe = 0;
    auClicDeLigne('jouer', 0, clic(), LISTE);
    auClicDeLigne('jouer', 2, clic({ metaKey: true }), LISTE);
    auMenuDeLigne(2, clic({ preventDefault: () => (coupe += 1) }), LISTE);
    expect(coupe).toBe(1);
    expect(chemins(menus[0]?.pistes ?? [])).toEqual(['/m/1.flac', '/m/3.flac']);
  });

  it('sur un index qui n’existe plus, rien ne s’ouvre', () => {
    // Le cas réel : la liste a rétréci entre le rendu et le clic — un scan qui retire une
    // piste, un filtre qui se resserre. L'absence de ligne sous le curseur, elle, est
    // éprouvée plus bas sur `auMenuDelegue`.
    auMenuDeLigne(9, clic(), LISTE);
    expect(menus).toEqual([]);
  });
});

describe('lignes — le glissement', () => {
  it('emporte le lot, pas la seule piste pressée', () => {
    auClicDeLigne('jouer', 0, clic(), LISTE);
    auClicDeLigne('jouer', 1, clic({ metaKey: true }), LISTE);
    auPresseDeLigne(1, clic(), LISTE);
    expect(saisies.map(chemins)).toEqual([['/m/1.flac', '/m/2.flac']]);
  });
});

describe('lignes — la délégation des listes rendues à la main', () => {
  /** Une cible de clic qui répond à `closest` comme le ferait le DOM. */
  function cible(index: number | null, action: string | null): EventTarget {
    return {
      closest: (sel: string) => {
        if (sel === '[data-action]') return action === null ? null : { dataset: { action } };
        if (sel === '[data-index]') return index === null ? null : { dataset: { index: String(index) } };
        return null;
      },
    } as unknown as EventTarget;
  }

  it('lit l’action et l’index de la ligne, puis délègue', () => {
    auClicDelegue(clic({ target: cible(1, 'favori') }), LISTE);
    expect(favoris).toEqual(['/m/2.flac']);
  });

  it('un clic à côté des lignes ne fait rien', () => {
    auClicDelegue(clic({ target: cible(null, null) }), LISTE);
    auMenuDelegue(clic({ target: cible(null, null) }), LISTE);
    expect(favoris).toEqual([]);
    expect(menus).toEqual([]);
  });

  it('le clic droit délégué ouvre le menu de la ligne visée', () => {
    auMenuDelegue(clic({ target: cible(2, null) }), LISTE);
    expect(chemins(menus[0]?.pistes ?? [])).toEqual(['/m/3.flac']);
  });
});

describe('lignes — quitter une vue', () => {
  it('abandonne la sélection, à l’aller comme au retour', () => {
    auClicDeLigne('jouer', 0, clic(), LISTE);
    expect(selection().size).toBe(1);
    aller({ nom: 'albums' });
    // Sans ça, une sélection faite dans un album suivrait sur la page suivante et un geste
    // y porterait sur des pistes que personne ne voit plus.
    expect(selection().size).toBe(0);

    auClicDeLigne('jouer', 1, clic(), LISTE);
    revenir();
    expect(selection().size).toBe(0);
  });

  it('revenir sans historique ne vide rien : on n’a pas changé d’écran', () => {
    // La porte prévue pour ça, et non soixante `revenir()` : la pile est un état de module,
    // donc partagée par les tests de ce fichier, et un `describe` réordonné demain ne doit
    // pas changer le sens de celui-ci.
    reinitialiserPourTest();
    auClicDeLigne('jouer', 0, clic(), LISTE);
    revenir();
    expect(selection().size).toBe(1);
  });
});
