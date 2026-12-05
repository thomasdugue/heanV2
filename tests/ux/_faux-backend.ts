// Un backend de bibliothèque en mémoire, pour éprouver les comportements du frontend sans
// lancer l'application.
//
// Pourquoi c'est légitime, et où est la limite : ce faux-ci répond aux mêmes signatures que
// l'IPC réelle — il implémente le type `Backend`, lui-même dérivé des bindings GÉNÉRÉS
// depuis le Rust. Si une commande change de forme côté Rust, `npm run typecheck` casse ici.
// Un faux qui dérive de la vraie chose est un harnais ; un faux écrit à la main et libre de
// dériver est un décor.
//
// Ce qu'il NE prouve pas : rien de ce qui se passe dans SQLite ou dans le fichier audio. Ces
// deux-là sont prouvés en Rust, sur de vrais fichiers, par `src-tauri/tests/bibliotheque/`
// — INV-07 (l'écriture va dans le fichier, `edition.rs`), INV-01 (une seule clé d'album,
// `album.rs`) et la permanence de l'exclusion (INV-06, `scan.rs`). Ici on prouve la moitié frontend : que rien ne reste coincé dans
// l'état local, et que toutes les vues sont prévenues.

import type { Backend } from '../../src/lib/library/repository';
import type { Edition, RapportDeScan, SourceReseau, Track } from '../../src/ipc/client';

/** Une piste complète à partir de ce qui compte pour le test. */
export function piste(p: Partial<Track> & { path: string }): Track {
  return {
    titre: p.path,
    artiste: '',
    album: '',
    album_artiste: null,
    cle_album: '',
    annee: null,
    piste: null,
    disque: null,
    genre: null,
    duree_ms: 1000,
    format: 'FLAC',
    echantillonnage: 44100,
    bits: 16,
    debit: null,
    ...p,
  };
}

export interface FauxBackend extends Backend {
  /** Le magasin « persistant » : il survit à la création d'un nouveau dépôt, c'est-à-dire
   *  à un redémarrage de l'application (V015). */
  readonly magasin: Map<string, Track>;
  /** Combien de fois chaque commande a été appelée. C'est ce qui permet de prouver qu'un
   *  rechargement n'a PAS eu lieu (V004) — une absence ne se voit pas autrement. */
  readonly appels: Record<string, number>;
  /** Ce que le prochain scan annoncera — de disque comme de réseau. */
  prochainRapport: RapportDeScan;
  /** Les sources réseau « enregistrées », pour que l'interface ait quelque chose à afficher. */
  readonly sources: SourceReseau[];
  /** Les mots de passe reçus. Un faux trousseau, qui sert à prouver qu'un mot de passe
   *  DESCEND et ne remonte jamais : aucune méthode de ce faux n'en rend un. */
  readonly motsDePasse: Map<string, string>;
  /** Les clés dont on a demandé d'oublier la pochette. Une invalidation de cache ne se voit
   *  pas autrement : elle n'a aucun effet observable sur les pistes. */
  readonly pochettesOubliees: string[];
}

const RIEN: RapportDeScan = { ajoutees: 0, modifiees: 0, disparues: 0, illisibles: 0 };

export function creerFauxBackend(initiales: readonly Track[] = []): FauxBackend {
  const magasin = new Map<string, Track>(initiales.map((t) => [t.path, t]));
  const appels: Record<string, number> = {};
  const compter = (nom: string): void => {
    appels[nom] = (appels[nom] ?? 0) + 1;
  };

  // L'édition est appliquée comme le fait le Rust : les champs à `null`/absents ne bougent
  // pas, et la valeur rendue est celle du magasin APRÈS écriture — l'équivalent de la
  // relecture du fichier (INV-07).
  const appliquer = (chemin: string, e: Edition): Track => {
    const avant = magasin.get(chemin);
    if (!avant) throw new Error(`piste inconnue dans la bibliothèque : ${chemin}`);
    const apres: Track = {
      ...avant,
      ...(e.titre != null ? { titre: e.titre } : {}),
      ...(e.artiste != null ? { artiste: e.artiste } : {}),
      // L'album change, mais PAS la clé : construire une clé d'album est le travail de
      // `AlbumKey::new` côté Rust, et il n'y a qu'une implémentation au monde (INV-01). Un
      // faux backend qui normaliserait ici en serait une deuxième — c'est-à-dire la faute
      // exacte de V1, réintroduite par la porte du harnais. Ce que la clé devient après
      // une édition d'album est prouvé en Rust (`src-tauri/tests/bibliotheque/edition.rs`).
      ...(e.album != null ? { album: e.album } : {}),
      ...(e.annee != null ? { annee: e.annee } : {}),
      ...(e.piste != null ? { piste: e.piste } : {}),
      ...(e.genre != null ? { genre: e.genre } : {}),
    };
    magasin.set(chemin, apres);
    return apres;
  };

  const faux: FauxBackend = {
    magasin,
    appels,
    prochainRapport: RIEN,

    listTracks: () => {
      compter('listTracks');
      return Promise.resolve([...magasin.values()]);
    },
    scanLibrary: () => {
      compter('scanLibrary');
      return Promise.resolve(faux.prochainRapport);
    },
    writeMetadata: (path, edition) => {
      compter('writeMetadata');
      return Promise.resolve(appliquer(path, edition));
    },
    bulkEdit: (paths, edition) => {
      compter('bulkEdit');
      return Promise.resolve(paths.map((p) => appliquer(p, edition)));
    },
    forgetCover: (cle) => {
      compter('forgetCover');
      faux.pochettesOubliees.push(cle);
      return Promise.resolve();
    },
    excludeTrack: (path) => {
      compter('excludeTrack');
      magasin.delete(path);
      return Promise.resolve(null);
    },
    addLibraryRoot: (path) => {
      compter('addLibraryRoot');
      return Promise.resolve([path]);
    },
    libraryRoots: () => {
      compter('libraryRoots');
      return Promise.resolve([]);
    },
    /** Les clés d'album dans l'ordre où le faux dépôt les a reçues : la base, elle, trie par
     *  `ajoutee_le`, mais un faux qui inventerait des dates ne prouverait rien de plus. */
    recentlyAddedAlbums: (combien: number) => {
      compter('recentlyAddedAlbums');
      return Promise.resolve([...new Set([...magasin.values()].map((p) => p.cle_album))].slice(0, combien));
    },

    sources: [],
    motsDePasse: new Map<string, string>(),
    pochettesOubliees: [],

    networkSources: () => {
      compter('networkSources');
      return Promise.resolve([...faux.sources]);
    },
    confirmNetworkSource: (nom, hote, partage, cheminDistant) => {
      compter('confirmNetworkSource');
      // Le faux joue le rôle de la session d'exploration : l'utilisateur vient d'elle côté
      // Rust, donc il n'est pas un paramètre. Ici il est fixé, parce que ce que les tests
      // vérifient est la dérivation de l'identifiant, jamais ce nom-là.
      const utilisateur = 'admin';
      // L'identifiant est DÉRIVÉ côté Rust, pas tiré au hasard : ajouter deux fois le même
      // partage rend la même source (ADR 0016). Le faux reproduit la propriété — la même
      // entrée, pas une deuxième — sans recopier la fonction de dérivation, qui n'a qu'une
      // implémentation au monde et se prouve en Rust (`network::uri`).
      const id = `${hote}_${partage}_${cheminDistant}`;
      const deja = faux.sources.findIndex((s) => s.id === id);
      const source: SourceReseau = {
        id,
        nom,
        hote,
        partage,
        chemin_distant: cheminDistant,
        utilisateur,
        domaine: null,
        invite: false,
        active: true,
      };
      if (deja >= 0) faux.sources[deja] = source;
      else faux.sources.push(source);
      return Promise.resolve([...faux.sources]);
    },
    saveNetworkPassword: (sourceId, motDePasse) => {
      compter('saveNetworkPassword');
      faux.motsDePasse.set(sourceId, motDePasse);
      return Promise.resolve(null);
    },
    scanNetworkSource: (sourceId) => {
      compter('scanNetworkSource');
      if (!faux.sources.some((s) => s.id === sourceId)) {
        return Promise.reject(new Error(`aucune source réseau ne porte l'identifiant ${sourceId}`));
      }
      return Promise.resolve(faux.prochainRapport);
    },
  };
  return faux;
}
