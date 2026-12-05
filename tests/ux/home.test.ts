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

  it('la reprise de l’accueil montre des PISTES et les lance dans leur album', () => {
    // Un comportement HORS du contrat des 24, donc sans identifiant : un test ordinaire, que
    // `check-comportements.mjs` §3 lit comme tel — il doit passer.
    //
    // La référence est V1, au commit de parité `e12a200` : la section y créait un
    // `.recent-track-item` PAR PISTE (`noir-tauri/src/views.js:1752`) et son délégué de clic
    // appelait `app.playTrack(trackIndex, { type: 'album', id: albumKey, tracks:
    // albumTrackPaths })` (`views.js:2286`) — le disque entier dans la file, départ au morceau
    // cliqué. Deux défauts d'ici successifs : la grille ouvrait la page de l'album au lieu de
    // jouer, puis elle a joué mais listait des ALBUMS.
    //
    // **Ce que ce test prouve, et ce qu'il ne prouve pas.** Le câblage vit dans un composant,
    // et la suite tourne en Node sans DOM (`vitest.ux.config.ts`) : le clic n'est pas joué,
    // c'est la FORME qui est lue — la même frontière que V002 et V010, écrite pour qu'on ne la
    // franchisse pas par confort. La dédup par album, elle, est éprouvée pour de vrai sur son
    // mécanisme, dans `tests/unit/ecoutes.test.ts` : c'est là qu'elle vit (INV-02).
    const accueil = lire('src/lib/ui/vues/Accueil.svelte');

    // 1. Ce que la grille LIT : le relevé des pistes, pas celui des albums. C'est la première
    //    moitié du changement, et la plus facile à perdre d'un refactor.
    expect(accueil, 'la grille vient des pistes récentes').toMatch(
      /const joues = \$derived\(\s*pistesRecentes\(\)/,
    );
    // Une piste disparue de la bibliothèque se saute APRÈS résolution, sinon six entrées
    // affichées n'en font plus six.
    expect(accueil).toMatch(/pistesRecentes\(\)[\s\S]{0,200}filter\([\s\S]{0,40}!== undefined\)/);
    expect(accueil, 'le plafond de six de la planche (V002) tient toujours').toMatch(
      /\.slice\(0,\s*6\)/,
    );

    // 2. Ce que la grille MONTRE : titre puis artiste, et la pochette de la PISTE — le même
    //    rendu que la file (`PanneauFile.svelte`), qui affiche aussi des pistes.
    //
    //    ⚠️ La borne de cette capture est `role="presentation">` et NON `[^>]*>`. Du balisage
    //    Svelte porte des flèches dans ses attributs (`oncontextmenu={(e) => …}`) : `[^>]*`
    //    s'arrête au `>` du `=>` et tronque la balise avant le nom cherché, ce qui rendait une
    //    assertion d'interdiction verte DANS LES DEUX ÉTATS. Rejoué sur les deux plutôt que
    //    supposé. Relevé par `invariant-guardian` ; c'est la doctrine « éprouver un détecteur
    //    plutôt que le supposer », appliquée à une interdiction, qui ne se prouve que sur
    //    l'état fautif.
    const grille = /<div class="grille"[\s\S]*?role="presentation">/.exec(accueil)?.[0] ?? '';
    expect(grille, 'la grille « Recently Played » existe').not.toBe('');
    expect(grille, 'son clic lance').toContain('onclick={auClicJoue}');
    expect(grille, 'son clic droit ouvre le menu d’une piste').toContain(
      'oncontextmenu={auMenuDeLaReprise}',
    );
    const lignes = /<div class="grille"[\s\S]*?<\/div>/.exec(accueil)?.[0] ?? '';
    expect(lignes, 'chaque entrée est une piste').toMatch(/#each joues as piste/);
    expect(lignes, 'la pochette est celle de la piste').toMatch(
      /cle=\{piste\.path\}[\s\S]{0,60}genre="piste"/,
    );
    expect(lignes, 'le titre en première ligne, l’artiste en seconde').toMatch(
      /class="l1">\{piste\.titre\}[\s\S]{0,120}class="l2">\{piste\.artiste\}/,
    );

    // 3. Ce que le clic FAIT : la piste dans la file de son album, en partant d'elle. Jouer la
    //    piste seule dirait « 1 track » dans la file et le silence tomberait à la fin du
    //    morceau — c'est précisément ce que le contexte d'album de V1 évitait.
    expect(accueil, 'le disque entier entre dans la file, départ au morceau cliqué').toMatch(
      /function auClicJoue[\s\S]{0,400}gestes\.jouer\(\s*vise\.album\.pistes,[^;]*?vise\.album\.nom\s*\)/,
    );
    expect(accueil, 'et le départ est l’index de la piste dans son album').toMatch(
      /indexOf\(vise\.piste\)/,
    );
    expect(accueil, 'le menu est celui d’une piste — il porte « Go to album »').toMatch(
      /function auMenuDeLaReprise[\s\S]{0,300}genre: 'piste'/,
    );

    // 4. Le clavier suit le clic sans rien de plus : les entrées sont de vrais boutons, donc
    //    Entrée et Espace émettent le `click` que la grille délègue. Un `<div>` cliquable
    //    aurait demandé un `onkeydown`, et c'est l'accessibilité que V1 perdait.
    expect(lignes).toMatch(/<button type="button" class="ligne"/);

    // 5. « Recently Added » n'a pas bougé : là, le clic OUVRE l'album.
    expect(accueil).toMatch(/<div onclick=\{\(e\) => auClic\(ajoutes, e\)\}/);
    expect(accueil).toMatch(/function auClic\([\s\S]{0,300}allerALAlbum\(album\)/);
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
