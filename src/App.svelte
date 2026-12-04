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
  import Fantome from './lib/ui/composants/Fantome.svelte';
  import MenuContextuel from './lib/ui/composants/MenuContextuel.svelte';
  import ModaleRetour from './lib/ui/coquille/ModaleRetour.svelte';
  import Parcours from './lib/ui/coquille/Parcours.svelte';
  import ModaleSourceReseau from './lib/ui/coquille/ModaleSourceReseau.svelte';
  import VueCourante from './lib/ui/coquille/VueCourante.svelte';
  import PleinEcran from './lib/ui/vues/PleinEcran.svelte';

  import type { RapportDeScan, SourceReseau, Track } from './ipc/client';
  import { toutesLesPistes, indexParChemin, creerDepot, estChargee } from './lib/library/repository';
  import * as col from './lib/library/collections.svelte';
  import * as lecture from './lib/etat/lecture.svelte';
  import { ouvrirLePanneau, panneauOuvert } from './lib/etat/panneau.svelte';
  import { fermerLeRetour, retourOuvert } from './lib/etat/retour.svelte';
  import { bienvenueAMontrer } from './lib/etat/premier-lancement.svelte';
  import { parcours } from './lib/etat/parcours.svelte';
  import { file, retirerDeLaFile } from './lib/etat/file.svelte';
  import { executerLeMenu } from './lib/ui/coquille/capacites';
  import { creerLesReponses } from './lib/ui/coquille/reponses-playlist';
  import { parSourceReseau } from './lib/ui/coquille/premiers-pas';
  import { cabler, type MenuAOuvrir } from './lib/ui/coquille/cablage';
  import { demarrer } from './lib/ui/coquille/demarrage';
  import { noterLEcoute, pisteReprise } from './lib/ui/coquille/reprise.svelte';
  import { brancherLesRaccourcis } from './lib/ui/raccourcis.svelte';
  import { avisCourant, effacerLAvis, poserUnAvis } from './lib/ui/avis.svelte';
  import { importerUnM3U } from './lib/ui/import-m3u';
  import { enregistrerLEdition } from './lib/ui/edition';
  import { demanderLesParoles, parolesCourantes } from './lib/ui/paroles.svelte';
  import { entreesDePlaylist } from './lib/ui/menus';
  import ModaleMetadonnees from './lib/ui/coquille/ModaleMetadonnees.svelte';
  import type { Demande } from './lib/ui/coquille/demandes';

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
  let menu = $state<MenuAOuvrir | null>(null);
  let demande = $state<Demande | null>(null);
  let aAjouter = $state.raw<readonly Track[]>([]);
  let pisteInfos = $state<Track | null>(null);
  /** Les pistes ouvertes à l'édition des métadonnées. Vide = modale fermée. */
  let aEditer = $state.raw<readonly Track[]>([]);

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
    // Les treize raccourcis d'application, sur UN écouteur de fenêtre (`ui/raccourcis`).
    const debrancherLesRaccourcis = brancherLesRaccourcis();
    void demarrer({
      depot,
      onversion: (v) => (version = v),
      ondossiers: (l) => (dossiers = l),
      onsources: (l) => (sources = l),
      onerreur: (m) => (erreur = m),
    });
    return () => {
      arreterLeSondage();
      oublier();
      debrancherLesRaccourcis();
    };
  });

  // La dernière piste jouée est retenue pour « Auto-resume ». L'effet tourne au rythme du
  // sondage ; `noterLEcoute` n'écrit que sur un changement de piste.
  $effect(() => {
    noterLEcoute(etat.piste);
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

  // Les gestes sont branchés UNE fois, et les capacités des menus en sortent. Les deux sont
  // assemblés à côté (`coquille/cablage`), avec les seuls leviers que la coquille possède.
  const capacites = cabler({
    depot,
    avec,
    erreur: (m) => (erreur = m),
    ouvrirUnMenu: (m) => (menu = m),
    panneauSurLaPiste: (piste, lequel) => {
      pisteInfos = piste;
      ouvrirLePanneau(lequel);
    },
    demander: (d) => (demande = d),
    retenirPourPlaylist: (pistes) => (aAjouter = pistes),
    editer: (pistes) => (aEditer = pistes),
    retirerDeLaFile: retirerLaFile,
    enLecture: () => etat.en_lecture,
  });

  /** Les quatre réponses aux modales de playlist (`coquille/reponses-playlist`). */
  const reponses = creerLesReponses({
    avec,
    fermer: () => {
      demande = null;
      aAjouter = [];
    },
    chemins: () => aAjouter.map((p) => p.path),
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
      piste={pisteCourante ?? pisteReprise()}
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

<!-- L'étiquette du glissement manuel (PLAT-4) : elle suit le curseur, au-dessus de tout. -->
<Fantome />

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
    oncreer={(nom) => void reponses.creer(nom)}
    onrenommer={(id, nom) => void reponses.renommer(id, nom)}
    onsupprimer={(id) => void reponses.supprimer(id)}
    onchoisir={(id) => void reponses.choisir(id)}
  />
{/if}

{#if aEditer.length > 0}
  <ModaleMetadonnees
    pistes={aEditer}
    {occupe}
    onfermer={() => (aEditer = [])}
    onenregistrer={async (edition, numeroter) => {
      const pistes = aEditer;
      // `.then(() => true)` : `avec` rend `null` en cas d'échec, et l'édition ne rend rien —
      // sans ce `true`, un succès serait indiscernable d'une erreur, et la modale se
      // fermerait sur un tag qui n'a pas été écrit.
      const fait = await avec(() =>
        enregistrerLEdition(depot, pistes, edition, numeroter).then(() => true),
      );
      if (!fait) return;
      aEditer = [];
      poserUnAvis(pistes.length > 1 ? `${pistes.length} tracks updated.` : 'Track updated.');
    }}
  />
{/if}

{#if bienvenue || parcours()}
  <Parcours
    {bienvenue}
    {depot}
    {avec}
    ondossiers={(l) => (dossiers = l)}
    onrapport={(r) => (rapport = r)}
    onreseau={() => (ajoutDeSource = true)}
    onreglages={() => ouvrirLePanneau('reglages')}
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
      // Au premier lancement, la source enregistrée enchaîne sur l'indexation ; ailleurs,
      // `parSourceReseau` ne fait rien (le scan se lance depuis la liste des sources).
      await parSourceReseau(depot, avec, liste ?? [], nom, (r) => (rapportReseau = r));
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
