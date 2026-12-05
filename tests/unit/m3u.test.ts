// La lecture d'un M3U. Les deux défauts ci-dessous ont été trouvés en EXÉCUTANT le module
// pendant la relecture du 2026-12-03 : une entrée mal échappée abandonnait l'import entier,
// et une extension en casse mixte restait dans le nom de la playlist.
import { describe, expect, it } from 'vitest';
import { entreesDuM3U, nomDepuisLeFichier, rapprocher } from '../../src/lib/library/m3u';

describe('entreesDuM3U', () => {
  it('écarte les commentaires et les lignes vides', () => {
    expect(entreesDuM3U('#EXTM3U\n\n/m/a.flac\n#EXTINF:1,x\n/m/b.flac\n')).toEqual([
      '/m/a.flac',
      '/m/b.flac',
    ]);
  });
});

describe('nomDepuisLeFichier', () => {
  it("retire l'extension quelle que soit sa casse", () => {
    // macOS ne distingue pas la casse : « Road Trip.M3u » gardait son extension.
    expect(nomDepuisLeFichier('Road Trip.m3u')).toBe('Road Trip');
    expect(nomDepuisLeFichier('Road Trip.M3u')).toBe('Road Trip');
    expect(nomDepuisLeFichier('x.M3U8')).toBe('x');
  });

  it('retombe sur un nom lisible quand il n’en reste rien', () => {
    expect(nomDepuisLeFichier('.m3u')).toBe('Imported playlist');
  });
});

describe('rapprocher', () => {
  it("retrouve une piste par son chemin exact, puis par son nom de fichier", () => {
    const rap = rapprocher('/m/a.flac\n/ailleurs/b.flac', ['/m/a.flac', '/m/Miles/b.flac']);
    expect(rap.trouvees).toEqual(['/m/a.flac', '/m/Miles/b.flac']);
    expect(rap.manquantes).toEqual([]);
  });

  it("une entrée file:// mal échappée ne fait pas échouer tout l'import", () => {
    // `decodeURIComponent` LÈVE sur « %zz ». Non protégé, l'import entier était perdu sur un
    // « URI malformed » — alors que la raison d'être du module est l'import partiel honnête.
    const rap = rapprocher('file://%zz.flac\n/m/a.flac\n/m/b.flac', ['/m/a.flac', '/m/b.flac']);
    expect(rap.trouvees).toEqual(['/m/a.flac', '/m/b.flac']);
    expect(rap.manquantes).toHaveLength(1);
    expect(rap.entrees).toBe(3);
  });

  it('ne compte pas deux fois la même piste', () => {
    const rap = rapprocher('/x/01.flac\n/y/01.flac', ['/m/Miles/01.flac']);
    expect(rap.trouvees).toEqual(['/m/Miles/01.flac']);
  });
});
