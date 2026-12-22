// Toute liste de pistes réagit au même endroit — `src/lib/ui/lignes.ts`.
//
// La règle de V1 disait : « les trois gestes d'une ligne (clic, clic droit, `mousedown`)
// doivent être branchés dans CHAQUE vue qui montre des pistes ». Formulée comme « n'oublie
// pas de répéter ça partout », elle a fini violée : la sélection multiple vivait dans
// `virtualScrollState` (`noir-tauri/src/views.js:138`), donc dans la vue Pistes SEULE, et les
// trois autres listes surlignaient la ligne cliquée sans jamais rien sélectionner.
//
// Ici elle devient une forme : une vue qui rend `<LignePiste>` passe par `ui/lignes`. Le
// comportement de ces fonctions est éprouvé dans `tests/unit/lignes.test.ts` ; ce test-ci est
// le seul qui attrape la vue SUIVANTE, celle que personne n'a encore écrite — et c'est
// précisément le mode de défaut qui a coûté la règle.
import { describe, expect, it } from 'vitest';
import { lire, sansCommentaires, sources } from './_lecture';

/**
 * Le panneau de la file est la seule liste de pistes qui ne passe pas par là, et sa raison
 * s'écrit ici plutôt que de rester une absence silencieuse : son menu est d'un autre genre
 * (`genre: 'file'`, qui porte « Remove from queue » et retire « Add to queue »), il n'arme
 * aucun glissement, et Thomas n'a pas demandé d'y sélectionner plusieurs pistes. Le jour où
 * la file les accepte, c'est cette ligne qu'on retire — pas un test qu'on découvre.
 */
const HORS_REGLE = new Set(['src/lib/ui/panneaux/PanneauFile.svelte']);

/** La seule implémentation d'une ligne de piste (INV-11 : une seule, jamais deux). */
const LIGNE = 'src/lib/ui/composants/LignePiste.svelte';

/**
 * Les trois gestes, plus l'état que la ligne doit afficher.
 *
 * **Chaque motif exige une position de BRANCHEMENT, pas une mention.** Un nom de fonction
 * cherché à la lettre se laisse satisfaire par un commentaire d'archéologie — « avant, cette
 * vue appelait `auClicDelegue` » — et par une ligne morte. Les deux mutations ont été jouées
 * sur la première version de ce fichier : elles passaient VERT. C'est la septième variante
 * d'« éprouver un détecteur » appliquée à la position du motif, après le corpus, le
 * vocabulaire, la fenêtre et les données ; relevée par `invariant-guardian` le jour de la
 * naissance du test. Les deux formes d'attribut cohabitent parce que les deux existent :
 * `ListeVirtuelle` reçoit `onaction` / `onmenu` / `onsaisir`, un conteneur rendu à la main
 * reçoit `onclick` / `oncontextmenu` / `onmousedown`.
 */
const EXIGE: readonly { quoi: string; motif: RegExp }[] = [
  { quoi: "l'import de `ui/lignes`", motif: /from\s+'(?:\.\.\/)+lignes'/ },
  { quoi: 'le clic branché', motif: /on(?:click|action)=\{[^}]*\bauClic(?:DeLigne|Delegue)\b/ },
  {
    quoi: 'le clic droit branché',
    motif: /on(?:contextmenu|menu)=\{[^}]*\bauMenu(?:DeLigne|Delegue)\b/,
  },
  {
    quoi: 'le `mousedown` branché',
    motif: /on(?:mousedown|saisir)=\{[^}]*\bauPresse(?:DeLigne|Delegue)\b/,
  },
  { quoi: "l'état sélectionné sur la ligne", motif: /selectionnee=\{estSelectionnee\(/ },
];

/** Ce que porte une ligne de piste, et rien d'autre : ses cinq verbes de délégation. */
export const VERBES_DE_LIGNE = ['jouer', 'favori', 'file', 'retirer', 'menu'] as const;

/**
 * Ce qui manque à une vue qui rend des lignes de pistes. Vide = elle est en règle.
 *
 * Le détecteur part de `<LignePiste`, et non d'une liste de fichiers écrite à la main : une
 * sixième liste créée demain entre dans la règle sans que personne y pense. C'est la leçon de
 * `check-sizes.sh`, dont l'énumération d'extensions avait laissé passer 569 lignes de Python.
 * Son angle mort — une liste qui poserait son propre balisage au lieu du composant — est
 * fermé par le test « `LignePiste` est la seule ligne » plus bas, et non par un commentaire.
 */
export function cequiManque(code: string): string[] {
  const propre = sansCommentaires(code);
  if (!/<LignePiste\b/.test(propre)) return [];
  return EXIGE.filter(({ motif }) => !motif.test(propre)).map(({ quoi }) => quoi);
}

describe('listes de pistes', () => {
  const vues = sources('src/lib/ui', ['.svelte']).filter(
    ([chemin]) => !HORS_REGLE.has(chemin) && /<LignePiste\b/.test(lire(chemin)),
  );

  it('les cinq listes branchent les gestes partagés', () => {
    const fautives = vues
      .map(([chemin, code]) => [chemin, cequiManque(code)] as const)
      .filter(([, manque]) => manque.length > 0)
      .map(([chemin, manque]) => `${chemin} : ${manque.join(', ')}`);
    expect(fautives).toEqual([]);
  });

  // La matière réelle, et non le seul auto-test : un détecteur qui ne regarde plus les vues —
  // dossier renommé, composant de ligne rebaptisé — passerait vert sur un dépôt vide de
  // listes. Cinq aujourd'hui : Pistes, Favoris, Album, Artiste, Playlist.
  it('et il les voit vraiment, toutes les cinq', () => {
    expect(vues.map(([c]) => c.replace('src/lib/ui/vues/', '')).sort()).toEqual([
      'Album.svelte',
      'Artiste.svelte',
      'Favoris.svelte',
      'Pistes.svelte',
      'Playlist.svelte',
    ]);
  });

  /**
   * L'angle mort du déclencheur, fermé par un mécanisme et non par une phrase.
   *
   * `cequiManque()` ne regarde que les fichiers qui rendent `<LignePiste>`. Une sixième liste
   * qui poserait son propre balisage — `<div data-index={i} data-action="menu">` — sortirait
   * du périmètre sans rien faire rougir : c'est la faute de `check-sizes.sh` d'avant le
   * 2026-11-23, à l'identique, la liste de ce qu'on surveille oubliant ce qu'on écrira demain.
   * Elle ne peut pas arriver tant que les cinq verbes d'une ligne n'existent QUE dans la
   * ligne : un balisage concurrent les nommerait, et c'est ce que ce test refuse.
   */
  it('`LignePiste` est la seule ligne : personne d’autre ne pose ses verbes', () => {
    const verbes = new RegExp(`data-action="(?:${VERBES_DE_LIGNE.join('|')})"`);
    const coupables = sources('src', ['.svelte'])
      .filter(([chemin]) => chemin !== LIGNE)
      .filter(([, code]) => verbes.test(sansCommentaires(code)))
      .map(([chemin]) => chemin);
    expect(coupables).toEqual([]);
    // Et la matière est réelle : la ligne, elle, les porte tous les cinq.
    const ligne = sansCommentaires(lire(LIGNE));
    for (const verbe of VERBES_DE_LIGNE) {
      expect(ligne, `la ligne porte « ${verbe} »`).toContain(`data-action="${verbe}"`);
    }
  });

  it('l’exemption pointe sur une vraie liste de pistes', () => {
    // Une dérogation qui désigne un fichier sans lignes de pistes ne dérogerait à rien : elle
    // se contenterait de dire que le test ne regarde pas un fichier qu'il ne regardait pas.
    for (const hors of HORS_REGLE) {
      expect(sansCommentaires(lire(hors)), `${hors} doit rendre des lignes`).toMatch(/<LignePiste\b/);
    }
    expect(HORS_REGLE.size, 'une exemption de plus se discute, elle ne s’ajoute pas').toBe(1);
  });

  it('le détecteur voit la faute qu’il cherche', () => {
    // Une vue qui rend ses lignes à la main, se branche elle-même, et n'affiche rien de la
    // sélection : c'est exactement ce qu'étaient Album, Artiste et Playlist.
    const fautive = `<script lang="ts">
      import LignePiste from '../composants/LignePiste.svelte';
      function auGeste(e: MouseEvent): void {}
    </script>
    <div onclick={auGeste}>{#each pistes as piste, i}<LignePiste {piste} index={i} />{/each}</div>`;
    expect(cequiManque(fautive)).toEqual([
      "l'import de `ui/lignes`",
      'le clic branché',
      'le clic droit branché',
      'le `mousedown` branché',
      "l'état sélectionné sur la ligne",
    ]);
    // Et il ne crie pas sur un composant qui ne montre aucune ligne.
    expect(cequiManque('<script></script><p>rien</p>')).toEqual([]);

    // **Les deux mutations qui passaient vert avant la relecture du 2026-12-06.** Elles
    // tiennent ce fichier autant que le cas ci-dessus : sans elles, élargir la fenêtre d'un
    // motif — de « branché » à « mentionné » — ne ferait échouer aucune assertion, et la
    // règle retomberait dans l'état exact qui l'a fait naître.
    const parCommentaire = `<script lang="ts">
      // Avant, cette vue appelait auClicDeLigne, auMenuDeLigne et auPresseDeLigne, et
      // posait selectionnee={estSelectionnee(piste.path)} — tout vient de '../lignes'.
      import LignePiste from '../composants/LignePiste.svelte';
    </script>
    <div><LignePiste {piste} index={0} /></div>`;
    expect(cequiManque(parCommentaire)).toHaveLength(5);

    const horsBranchement = `<script lang="ts">
      import { auClicDeLigne, auMenuDeLigne, auPresseDeLigne, estSelectionnee } from '../lignes';
      const mort = () => auClicDeLigne('jouer', 0, e, liste) + auMenuDeLigne(0, e, liste) + auPresseDeLigne(0, e, liste);
    </script>
    <div onclick={rien}><LignePiste {piste} index={0} selectionnee={estSelectionnee(p)} /></div>`;
    expect(cequiManque(horsBranchement)).toEqual([
      'le clic branché',
      'le clic droit branché',
      'le `mousedown` branché',
    ]);
  });
});
