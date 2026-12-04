// Ce que la coquille peut DEMANDER à l'utilisateur au sujet d'une playlist.
//
// Le type vivait dans `ModalesPlaylist.svelte`, qui est la boîte qui pose la question, et il en
// sort pour une raison d'outil et non d'architecture : `tsc` ne lit pas les types exportés d'un
// composant Svelte — seul `svelte-check` le fait —, donc un module `.ts` qui l'importait de là
// échouait à la première moitié de `npm run typecheck`. La question est posée par la modale, et
// décrite ici, où tout le monde peut la lire.

/** Une question à poser : nommer, renommer, confirmer une suppression, choisir une playlist. */
export type Demande =
  | { genre: 'creer' }
  | { genre: 'renommer'; id: number; nom: string }
  | { genre: 'supprimer'; id: number; nom: string }
  | { genre: 'choisir'; combien: number };
