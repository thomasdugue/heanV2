<script lang="ts">
  // Le routeur : la vue courante, et rien d'autre.
  //
  // Il vit à part de `App.svelte` pour la raison de taille habituelle — la coquille
  // franchissait les 400 lignes que `./check` refuse après l'intégration des planches — et la
  // frontière est celle de tout le reste du dossier : la coquille CÂBLE (gestes, dépôt,
  // panneaux, modales), ce fichier-ci ne sait que choisir un écran.
  //
  // Il ne décide rien : la vue courante est un objet discriminé lu dans `etat/vue.svelte.ts`,
  // donc « album sans clé » ou « playlist sans id » ne compile pas, et le `{:else if}` final
  // n'a pas de cas par défaut à inventer.
  import Accueil from '../vues/Accueil.svelte';
  import Album from '../vues/Album.svelte';
  import Albums from '../vues/Albums.svelte';
  import Artiste from '../vues/Artiste.svelte';
  import Artistes from '../vues/Artistes.svelte';
  import Favoris from '../vues/Favoris.svelte';
  import Pistes from '../vues/Pistes.svelte';
  import PlaylistVue from '../vues/Playlist.svelte';
  import { vue } from '../../etat/vue.svelte';
  import type { EtatLecture, Track } from '../../../ipc/client';

  interface Props {
    etat: EtatLecture;
    piste: Track | null;
    erreur: string | null;
    /** Les clés d'album les plus récemment entrées en bibliothèque, venues de la base. */
    recemment: readonly string[];
    onjouerPause: () => void;
    /** « Give feedback » : la modale est posée par la coquille (INV-31). */
    onretour: () => void;
    onrenommerPlaylist: (id: number) => void;
    onsupprimerPlaylist: (id: number) => void;
    onretirerDePlaylist: (id: number, chemin: string) => void;
  }

  let {
    etat,
    piste,
    erreur,
    recemment,
    onjouerPause,
    onretour,
    onrenommerPlaylist,
    onsupprimerPlaylist,
    onretirerDePlaylist,
  }: Props = $props();

  const courante = $derived(vue());
  /** Le chemin en lecture, ou `null`. `etat.piste` est VIDE quand rien ne joue, pas nul. */
  const enLecture = $derived(etat.piste || null);
</script>

{#if courante.nom === 'accueil'}
  <Accueil {etat} {erreur} {recemment} {piste} {onjouerPause} {onretour} />
{:else if courante.nom === 'albums'}
  <Albums />
{:else if courante.nom === 'album'}
  <Album cle={courante.cle} {enLecture} />
{:else if courante.nom === 'artistes'}
  <Artistes />
{:else if courante.nom === 'artiste'}
  <Artiste artiste={courante.artiste} {enLecture} />
{:else if courante.nom === 'pistes'}
  <Pistes {enLecture} />
{:else if courante.nom === 'favoris'}
  <Favoris {enLecture} />
{:else if courante.nom === 'playlist'}
  <PlaylistVue
    id={courante.id}
    {enLecture}
    onrenommer={() => onrenommerPlaylist(courante.id)}
    onsupprimer={() => onsupprimerPlaylist(courante.id)}
    onretirer={(chemin) => onretirerDePlaylist(courante.id, chemin)}
  />
{/if}
