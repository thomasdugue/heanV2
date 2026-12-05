// Le relevé d'écoutes local : ce que « Recently Played » montre, et ce que « Discover » évite.
//
// **INV-02 🟡 vit ici, et c'est ici qu'il est éprouvé** — pas sur la forme d'un composant. Sa
// couverture était « planifiée (phase 3) — test de comportement sur Recently Played » tant que
// la section n'existait pas ; elle existe, donc la dette se referme. La règle : un même album
// écouté par plusieurs de ses pistes n'apparaît qu'UNE fois. En V1 la dédup se faisait par
// chemin de fichier, et six titres d'un même disque remplissaient la grille à eux seuls.
//
// **La dédup est par clé d'album du backend, jamais par `artiste + album`.** V1 dédupliquait en
// `artiste|||album` (`noir-tauri/src/views.js:1711`) : c'est exactement la faute d'INV-11 🟡 —
// un disque dont les pistes portent des « feat. » différents réapparaît N fois. Les deux règles
// se tiennent donc par la même ligne de code, et ce test les garde ensemble.
//
// Ce que ce fichier NE prouve pas : rien de `localStorage`, qui n'existe pas sous Node. La
// moitié persistante est éprouvée à part, sur `analyserLesEcoutes`, qui est pure exprès.
import { beforeEach, describe, expect, it } from 'vitest';
import {
  albumsRecents,
  analyserLesEcoutes,
  noterUneEcoute,
  pistesRecentes,
  reinitialiserPourTest,
} from '../../src/lib/ui/ecoutes.svelte';

beforeEach(() => reinitialiserPourTest());

describe('le relevé d’écoutes', () => {
  it('INV-02 — un album écouté par trois de ses pistes n’apparaît qu’une fois', () => {
    noterUneEcoute('kob', '/m/kob/01.flac');
    noterUneEcoute('kob', '/m/kob/02.flac');
    noterUneEcoute('kob', '/m/kob/03.flac');

    expect(albumsRecents(), 'une seule entrée pour le disque').toEqual(['kob']);
    // Et c'est la DERNIÈRE piste jouée qui le représente : la grille montre où on en est,
    // pas où on a commencé.
    expect(pistesRecentes()).toEqual(['/m/kob/03.flac']);
  });

  it('la clé est celle du backend, donc un « feat. » ne dédouble pas le disque', () => {
    // Les deux pistes portent des artistes différents et le MÊME `cle_album` — le cas de la
    // compilation, celui où la dédup en `artiste|||album` de V1 affichait deux lignes.
    noterUneEcoute('live', '/m/live/01.flac');
    noterUneEcoute('live', '/m/live/02.flac');
    expect(albumsRecents()).toEqual(['live']);
    expect(pistesRecentes()).toHaveLength(1);
  });

  it('le dernier écouté passe en tête, et les deux lectures restent alignées', () => {
    noterUneEcoute('a', '/m/a.flac');
    noterUneEcoute('b', '/m/b.flac');
    noterUneEcoute('c', '/m/c.flac');
    expect(albumsRecents()).toEqual(['c', 'b', 'a']);
    expect(pistesRecentes()).toEqual(['/m/c.flac', '/m/b.flac', '/m/a.flac']);

    // Rejouer `a` le remonte sans le dupliquer — c'est la même règle que ci-dessus, vue sur
    // plusieurs albums.
    noterUneEcoute('a', '/m/a2.flac');
    expect(albumsRecents()).toEqual(['a', 'c', 'b']);
    expect(pistesRecentes()[0]).toBe('/m/a2.flac');
  });

  it('le plafond de douze compte des ALBUMS — ce que « Discover » promet n’a pas changé', () => {
    // La raison d'être de « une entrée par album » : la carte Discover annonce « outside your
    // last 12 » (`library/melanges.ts`). Si le relevé s'était mis à compter douze PISTES,
    // écouter un disque de douze morceaux aurait réduit sa promesse à un seul album, en
    // silence. Mesuré ici, parce qu'une promesse de carte ne se vérifie pas à l'œil.
    for (let i = 0; i < 20; i += 1) noterUneEcoute(`album-${i}`, `/m/${i}.flac`);
    expect(albumsRecents()).toHaveLength(12);
    expect(albumsRecents()[0], 'le plus récent d’abord').toBe('album-19');

    // Et douze pistes d'un même disque n'occupent qu'une place sur les douze.
    reinitialiserPourTest();
    for (let i = 0; i < 12; i += 1) noterUneEcoute('kob', `/m/kob/${i}.flac`);
    noterUneEcoute('autre', '/m/autre.flac');
    expect(albumsRecents()).toEqual(['autre', 'kob']);
  });

  it('une clé vide ne s’enregistre pas', () => {
    noterUneEcoute('', '/m/orpheline.flac');
    expect(albumsRecents()).toEqual([]);
  });

  it('une entrée sans piste compte pour « Discover » mais ne remplit pas la grille', () => {
    // C'est la forme des entrées écrites AVANT le 2026-12-05, une fois relues : clé d'album,
    // pas de chemin. Les jeter aurait fait mentir « outside your last 12 » le temps d'un
    // redémarrage ; les afficher aurait demandé une ligne sans titre ni artiste.
    noterUneEcoute('ancienne', '');
    noterUneEcoute('neuve', '/m/neuve.flac');
    expect(albumsRecents()).toEqual(['neuve', 'ancienne']);
    expect(pistesRecentes()).toEqual(['/m/neuve.flac']);
  });
});

describe('ce que le stockage rend', () => {
  it('les entrées de l’ancienne forme survivent, sans piste', () => {
    const lu = analyserLesEcoutes(JSON.stringify([{ cle: 'kob', quand: 7 }]));
    expect(lu).toEqual([{ cle: 'kob', path: '', quand: 7 }]);
  });

  it('les entrées de la nouvelle forme gardent leur piste', () => {
    const lu = analyserLesEcoutes(JSON.stringify([{ cle: 'kob', path: '/m/a.flac', quand: 7 }]));
    expect(lu).toEqual([{ cle: 'kob', path: '/m/a.flac', quand: 7 }]);
  });

  it('rien d’illisible ne passe, et rien ne vide la section par surprise', () => {
    // Le détecteur éprouvé sur la matière fautive plutôt que supposé : chaque forme ci-dessous
    // est une façon dont un stockage d'une autre version, ou simplement abîmé, se présente.
    expect(analyserLesEcoutes(null), 'premier lancement').toEqual([]);
    expect(analyserLesEcoutes('{"pas":"un tableau"}')).toEqual([]);
    expect(() => analyserLesEcoutes('{ceci n’est pas du JSON')).toThrow();

    // Les entrées valides d'un tableau mêlé sont gardées, les autres tombent — une ligne
    // abîmée ne doit pas emporter les onze autres.
    const melange = JSON.stringify([
      { cle: 'bon', path: '/m/a.flac', quand: 2 },
      { cle: 42, quand: 1 },
      { quand: 1 },
      { cle: 'sans-quand' },
      null,
      { cle: 'bon2', path: 9, quand: 1 },
    ]);
    expect(analyserLesEcoutes(melange)).toEqual([
      { cle: 'bon', path: '/m/a.flac', quand: 2 },
      // `path` d'un autre type retombe sur vide plutôt que d'entrer tel quel dans un `src`.
      { cle: 'bon2', path: '', quand: 1 },
    ]);
  });

  it('le plafond s’applique aussi à la relecture', () => {
    const vingt = Array.from({ length: 20 }, (_, i) => ({ cle: `a${i}`, path: '', quand: i }));
    expect(analyserLesEcoutes(JSON.stringify(vingt))).toHaveLength(12);
  });
});
