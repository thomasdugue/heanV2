<script lang="ts">
  // Le panneau ouvert, quel qu'il soit : la coquille et son contenu.
  //
  // Il vit à part de `App.svelte` pour une raison mécanique — la coquille franchissait les
  // 400 lignes que `./check` refuse — et la frontière est juste : `App` câble les gestes et
  // route les vues, ce fichier-ci ne sait que remplir un panneau.
  //
  // La règle « un seul ouvert à la fois » n'est pas ici non plus : elle vit dans le champ
  // d'état unique de `etat/panneau.svelte.ts`, donc personne n'a à la tenir.
  import Panneau from '../panneaux/Panneau.svelte';
  import PanneauEgaliseur from '../panneaux/PanneauEgaliseur.svelte';
  import PanneauFile from '../panneaux/PanneauFile.svelte';
  import PanneauInfos from '../panneaux/PanneauInfos.svelte';
  import PanneauParoles from '../panneaux/PanneauParoles.svelte';
  import PanneauReglages from '../panneaux/PanneauReglages.svelte';
  import { panneauOuvert } from '../../etat/panneau.svelte';
  import { file, retirerDeLaFile } from '../../etat/file.svelte';
  import { basculerLeFavori } from '../../library/collections.svelte';
  import * as lecture from '../../etat/lecture.svelte';
  import type { Depot } from '../../library/repository';
  import type { EtatLecture, RapportDeScan, SourceReseau, Track } from '../../../ipc/client';

  interface Props {
    etat: EtatLecture;
    version: string | null;
    dossiers: readonly string[];
    sources: readonly SourceReseau[];
    rapport: RapportDeScan | null;
    rapportReseau: RapportDeScan | null;
    occupe: boolean;
    scanEnCours: string | null;
    erreur: string | null;
    paroles: string | null | undefined;
    avecBarre: boolean;
    depot: Depot;
    piste: Track | null;
    ondossiers: (liste: readonly string[]) => void;
    onrapport: (r: RapportDeScan) => void;
    onrapportReseau: (r: RapportDeScan) => void;
    onscanEnCours: (id: string | null) => void;
    onerreur: (message: string | null) => void;
    /** « Add a share » : la modale est posée par `App.svelte`, pas ici — le panneau porte
     *  `backdrop-filter`, qui emprisonnerait une `position: fixed` dans ses 360 px. */
    onajouterSource: () => void;
    onoccupe: (occupe: boolean) => void;
  }

  let {
    etat,
    version,
    dossiers,
    sources,
    rapport,
    rapportReseau,
    occupe,
    scanEnCours,
    erreur,
    paroles,
    avecBarre,
    depot,
    piste,
    ondossiers,
    onrapport,
    onrapportReseau,
    onscanEnCours,
    onerreur,
    onajouterSource,
    onoccupe,
  }: Props = $props();

  const ouvert = $derived(panneauOuvert());

  /** Même enveloppe que dans la coquille : occupé, erreur affichée, jamais d'exception
   *  perdue. Elle est passée par rappels pour que l'état reste dans un seul composant. */
  async function avec<T>(action: () => Promise<T>): Promise<T | null> {
    onoccupe(true);
    onerreur(null);
    try {
      return await action();
    } catch (e) {
      onerreur(String(e));
      return null;
    } finally {
      onoccupe(false);
    }
  }

  /** Retirer une piste de la file. On ne renvoie la liste au moteur que si rien ne joue :
   *  `play_tracks` repart de la piste indiquée, donc renvoyer pendant la lecture ferait
   *  redémarrer le morceau en cours. */
  function retirerLaFile(index: number): void {
    const nouvelle = retirerDeLaFile(index);
    if (!etat.en_lecture && nouvelle.length > 0) void lecture.lancer(nouvelle, 0, 'Queue');
  }
</script>

{#if ouvert !== null}
<Panneau lequel={ouvert} sansBarre={!avecBarre} surtitre={ouvert === 'paroles' ? 'FILE TAGS' : undefined}>
    {#if ouvert === 'file'}
      <PanneauFile
        index={etat.index}
        joue={etat.en_lecture && !etat.en_pause}
        onjouer={(i) => void lecture.lancer(file(), i, 'Queue')}
        onretirer={retirerLaFile}
        onviderLaSuite={(f) => {
          // Même règle que le retrait : on ne renvoie au moteur que si rien ne joue, sinon
          // `play_tracks` ferait redémarrer le morceau en cours.
          if (!etat.en_lecture && f.length > 0) void lecture.lancer(f, 0, 'Queue');
        }}
        onfavori={(c) => void basculerLeFavori(c)}
      />
    {:else if ouvert === 'infos'}
      {#if piste}
        <PanneauInfos
          {piste}
          bitPerfect={etat.piste === piste.path ? etat.bit_perfect : null}
          onediter={() => onerreur('Metadata editing is not wired to this panel yet.')}
        />
      {/if}
    {:else if ouvert === 'paroles'}
      <PanneauParoles {paroles} titre={piste?.titre ?? ''} />
    {:else if ouvert === 'egaliseur'}
      <PanneauEgaliseur />
    {:else}
      <PanneauReglages
        {etat}
        {version}
        {dossiers}
        {sources}
        {rapport}
        {rapportReseau}
        {occupe}
        {scanEnCours}
        {erreur}
        {onerreur}
        onajouterDossier={async (chemin) => {
          const liste = await avec(() => depot.ajouterUnDossier(chemin));
          if (liste) ondossiers(liste);
        }}
        onscanner={async () => {
          const r = await avec(() => depot.scanner());
          if (r) onrapport(r);
        }}
        onajouterSource={onajouterSource}
        onmotDePasse={(id, mdp) => void avec(() => depot.enregistrerLeMotDePasse(id, mdp))}
        onscannerSource={async (id) => {
          onscanEnCours(id);
          const r = await avec(() => depot.scannerUneSourceReseau(id));
          onscanEnCours(null);
          if (r) onrapportReseau(r);
        }}
        onperipherique={(id) => void lecture.choisirLaSortie(id)}
        onexclusif={(actif) => void lecture.reglerLExclusif(actif)}
        onvolume={(v) => void lecture.reglerLeVolume(v)}
      />
    {/if}
  </Panneau>
{/if}

