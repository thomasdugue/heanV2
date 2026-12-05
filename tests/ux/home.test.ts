// Comportements de la page d'accueil et des carousels.
// Rouges tant que les vues n'existent pas (phase 3) — sauf V004, qui est une décision du
// dépôt de bibliothèque et non un fait d'affichage : porté en phase 2.
import { beforeEach, describe, expect, it } from 'vitest';
import { creerDepot } from '../../src/lib/library/repository';
import { toutesLesPistes, reinitialiserPourTest } from '../../src/lib/library/etat.svelte';
import { creerFauxBackend, piste } from './_faux-backend';
import { grouperEnAlbums, grouperParArtiste } from '../../src/lib/library/groupement';
import { aPorter } from './_contrat';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const lire = (p: string): string => readFileSync(join(resolve(import.meta.dirname, '../..'), p), 'utf8');

beforeEach(() => reinitialiserPourTest());

describe('home', () => {
  it('V001 — s’affiche complète au démarrage, sans flash ni état partiel', () => aPorter('V001'));
  it('V004 — pas de rechargement si le scan n’a rien trouvé de nouveau', async () => {
    const backend = creerFauxBackend([piste({ path: '/m/a.flac', titre: 'Première' })]);
    const depot = creerDepot(backend);
    await depot.charger();
    expect(backend.appels['listTracks']).toBe(1);

    // Un scan qui ne trouve rien : la liste ne doit PAS être redemandée. En V1,
    // `scan_complete` rechargeait toujours la bibliothèque, et ce rechargement entrait en
    // course avec le premier rendu de la home — l'utilisateur voyait un état partiel.
    // Une absence d'appel ne se voit pas autrement qu'en comptant.
    backend.prochainRapport = { ajoutees: 0, modifiees: 0, disparues: 0, illisibles: 0 };
    const rien = await depot.scanner();
    expect(rien.ajoutees).toBe(0);
    expect(backend.appels['listTracks']).toBe(1);

    // Des fichiers illisibles ne sont pas un changement non plus : rien de nouveau n'est
    // entré dans la bibliothèque.
    backend.prochainRapport = { ajoutees: 0, modifiees: 0, disparues: 0, illisibles: 4 };
    await depot.scanner();
    expect(backend.appels['listTracks']).toBe(1);

    // Mais dès qu'il trouve quelque chose, la liste est rechargée — et une seule fois.
    backend.magasin.set('/m/b.flac', piste({ path: '/m/b.flac', titre: 'Deuxième' }));
    backend.prochainRapport = { ajoutees: 1, modifiees: 0, disparues: 0, illisibles: 0 };
    await depot.scanner();
    expect(backend.appels['listTracks']).toBe(2);
    expect(toutesLesPistes()).toHaveLength(2);
  });
  it('V011 — la scrollbar des carousels est invisible au repos, visible au survol', () => {
    // Une règle de CSS : elle ne s'observe qu'à l'écran, donc c'est la FORME qu'on vérifie,
    // et c'est dit. Ce qu'elle protège : une barre grise au repos traverse la grille
    // d'albums, et V1 la masquait déjà.
    const socle = lire('src/styles/base.css');
    expect(socle, 'la poignée est transparente au repos').toMatch(
      /::-webkit-scrollbar-thumb\s*\{[^}]*background:\s*transparent/,
    );
    expect(socle, 'elle apparaît au survol du conteneur').toMatch(
      /\*:hover::-webkit-scrollbar-thumb\s*\{[^}]*background-color:\s*var\(--glass-md\)/,
    );
    // Et un carrousel n'a pas de barre du tout : son geste est horizontal, et une barre
    // horizontale sous une rangée de pochettes coupe la rangée suivante.
    expect(socle).toMatch(/\[data-carrousel\]::-webkit-scrollbar\s*\{[^}]*height:\s*0/);
    expect(lire('src/lib/ui/composants/Carrousel.svelte'), 'le carrousel porte le marqueur').toContain(
      'data-carrousel',
    );
  });

  it('la reprise de l’accueil LANCE l’album, elle n’ouvre pas sa page', () => {
    // Un comportement HORS du contrat des 24, donc sans identifiant : un test ordinaire, que
    // `check-comportements.mjs` §3 lit comme tel — il doit passer.
    //
    // La référence est V1, au commit de parité `e12a200` : sa section « Recently Played »
    // créait un `.recent-track-item` PAR PISTE (`noir-tauri/src/views.js:1752`) et son
    // délégué de clic appelait `app.playTrack(...)` (`views.js:2286`). Ouvrir la page album
    // était un défaut d'ici. La nuance : l'entrée est un album, donc on démarre à sa première
    // piste — là où V1, qui avait une piste sous le curseur, démarrait à celle-là.
    //
    // **Ce que ce test prouve, et ce qu'il ne prouve pas.** Le câblage vit dans un composant,
    // et la suite tourne en Node sans DOM (`vitest.ux.config.ts`) : le clic n'est donc pas
    // joué, c'est la FORME qui est lue — la même frontière que V002 et V010, et elle est
    // écrite pour qu'on ne la franchisse pas par confort. Ce qui EST vraiment éprouvé, en
    // l'appelant, c'est l'autre moitié : que « première piste » soit bien la première du
    // disque et non une piste arbitraire.
    const accueil = lire('src/lib/ui/vues/Accueil.svelte');

    // 1. La grille de la reprise lance, et elle ne passe plus par le gestionnaire du
    //    carrousel — c'était tout le défaut : un seul `auClic` pour les deux sections.
    //
    //    ⚠️ La borne de cette capture est `role="presentation">` et NON `[^>]*>`, et c'est le
    //    cœur de l'assertion d'interdiction qui suit. Du balisage Svelte porte des flèches
    //    dans ses attributs (`oncontextmenu={(e) => …}`) : `[^>]*` s'arrête donc au `>` du
    //    `=>` et tronque la balise avant le nom interdit, ce qui rendait l'interdiction verte
    //    **dans les deux états** — sur l'état correct comme sur le défaut. Rejoué sur les deux
    //    plutôt que supposé : avec cette borne-ci, le retour au défaut fait rougir les deux
    //    assertions. C'est la doctrine « éprouver un détecteur plutôt que le supposer »,
    //    appliquée à une interdiction : elle se prouve sur l'état FAUTIF, où seule elle peut
    //    échouer. Relevé par `invariant-guardian` sur le commit précédent.
    const grille = /<div class="grille"[\s\S]*?role="presentation">/.exec(accueil)?.[0] ?? '';
    expect(grille, 'la grille « Recently Played » existe').not.toBe('');
    expect(grille, 'son clic va au gestionnaire de lecture').toContain('onclick={auClicJoue}');
    expect(grille, 'et plus au gestionnaire de navigation').not.toContain('auClic(');
    expect(accueil, 'qui lance l’album à sa première piste, origine = le nom du disque').toMatch(
      /function auClicJoue[\s\S]{0,400}gestes\.jouer\(album\.pistes,\s*0,\s*album\.nom\)/,
    );

    // 2. Le clavier suit le clic sans rien de plus : les entrées sont de vrais boutons, donc
    //    Entrée et Espace émettent le `click` que la grille délègue. Un `<div>` cliquable
    //    aurait demandé un `onkeydown`, et c'est l'accessibilité que V1 perdait.
    expect(accueil).toMatch(/<div class="grille"[\s\S]{0,200}<button type="button" class="ligne"/);

    // 3. « Recently Added » n'a pas bougé : là, le clic OUVRE l'album.
    expect(accueil).toMatch(/<div onclick=\{\(e\) => auClic\(ajoutes, e\)\}/);
    expect(accueil).toMatch(/function auClic\([\s\S]{0,300}allerALAlbum\(album\)/);

    // 4. La partie vraiment exécutée : « démarrer à la première piste » n'a de sens que si
    //    `album.pistes` est dans l'ordre du disque. Le backend le sert ainsi
    //    (`ORDER BY cle_album, disque, piste, path`) et `grouperEnAlbums` ne retouche pas
    //    l'ordre des pistes d'un album — s'il le faisait un jour, la reprise démarrerait sur
    //    une piste arbitraire et c'est ici que ça se verrait.
    const disque = [
      piste({ path: '/m/01.flac', album: 'Kind of Blue', cle_album: 'kob', piste: 1, disque: 1 }),
      piste({ path: '/m/02.flac', album: 'Kind of Blue', cle_album: 'kob', piste: 2, disque: 1 }),
      piste({ path: '/m/03.flac', album: 'Kind of Blue', cle_album: 'kob', piste: 3, disque: 1 }),
    ];
    const album = grouperEnAlbums(disque)[0];
    expect(album?.pistes.map((p) => p.piste)).toEqual([1, 2, 3]);
    expect(album?.pistes[0]?.path, 'c’est la piste 1 qui partirait').toBe('/m/01.flac');
  });

  it('W007 — une bibliothèque uniquement NAS s’affiche sur la home', () => {
    // La cause V1 : l'accueil ne montrait que ce qui venait du disque, et 91 % de la
    // bibliothèque de Thomas vit sur son NAS — la home était donc quasi vide.
    //
    // Ici le regroupement ne regarde ni le chemin ni la provenance. Le test le prouve sur
    // des pistes dont AUCUNE n'est locale : si un filtre se glissait un jour dans la chaîne
    // d'affichage, il tomberait ici.
    const distantes = [
      piste({ path: 'smb://nas/musique/a.flac', album: 'Kind of Blue', artiste: 'Miles Davis', cle_album: 'kind of blue' }),
      piste({ path: 'smb://nas/musique/b.flac', album: 'Kind of Blue', artiste: 'Miles Davis', cle_album: 'kind of blue' }),
      piste({ path: 'smb://nas/musique/c.flac', album: 'Blue Train', artiste: 'John Coltrane', cle_album: 'blue train' }),
    ];
    const albums = grouperEnAlbums(distantes);
    expect(albums.map((a) => a.nom)).toEqual(['Blue Train', 'Kind of Blue']);
    expect(albums.find((a) => a.nom === 'Kind of Blue')?.pistes).toHaveLength(2);
    expect(grouperParArtiste(distantes).map((a) => a.nom)).toEqual(['John Coltrane', 'Miles Davis']);

    // Et la bibliothèque chargée depuis le backend les garde : rien ne filtre entre les deux.
    const backend = creerFauxBackend(distantes);
    const depot = creerDepot(backend);
    return depot.charger().then(() => {
      expect(toutesLesPistes()).toHaveLength(3);
      expect(grouperEnAlbums(toutesLesPistes())).toHaveLength(2);
    });
  });
});
