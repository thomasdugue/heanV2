<script lang="ts">
  // LA COQUILLE. Elle assemble, elle ne décide presque rien.
  //
  // Ce qui est décidé ici et nulle part ailleurs : le CÂBLAGE. Les vues ne connaissent ni
  // l'IPC ni le dépôt — elles appellent des gestes (`ui/gestes.ts`), et c'est ce fichier qui
  // les branche. C'est le motif du médiateur de V1, la seule partie de son architecture que
  // le postmortem garde : neuf écrans qui recevraient huit propriétés chacun, à travers trois
  // niveaux de composants, c'est la vue oubliée qui casse.
  //
  // La chaîne se lit en une page : la bibliothèque vient du dépôt (INV-06), l'état de la
  // lecture est sondé (V013), les playlists et les favoris ont leur module, et la vue courante
  // est un objet discriminé.
  import { onMount } from 'svelte';

  import BarreLaterale from './lib/ui/coquille/BarreLaterale.svelte';
  import BarreLecture from './lib/ui/coquille/BarreLecture.svelte';
  import ModalesPlaylist from './lib/ui/coquille/ModalesPlaylist.svelte';
  import PanneauCourant from './lib/ui/coquille/PanneauCourant.svelte';
  import Avis from './lib/ui/composants/Avis.svelte';
  import MenuContextuel from './lib/ui/composants/MenuContextuel.svelte';
  import ModaleRetour from './lib/ui/coquille/ModaleRetour.svelte';
  import PremierLancement from './lib/ui/coquille/PremierLancement.svelte';
  import ModaleSourceReseau from './lib/ui/coquille/ModaleSourceReseau.svelte';
  import VueCourante from './lib/ui/coquille/VueCourante.svelte';
  import PleinEcran from './lib/ui/vues/PleinEcran.svelte';

  import { appVersion, type RapportDeScan, type SourceReseau, type Track } from './ipc/client';
  import { toutesLesPistes, indexParChemin, creerDepot, estChargee } from './lib/library/repository';
  import { basculerLeFavori, chargerLesCollections } from './lib/library/collections.svelte';
  import * as col from './lib/library/collections.svelte';
  import * as lecture from './lib/etat/lecture.svelte';
  import { ouvrirLePanneau, panneauOuvert } from './lib/etat/panneau.svelte';
  import { fermerLeRetour, retourOuvert } from './lib/etat/retour.svelte';
  import { bienvenueAMontrer, nePlusMontrerLaBienvenue } from './lib/etat/premier-lancement.svelte';
  import { preferences } from './lib/etat/preferences.svelte';
  import { aller, oublierLaPlaylist } from './lib/etat/vue.svelte';
  import { ajouterALaFile, file, retirerDeLaFile } from './lib/etat/file.svelte';
  import { brancherLesGestes, type CibleDeMenu } from './lib/ui/gestes';
  import { creerLesCapacites, executerLeMenu } from './lib/ui/coquille/capacites';
  import { avisCourant, effacerLAvis, poserUnAvis } from './lib/ui/avis.svelte';
  import { importerUnM3U } from './lib/ui/import-m3u';
  import { demanderLesParoles, parolesCourantes } from './lib/ui/paroles.svelte';
  import { entreesDePlaylist, entreesDuMenu, type EntreeDeMenu } from './lib/ui/menus';
  import type { Demande } from './lib/ui/coquille/ModalesPlaylist.svelte';

  const depot = creerDepot();

  let dossiers = $state.raw<readonly string[]>([]);
  let sources = $state.raw<readonly SourceReseau[]>([]);
  let rapport = $state<RapportDeScan | null>(null);
  let rapportReseau = $state<RapportDeScan | null>(null);
  let occupe = $state(false);
  let scanEnCours = $state<string | null>(null);
  let erreur = $state<string | null>(null);
  let version = $state<string | null>(null);

  let pleinEcran = $state(false);
  // La modale d'ajout de source vit ICI et non dans le panneau des réglages : une surface en
  // verre (`backdrop-filter`) devient le bloc conteneur de ses descendants en
  // `position: fixed`, donc la modale s'y retrouvait centrée dans 360 px — vu à l'écran.
  let ajoutDeSource = $state(false);
  /** Les clés d'album les plus récemment entrées en bibliothèque. Elles viennent de la BASE
   *  (`ajoutee_le`) : la date d'entrée n'est pas sur la piste, donc rien ne peut la deviner. */
  let recemment = $state.raw<readonly string[]>([]);
  let menu = $state<{ x: number; y: number; entrees: EntreeDeMenu[]; cible: CibleDeMenu | null; playlist?: number } | null>(null);
  let demande = $state<Demande | null>(null);
  let aAjouter = $state.raw<readonly Track[]>([]);
  let pisteInfos = $state<Track | null>(null);

  const etat = $derived(lecture.etat());
  const pisteCourante = $derived(lecture.pisteCourante());
  const ouvert = $derived(panneauOuvert());
  const avis = $derived(avisCourant());
  const bienvenue = $derived(
    bienvenueAMontrer(estChargee(), toutesLesPistes().length, dossiers.length + sources.length),
  );
  const paroles = $derived(parolesCourantes());
  /** Sans quelque chose à dire, pas de barre — et les panneaux descendent alors jusqu'en bas. */
  const avecBarre = $derived(pisteCourante !== null || file().length > 0);

  onMount(() => {
    const arreterLeSondage = lecture.sonder();
    // « Recently Added » vient de la BASE et pas des pistes : elle se redemande chaque fois
    // que la bibliothèque change, d'où qu'elle vienne. C'est le dépôt qui prévient, et lui
    // seul sait si le scan a trouvé quelque chose (V004).
    // 500 et non 12 : l'accueil n'en montre que douze (il tranche lui-même), mais la vue
    // Albums trie TOUTE sa grille là-dessus — avec douze clés, elle en ordonnait douze et
    // laissait les 272 autres en ordre alphabétique sous un sous-titre qui annonçait
    // « sorted by date added ». La requête est indexée et rend des chaînes.
    const oublier = depot.surChangement(() => void depot.albumsRecemmentAjoutes(500).then((l) => (recemment = l)));
    void demarrer();
    return () => {
      arreterLeSondage();
      oublier();
    };
  });

  async function demarrer(): Promise<void> {
    try {
      version = await appVersion();
      // Le volume de départ, appliqué avant que quoi que ce soit joue.
      void lecture.reglerLeVolume(preferences().volumeDeDepart);
      // La courbe de l'égaliseur de même, et même si le panneau n'est jamais ouvert : un
      // réglage gardé ne serait sinon gardé qu'à l'écran. Posée y compris plate.
      void lecture.reglerLEgaliseur(preferences().egaliseurActif, preferences().egaliseurGains);
      // ⚠️ Les SOURCES d'abord, la bibliothèque ensuite. `charger()` rend `estChargee()`
      // vraie ; si les sources n'étaient pas encore lues, la condition « chargée, zéro
      // piste, zéro source » devenait vraie une fraction de seconde chez quelqu'un dont le
      // NAS est éteint, et l'écran de bienvenue clignotait — pire, un clic sur « I'll do
      // this later » pendant ce flash l'écartait pour de bon. C'est la famille de V001.
      dossiers = await depot.dossiers();
      sources = await depot.sourcesReseau();
      await depot.charger();
      await chargerLesCollections();
    } catch (e) {
      erreur = String(e);
    }
  }

  // Les gestes sont branchés une fois. Une vue qui en appelle un avant ce branchement lève —
  // fort et tôt — au lieu de ne rien faire en silence, qui est la façon dont V1 perdait des
  // clics.
  brancherLesGestes({
    jouer: (pistes, index, origine) => {
      void lecture.lancer(pistes.map((p) => p.path), index, origine);
    },
    ajouterALaFile: (pistes) => {
      const nouvelle = ajouterALaFile(pistes);
      // Rien ne joue : la file qu'on vient de remplir démarre. Quelque chose joue : elle
      // attend son tour.
      if (!etat.en_lecture) void lecture.lancer(nouvelle, 0, 'Queue');
    },
    basculerFavori: (chemin) => {
      void basculerLeFavori(chemin).catch((e: unknown) => (erreur = String(e)));
    },
    ouvrirLeMenu: (cible, e) => {
      menu = { x: e.clientX, y: e.clientY, entrees: entreesDuMenu(cible), cible };
    },
    ouvrirLesInfos: (piste) => {
      pisteInfos = piste;
      ouvrirLePanneau('infos');
    },
    ajouterAUnePlaylist: (pistes) => {
      aAjouter = pistes;
      demande = { genre: 'choisir', combien: pistes.length };
    },
  });

  $effect(() => {
    const piste = ouvert === 'paroles' ? (pisteInfos ?? pisteCourante) : null;
    demanderLesParoles(piste?.path ?? null);
  });

  /** Occupé, erreur affichée, jamais d'exception perdue. V1 avalait les siennes. */
  async function avec<T>(action: () => Promise<T>): Promise<T | null> {
    occupe = true;
    erreur = null;
    try {
      return await action();
    } catch (e) {
      erreur = String(e);
      return null;
    } finally {
      occupe = false;
    }
  }

  function retirerLaFile(index: number): void {
    const nouvelle = retirerDeLaFile(index);
    // On ne renvoie la file au moteur que si rien ne joue : `play_tracks` repart de la piste
    // indiquée, donc renvoyer pendant la lecture ferait redémarrer le morceau en cours.
    if (!etat.en_lecture && nouvelle.length > 0) void lecture.lancer(nouvelle, 0, 'Queue');
  }

  /** Les capacités que `actions-de-menu` reçoit, assemblées à côté (`coquille/capacites`). */
  const capacites = creerLesCapacites({
    depot,
    avec,
    ouvrirSurLaPiste: (piste, lequel) => {
      pisteInfos = piste;
      ouvrirLePanneau(lequel);
    },
    renommer: (p) => (demande = { genre: 'renommer', id: p.id, nom: p.nom }),
    supprimer: (p) => (demande = { genre: 'supprimer', id: p.id, nom: p.nom }),
    choisirUnePlaylist: (pistes) => {
      aAjouter = pistes;
      demande = { genre: 'choisir', combien: pistes.length };
    },
    retirerDeLaFile: retirerLaFile,
  });

  async function choisirDansLeMenu(id: string): Promise<void> {
    const ouvertSur = menu;
    menu = null;
    if (ouvertSur) await executerLeMenu(id, ouvertSur, capacites);
  }

</script>

<div class="app">
  <BarreLaterale
    {scanEnCours}
    onnouvellePlaylist={() => (demande = { genre: 'creer' })}
    onmenuPlaylist={(id, e) => {
      menu = { x: e.clientX, y: e.clientY, entrees: entreesDePlaylist(), cible: null, playlist: id };
    }}
    onajouterDuContenu={() => ouvrirLePanneau('reglages')}
    onimporterM3U={(f) => void importerUnM3U(f)}
    onreindexer={async () => {
      const r = await avec(() => depot.scanner());
      if (r) rapport = r;
    }}
  />

  <main class="contenu" class:avecBarre>
    <VueCourante
      {etat}
      {erreur}
      {recemment}
      piste={pisteCourante}
      onjouerPause={() => void lecture.jouerOuPause()}
      onrenommerPlaylist={(id) => {
        const p = col.playlistParId(id);
        if (p) demande = { genre: 'renommer', id: p.id, nom: p.nom };
      }}
      onsupprimerPlaylist={(id) => {
        const p = col.playlistParId(id);
        if (p) demande = { genre: 'supprimer', id: p.id, nom: p.nom };
      }}
      onretirerDePlaylist={(id, chemin) => void avec(() => col.retirerDUnePlaylist(id, [chemin]))}
    />
  </main>

  <PanneauCourant
    {etat}
    {version}
    {dossiers}
    {sources}
    {rapport}
    {rapportReseau}
    {occupe}
    {scanEnCours}
    {erreur}
    {paroles}
    {avecBarre}
    {depot}
    piste={pisteInfos ?? pisteCourante}
    ondossiers={(l) => (dossiers = l)}
    onrapport={(r) => (rapport = r)}
    onrapportReseau={(r) => (rapportReseau = r)}
    onscanEnCours={(id) => (scanEnCours = id)}
    onerreur={(m) => (erreur = m)}
    onoccupe={(o) => (occupe = o)}
    onajouterSource={() => (ajoutDeSource = true)}
  />

  {#if avecBarre}
    <BarreLecture
      {etat}
      piste={pisteCourante}
      aleatoire={lecture.aleatoire()}
      repetition={lecture.repetition()}
      onjouerPause={() => void lecture.jouerOuPause()}
      onprecedent={() => void lecture.precedent()}
      onsuivant={() => void lecture.suivant()}
      onviser={(ms) => void lecture.viser(ms)}
      onvolume={(v) => void lecture.reglerLeVolume(v)}
      onaleatoire={() => lecture.basculerAleatoire()}
      onrepetition={() => lecture.cyclerRepetition()}
      onpleinEcran={() => (pleinEcran = true)}
      onperipherique={(id) => void lecture.choisirLaSortie(id)}
      onexclusif={(actif) => void lecture.reglerLExclusif(actif)}
    />
  {/if}
</div>

{#if avis}
  <Avis texte={avis.texte} genre={avis.genre} onfermer={effacerLAvis} />
{/if}

{#if menu}
  <MenuContextuel
    x={menu.x}
    y={menu.y}
    entrees={menu.entrees}
    onchoisir={(id) => void choisirDansLeMenu(id)}
    onfermer={() => (menu = null)}
  />
{/if}

{#if demande}
  <ModalesPlaylist
    {demande}
    onfermer={() => (demande = null)}
    oncreer={async (nom) => {
      const neuve = await avec(() => col.creerUnePlaylist(nom));
      demande = null;
      if (neuve) aller({ nom: 'playlist', id: neuve.id });
    }}
    onrenommer={async (id, nom) => {
      await avec(() => col.renommerUnePlaylist(id, nom));
      demande = null;
    }}
    onsupprimer={async (id) => {
      await avec(() => col.supprimerUnePlaylist(id));
      demande = null;
      // Supprimer quitte la page, parce que la page qu'on regardait n'existe plus — et un
      // retour ne doit pas y ramener.
      oublierLaPlaylist(id);
    }}
    onchoisir={async (id) => {
      await avec(() => col.ajouterAUnePlaylist(id, aAjouter.map((p) => p.path)));
      demande = null;
      aAjouter = [];
    }}
  />
{/if}

{#if bienvenue}
  <PremierLancement
    onlocal={() => {
      nePlusMontrerLaBienvenue();
      ouvrirLePanneau('reglages');
    }}
    onreseau={() => {
      nePlusMontrerLaBienvenue();
      ajoutDeSource = true;
    }}
    onplusTard={nePlusMontrerLaBienvenue}
  />
{/if}

{#if retourOuvert()}
  <ModaleRetour
    {etat}
    {version}
    pistes={toutesLesPistes().length}
    onfermer={fermerLeRetour}
    onenvoye={(m) => poserUnAvis(m)}
  />
{/if}

{#if ajoutDeSource}
  <ModaleSourceReseau
    onfermer={() => (ajoutDeSource = false)}
    onconfirmer={async (nom, hote, partage, chemin) => {
      const liste = await avec(() => depot.confirmerUneSourceReseau(nom, hote, partage, chemin));
      if (liste) sources = liste;
    }}
  />
{/if}

{#if pleinEcran && pisteCourante}
  <PleinEcran
    piste={pisteCourante}
    {etat}
    aleatoire={lecture.aleatoire()}
    repetition={lecture.repetition()}
    onjouerPause={() => void lecture.jouerOuPause()}
    onprecedent={() => void lecture.precedent()}
    onsuivant={() => void lecture.suivant()}
    onviser={(ms) => void lecture.viser(ms)}
    onaleatoire={() => lecture.basculerAleatoire()}
    onrepetition={() => lecture.cyclerRepetition()}
    onquitter={() => (pleinEcran = false)}
    {paroles}
    suivante={indexParChemin().get(file()[etat.index + 1] ?? '') ?? null}
  />
{/if}

<style>
  .app {
    position: relative;
    display: flex;
    height: 100vh;
    overflow: hidden;
  }

  /* `min-width: 0` EST CRITIQUE, et ce n'est pas une précaution de style : sans lui, un
     carrousel large de `calc(100% + marge)` gonfle l'élément flex au-delà de la fenêtre, les
     colonnes de la grille de l'accueil passent à 1 492 px au lieu de 268, et le défilement
     horizontal du carrousel disparaît. C'est le défaut V003, et sa cause tient en trois
     caractères. */
  .contenu {
    flex: 1 1 auto;
    min-width: 0;
    overflow-y: auto;
    overflow-x: hidden;
    /* La réserve des boutons de fenêtre macOS. Le contenu défile SOUS la barre de lecture,
       donc son rembourrage du bas lui permet d'atteindre son propre bas. */
    padding-top: var(--l-titre);
  }

  .contenu.avecBarre {
    padding-bottom: var(--l-player);
  }
</style>
