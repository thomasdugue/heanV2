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
