<script lang="ts">
  // Les favoris : un écran, parce qu'un état qu'on pose sur chaque ligne doit pouvoir se
  // relire quelque part. V1 n'en avait pas — c'est un écart assumé, et il est petit.
  import LignePiste from '../composants/LignePiste.svelte';
  import ListeVirtuelle from '../composants/ListeVirtuelle.svelte';
  import EnteteVue from './EnteteVue.svelte';
  import EtatVide from '../composants/EtatVide.svelte';
  import { toutesLesPistes } from '../../library/etat.svelte';
  import { favorisChemins } from '../../library/collections.svelte';
  import { gestes } from '../gestes';
  import { saisir } from '../glisser.svelte';
  import { compte } from '../affichage';

  interface Props {
    enLecture: string | null;
  }

  let { enLecture }: Props = $props();

  const pistes = $derived(toutesLesPistes().filter((p) => favorisChemins().has(p.path)));

  function auGeste(action: string, index: number, e: MouseEvent): void {
    const piste = pistes[index];
    if (!piste) return;
    if (action === 'favori') gestes.basculerFavori(piste.path);
    else if (action === 'file') gestes.ajouterALaFile([piste]);
    else if (action === 'menu') gestes.ouvrirLeMenu({ genre: 'piste', pistes: [piste], index }, e);
    else if (e.detail >= 2) gestes.jouer(pistes, index, 'Favorites');
  }
</script>

<EnteteVue titre="Favorites" compte={compte(pistes.length, 'track')} />

{#if pistes.length === 0}
  <EtatVide
    titre="No favorites yet"
    cause="The heart on the left of any track row puts it here."
  />
{:else}
  <ListeVirtuelle
    total={pistes.length}
    rendu={rendu}
    onaction={auGeste}
    onmenu={(index, e) => {
      const piste = pistes[index];
      if (piste) gestes.ouvrirLeMenu({ genre: 'piste', pistes: [piste], index }, e);
    }}
    onsaisir={(index, e) => {
      const piste = pistes[index];
      if (piste) saisir([piste], e);
    }}
  />
{/if}

{#snippet rendu(index: number)}
  {@const piste = pistes[index]}
  {#if piste}
    <LignePiste {piste} numero={index + 1} {index} enLecture={piste.path === enLecture} favorite />
  {/if}
{/snippet}
