<script lang="ts">
  // Le PARCOURS de premier lancement, en trois étapes : où est la musique, l'indexation, le
  // résumé. C'est l'onboarding de V1, dont les six étapes se répartissent ainsi :
  //
  //   V1 étape 1 (choix de la source)        → étape 1, `PremierLancement`
  //   V1 étapes 2, 3, 4 (machine, mot de passe, partage) → la modale `SourceNAS`, qui existe
  //   V1 étape 5 (indexation)                → étape 2, `ParcoursIndexation`
  //   V1 étape 6 (« You're all set »)        → étape 3, `ParcoursFini`
  //
  // Les trois traits de l'indicateur disent donc 1, 2, 3 — comme la planche `Onboard`, et non
  // comme les six de V1 : le chemin du NAS a sa propre progression, dans sa modale.
  //
  // **Ce composant n'enchaîne rien lui-même** : il montre l'étape que `etat/parcours` désigne,
  // et les deux enchaînements vivent dans `premiers-pas.ts`. La raison est que le second part
  // de la coquille (la modale réseau y vit) et ne pourrait pas être écrit ici.
  import ParcoursFini from './ParcoursFini.svelte';
  import ParcoursIndexation from './ParcoursIndexation.svelte';
  import PremierLancement from './PremierLancement.svelte';
  import { parDossierLocal } from './premiers-pas';
  import {
    attendreUneSource,
    fermerLeParcours,
    parcours,
    type EnCours,
  } from '../../etat/parcours.svelte';
  import { nePlusMontrerLaBienvenue } from '../../etat/premier-lancement.svelte';
  import type { Depot } from '../../library/repository';
  import type { RapportDeScan } from '../../../ipc/client';

  interface Props {
    /** Vrai quand l'étape 1 est due : bibliothèque chargée, vide, et aucune source. */
    bienvenue: boolean;
    depot: Depot;
    avec: <T>(action: () => Promise<T>) => Promise<T | null>;
    ondossiers: (liste: readonly string[]) => void;
    onrapport: (rapport: RapportDeScan) => void;
    /** Ouvre la modale réseau : elle vit dans la coquille, pas ici. */
    onreseau: () => void;
    /** Ouvre les réglages — la porte de secours d'un scan qui n'a rien trouvé. */
    onreglages: () => void;
  }

  let { bienvenue, depot, avec, ondossiers, onrapport, onreseau, onreglages }: Props = $props();

  const ou = $derived<EnCours | null>(parcours());

  // Les deux cartes referment la bienvenue AVANT d'ouvrir leur chemin : le voile de l'étape 1
  // est au-dessus des modales, donc la laisser ouverte cacherait la modale réseau. Un parcours
  // commencé ne se reproposera pas au prochain lancement, et c'est voulu.
  function local(): void {
    nePlusMontrerLaBienvenue();
    void parDossierLocal(depot, avec, ondossiers, onrapport);
  }

  function reseau(): void {
    nePlusMontrerLaBienvenue();
    // Dit au parcours qu'une source va arriver : sans ce drapeau, ajouter une source depuis
    // les réglages, trois semaines plus tard, ferait réapparaître l'écran d'indexation.
    attendreUneSource();
    onreseau();
  }

  function finir(): void {
    nePlusMontrerLaBienvenue();
    fermerLeParcours();
  }
</script>

{#if ou?.etape === 'indexation'}
  <ParcoursIndexation quoi={ou.quoi} distant={ou.distant} onpasser={finir} />
{:else if ou?.etape === 'fini'}
  <ParcoursFini
    rapport={ou.rapport}
    onautreSource={() => {
      finir();
      onreglages();
    }}
    oncommencer={finir}
  />
{:else if bienvenue}
  <PremierLancement onlocal={local} onreseau={reseau} onplusTard={nePlusMontrerLaBienvenue} />
{/if}
