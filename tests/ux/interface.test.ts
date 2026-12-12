// Comportements de l'interface : listes, pages artiste, sidebar, mosaïques.
//
// **Ce que ces tests peuvent prouver, et ce qu'ils ne peuvent pas.** Ils tournent en Node,
// sans DOM : rien n'est rendu. Deux formes coexistent donc, et la frontière est écrite pour
// qu'on ne la franchisse pas par confort.
//
//   - Une règle sortie dans un `.ts` pur se vérifie VRAIMENT : on l'appelle. C'est le cas de
//     la mosaïque (W002, W003), dont le calcul vit dans `src/lib/ui/mosaique.ts` exprès.
//   - Une règle qui vit dans du CSS ne s'observe qu'à l'écran. Elle est alors vérifiée sur la
//     FORME du code — la même forme que `une-seule-source-de-pistes` emploie pour l'ordre de
//     la reprise. C'est plus faible, et c'est dit : ça prouve que la déclaration est écrite,
//     pas qu'elle produit l'effet voulu. Ce qui le prouverait est la régression visuelle, qui
//     est gelée (ADR 0017).
//
// Deux comportements restent **à porter** ici, et chacun pour une raison nommée, pas par
// oubli. V001 reste dans `home.test.ts`, où il est né.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { aPorter } from './_contrat';
import { piste } from './_faux-backend';
import { albumsDeLaMosaique, casesDeLaMosaique } from '../../src/lib/ui/mosaique';
import {
  cibleVisee,
  glissement,
  reinitialiserPourTest,
  saisir,
  viser,
} from '../../src/lib/ui/glisser.svelte';
import type { Track } from '../../src/ipc/client';

const RACINE = resolve(import.meta.dirname, '../..');
const lire = (p: string): string => readFileSync(join(RACINE, p), 'utf8');

/** Les pistes d'une playlist, indexées comme l'état de la bibliothèque les indexe. */
function parChemin(pistes: readonly Track[]): Map<string, Track> {
  return new Map(pistes.map((p) => [p.path, p]));
}

/**
 * Un monde juste assez grand pour que le glissement s'y déroule : la fenêtre qui porte les
 * écouteurs, et la classe posée sur le corps du document. Ce sont les deux SEULES choses que
 * `glisser.svelte.ts` demande à l'extérieur — c'est pourquoi il est éprouvable sans DOM.
 */
function fausseSouris(): {
  evenement: (x: number, y: number, cible?: unknown) => MouseEvent;
  bouger: (x: number, y: number) => void;
  lacher: () => void;
  defaire: () => void;
  defauts: () => number;
} {
  const ecouteurs = new Map<string, ((e: MouseEvent) => void)[]>();
  const avant = { window: globalThis.window, document: globalThis.document };
  let defauts = 0;
  // Un vrai `MouseEvent` porte TOUJOURS `preventDefault` et `target`. Les omettre faisait de
  // ce double un événement que le code de production ne rencontre jamais : le jour où
  // `saisir()` a eu besoin des deux, le test est tombé sur le double, pas sur le geste.
  const evenement = (x: number, y: number, cible: unknown = null): MouseEvent =>
    ({
      button: 0,
      clientX: x,
      clientY: y,
      target: cible,
      preventDefault: () => {
        defauts += 1;
      },
    }) as unknown as MouseEvent;
  const emettre = (nom: string, e: MouseEvent): void => {
    // Le retrait d'un écouteur REMPLACE le tableau stocké au lieu de le modifier : itérer sur
    // celui qu'on tient reste donc sûr, même quand `mouseup` se retire lui-même en passant.
    for (const fn of ecouteurs.get(nom) ?? []) fn(e);
  };
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      addEventListener: (nom: string, fn: (e: MouseEvent) => void) => {
        ecouteurs.set(nom, [...(ecouteurs.get(nom) ?? []), fn]);
      },
      removeEventListener: (nom: string, fn: (e: MouseEvent) => void) => {
        ecouteurs.set(nom, (ecouteurs.get(nom) ?? []).filter((x) => x !== fn));
      },
    },
  });
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { body: { classList: { add: () => undefined, remove: () => undefined } } },
  });
  return {
    evenement,
    defauts: () => defauts,
    bouger: (x, y) => emettre('mousemove', evenement(x, y)),
    lacher: () => emettre('mouseup', evenement(0, 0)),
    defaire: () => {
      Object.defineProperty(globalThis, 'window', { configurable: true, value: avant.window });
      Object.defineProperty(globalThis, 'document', { configurable: true, value: avant.document });
    },
  };
}

describe('interface', () => {
  it('V002 — Recently Played : 3 colonnes ≥ 768 px, 2 entre 480 et 768, 1 en dessous, max 6 items', () => {
    // **Ce comportement se lit maintenant dans DEUX fichiers**, depuis que la grille a son
    // composant (2026-12-05, `Accueil.svelte` était à 400/400 lignes). La frontière suit celle
    // du code et non l'inverse : l'accueil décide COMBIEN d'éléments entrent, la grille dit
    // comment ils se rangent. Chercher les deux moitiés dans le même fichier aurait fait
    // passer ce test sur du vide le jour de l'extraction — c'est le mode de défaut d'un test
    // de forme, et il est vérifié par injection (voir `home.test.ts`).
    const accueil = lire('src/lib/ui/vues/Accueil.svelte');
    const grille = lire('src/lib/ui/composants/GrilleReprise.svelte');

    // Le plafond de six est du code, donc il se lit : c'est la partie dure de ce
    // comportement, et la seule qui ne dépende pas d'un rendu. Ancré sur `joues`, sinon
    // n'importe quel autre `.slice(0, 6)` de l'accueil le rendrait vrai sans la tenir.
    expect(accueil, 'la reprise est plafonnée à six éléments').toMatch(
      /const joues = \$derived\([\s\S]{0,300}\.slice\(0,\s*6\)/,
    );

    // Les trois paliers, dans l'ordre décroissant où le CSS les applique. La classe s'appelle
    // `.grille` depuis l'intégration des planches (2026-12-02), qui a rendu son nom à la
    // section : la planche `Main` l'appelle « Recently Played », pas « Jump back in ».
    expect(grille).toMatch(/\.grille\s*\{[^}]*repeat\(3,/);
    expect(grille).toMatch(/max-width:\s*768px[\s\S]{0,200}repeat\(2,/);
    expect(grille).toMatch(/max-width:\s*480px[\s\S]{0,200}minmax\(0,\s*1fr\)/);
    // Et les règles ne sont pas restées en double derrière : une copie orpheline dans
    // l'accueil gagnerait la cascade au hasard de l'ordre des feuilles.
    expect(accueil, 'la grille n’a plus de CSS dans l’accueil').not.toMatch(/\.grille\s*\{/);
    // `box-sizing: border-box` est la cause V1 : une largeur sans lui débordait sa colonne.
    // Il est posé globalement, une fois, dans la feuille de socle.
    expect(lire('src/styles/base.css')).toMatch(/\*\s*\{[^}]*box-sizing:\s*border-box/);
  });

  it('V003 — les carousels s’étendent jusqu’au bord droit, la grille ne gonfle pas', () => {
    // La cause V1 tient en trois caractères : `min-width: 0` manquant sur le conteneur flex,
    // et les colonnes de la grille passaient à 1 492 px. La déclaration est sur la zone de
    // contenu de la coquille, et c'est la seule qui compte.
    const app = lire('src/App.svelte');
    expect(app, 'la zone de contenu doit porter min-width: 0').toMatch(
      /\.contenu\s*\{[^}]*min-width:\s*0/,
    );
    // Et le carrousel défile horizontalement sans barre visible au repos. Il vit dans son
    // propre composant depuis l'intégration des planches : les deux rangées de l'accueil le
    // partagent, et c'est lui qui porte l'indicateur de la planche.
    expect(lire('src/lib/ui/composants/Carrousel.svelte')).toMatch(
      /\.piste\s*\{[^}]*overflow-x:\s*auto/,
    );
  });

  it('V010 — la section « loose tracks » d’une page artiste fait toute la largeur', () => {
    // En V1 elle héritait d'une grille et restait coincée dans une colonne. Ici elle est
    // SŒUR de la grille, pas dedans, et elle prend toute la largeur.
    const artiste = lire('src/lib/ui/vues/Artiste.svelte');
    expect(artiste).toMatch(/\.liste\s*\{[^}]*width:\s*100%/);
    // La preuve de structure : la liste n'est pas un enfant du conteneur de grille.
    const grille = artiste.indexOf('class="grille"');
    const liste = artiste.indexOf('class="liste"');
    expect(grille, 'la grille des albums existe').toBeGreaterThan(-1);
    expect(liste, 'la liste des pistes isolées existe').toBeGreaterThan(-1);
    expect(artiste.slice(grille, liste)).toContain('</div>');
  });

  it('V016 — sous 900 px la sidebar se réduit à 48 px', () => {
    // Deux moitiés, et les deux doivent être justes : le seuil, et la largeur repliée.
    expect(lire('src/lib/ui/coquille/BarreLaterale.svelte')).toMatch(
      /matchMedia\('\(max-width:\s*900px\)'\)/,
    );
    expect(lire('src/styles/base.css')).toMatch(/--l-sidebar-repliee:\s*48px/);
  });

  it('W001 — les vignettes de playlist de la sidebar s’affichent au premier démarrage', () => {
    // LA CAUSE V1 EST UN ORDRE, donc c'est l'ordre qu'on vérifie — la même forme que l'ordre
    // de la reprise de configuration. Là-bas, la sidebar se peignait avant que la
    // bibliothèque soit chargée : les mosaïques n'avaient aucune piste à résoudre et
    // restaient vides jusqu'au prochain rendu.
    //
    // Ici les vignettes résolvent leurs chemins dans `indexParChemin()`, donc la
    // bibliothèque doit être chargée AVANT les playlists.
    //
    // L'enchaînement a quitté `App.svelte` le 2026-12-04 (la coquille butait sur les
    // 400 lignes) : il vit dans `coquille/demarrage.ts`, et c'est donc là qu'on lit l'ordre.
    // Le test suit le mécanisme, il ne le fige pas à un fichier.
    const app = lire('src/lib/ui/coquille/demarrage.ts');
    const biblio = app.indexOf('.depot.charger()');
    const collections = app.indexOf('await chargerLesCollections()');
    expect(biblio, 'la bibliothèque est chargée au démarrage').toBeGreaterThan(-1);
    expect(collections, 'les playlists sont chargées au démarrage').toBeGreaterThan(-1);
    expect(biblio, 'la bibliothèque doit être chargée avant les playlists').toBeLessThan(collections);
  });

  it('W002 — la mosaïque 28×28 n’a pas de cellule noire fantôme', () => {
    const trois = [
      { cle: 'a', nom: 'A', chemins: ['/a'] },
      { cle: 'b', nom: 'B', chemins: ['/b'] },
      { cle: 'c', nom: 'C', chemins: ['/c'] },
    ];
    const cases = casesDeLaMosaique(trois);
    expect(cases).toHaveLength(4);
    expect(cases[3]?.cle, 'la quatrième case répète la première').toBe('a');
    // Les autres comptes ne sont pas touchés : une, deux et quatre pochettes se rendent
    // telles quelles.
    expect(casesDeLaMosaique(trois.slice(0, 1))).toHaveLength(1);
    expect(casesDeLaMosaique(trois.slice(0, 2))).toHaveLength(2);
    expect(casesDeLaMosaique([...trois, { cle: 'd', nom: 'D', chemins: ['/d'] }])).toHaveLength(4);
    // Et le positionnement reste ABSOLU : INV-13, bug WebKit. Une grille CSS de 28×28 px
    // résout `height: 100%` contre le conteneur, pas contre l'aire de la cellule.
    const mosaique = lire('src/lib/ui/composants/MosaiquePochettes.svelte');
    expect(mosaique).toMatch(/\.case\s*\{[^}]*position:\s*absolute/);
    expect(mosaique, 'ni grid ni flex sur la mosaïque (INV-13)').not.toMatch(
      /\.mosaique\s*\{[^}]*display:\s*(grid|flex)/,
    );
  });

  it('W003 — un album avec des artistes « feat. » différents n’apparaît qu’une fois dans une mosaïque', () => {
    // Le cas exact de la régression : deux pistes du MÊME disque, créditées différemment.
    // La clé d'album vient du backend et ignore l'artiste, donc elles tombent ensemble.
    const pistes = [
      piste({ path: '/1', album: 'Kind of Blue', artiste: 'Miles Davis', cle_album: 'kind of blue' }),
      piste({ path: '/2', album: 'Kind of Blue', artiste: 'Miles Davis feat. Coltrane', cle_album: 'kind of blue' }),
      piste({ path: '/3', album: 'Blue Train', artiste: 'John Coltrane', cle_album: 'blue train' }),
    ];
    const albums = albumsDeLaMosaique(['/1', '/2', '/3'], parChemin(pistes));
    expect(albums.map((a) => a.cle)).toEqual(['kind of blue', 'blue train']);

    // Et le frontend ne normalise RIEN pour y arriver (INV-01) : la clé arrive telle quelle.
    expect(lire('src/lib/ui/mosaique.ts'), 'aucune normalisation côté frontend').not.toMatch(
      /\.normalize\(/,
    );
    // Une piste inconnue de la bibliothèque — NAS muet — est sautée, pas affichée vide.
    expect(albumsDeLaMosaique(['/inconnu'], parChemin(pistes))).toEqual([]);
  });

  it('W004 — l’icône shuffle ne bouge pas quand on change de mode', () => {
    // En V1 l'icône elle-même changeait de dessin selon le mode, ce qui faisait sauter la
    // rangée. Ici le tracé est une constante et le statut vit dans un badge à côté : on
    // vérifie donc qu'aucun tracé de cette rangée ne dépend d'un état.
    const controles = lire('src/lib/ui/coquille/ControlesTransport.svelte');
    const traces = [...controles.matchAll(/<path d=("[^"]*"|\{[^}]*\})/g)].map((m) => m[1] as string);
    expect(traces.length, 'la rangée de transport dessine des icônes').toBeGreaterThan(3);
    expect(
      traces.filter((d) => d.includes('aleatoire') || d.includes('repetition')),
      'aucun tracé ne change avec le mode',
    ).toEqual([]);
    // Le statut de répétition, lui, s'affiche à côté — c'est le badge, pas l'icône.
    expect(controles).toMatch(/class="badge"/);
  });

  // --- Ce qui reste à porter, et pourquoi -------------------------------------------------

  it('V005 — on peut glisser une piste vers une playlist', () => {
    // Porté le 2026-12-04. Le drag & drop HTML5 ne fonctionne pas dans la WebView (PLAT-4) :
    // le geste est donc écrit à la main, et c'est le MÉCANISME qui est éprouvé ici — pas une
    // forme de code. `glisser.svelte.ts` ne touche au monde extérieur que par `window` et
    // `document.body.classList`, et les deux sont remplaçables : on peut donc jouer la
    // séquence réelle (presser, bouger, lâcher) sans navigateur.
    const souris = fausseSouris();
    try {
      const une = piste({ path: '/m/a.flac', titre: 'One' });
      const deux = piste({ path: '/m/b.flac', titre: 'Two' });
      const deposees: string[][] = [];

      // 0. Un bouton de la ligne garde son geste : « Add to queue » n'amorce pas un
      // glissement, et son clic ne doit pas lui être confisqué.
      const bouton: { closest: (sel: string) => unknown } = {
        closest: (sel) => (sel.includes('button') ? bouton : null),
      };
      saisir([une, deux], souris.evenement(10, 10, bouton));
      expect(glissement(), 'presser un bouton ne glisse pas').toBeNull();
      expect(souris.defauts(), 'et le clic du bouton n\u2019est pas confisqu\u00e9').toBe(0);

      // 1. On presse. Rien ne glisse encore : un clic ordinaire commence exactement ainsi.
      saisir([une, deux], souris.evenement(10, 10));
      expect(glissement(), 'presser ne glisse pas').toBeNull();
      // Mais le d\u00e9faut est coup\u00e9 d\u00e8s le `mousedown` : WKWebView commence sa s\u00e9lection de
      // texte l\u00e0, bien avant le seuil, et une classe pos\u00e9e plus tard arriverait trop tard.
      expect(souris.defauts(), 'la s\u00e9lection native est coup\u00e9e au mousedown').toBe(1);

      // 2. Deux pixels : toujours un clic. C'est le seuil qui rend le clic possible.
      souris.bouger(11, 11);
      expect(glissement(), 'sous le seuil, rien ne glisse').toBeNull();

      // 3. Au-delà du seuil, le glissement existe et suit le curseur.
      souris.bouger(40, 60);
      expect(glissement()?.pistes.map((p) => p.titre)).toEqual(['One', 'Two']);
      expect(glissement()).toMatchObject({ x: 40, y: 60 });

      // 4. Une playlist se déclare sous le curseur, et se met en valeur.
      viser('playlist:7', (pistes) => deposees.push(pistes.map((p) => p.path)));
      expect(cibleVisee()).toBe('playlist:7');

      // 5. On lâche : la playlist reçoit les deux pistes, et plus rien ne glisse.
      souris.lacher();
      expect(deposees, 'la cible reçoit ce qui a été glissé').toEqual([['/m/a.flac', '/m/b.flac']]);
      expect(glissement()).toBeNull();
      expect(cibleVisee()).toBeNull();
    } finally {
      souris.defaire();
      reinitialiserPourTest();
    }

    // Et le mécanisme est VRAIMENT branché : sans cette moitié, le test ci-dessus passerait
    // sur un module que personne n'appelle.
    const laterales = lire('src/lib/ui/coquille/PlaylistsLaterales.svelte');
    expect(laterales, 'une playlist de la barre latérale est une cible de dépôt').toMatch(
      /onmouseenter=\{\(\) => viser\(/,
    );
    expect(laterales, 'le dépôt ajoute les pistes à la playlist').toMatch(/ajouterAUnePlaylist\(/);
    // Les cinq listes arment le glissement à travers `ui/lignes`, qui est le seul appelant de
    // `saisir()` depuis le 2026-12-06 : les deux maillons de la chaîne sont donc vérifiés —
    // la vue qui branche le geste, et le module qui le déclenche. Vérifier le seul mot
    // `saisir(` dans les vues laisserait passer une vue qui n'arme plus rien.
    for (const vue of ['Pistes', 'Favoris', 'Album', 'Artiste', 'Playlist']) {
      expect(lire(`src/lib/ui/vues/${vue}.svelte`), `${vue} arme un glissement`).toMatch(
        /\bauPresse(?:DeLigne|Delegue)\b/,
      );
    }
    expect(lire('src/lib/ui/lignes.ts'), 'et `ui/lignes` appelle bien `saisir`').toMatch(
      /saisir\(lotDe\(/,
    );
  });

  it('V006 — la vue Pistes tient 60 fps avec 10 000+ pistes', () => {
    // Le mécanisme qui le permet est écrit : pool de nœuds borné par la hauteur de la vue,
    // item de 48 px, clavage sur l'indice de slot, délégation des clics. Mais « 60 images par
    // seconde » est une MESURE, et aucune mesure n'est faite ici. Le dire vert sur la foi du
    // mécanisme serait précisément ce que ce contrat existe pour empêcher.
    aPorter('V006');
  });
});
