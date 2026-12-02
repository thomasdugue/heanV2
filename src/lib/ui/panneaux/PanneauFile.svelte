<script lang="ts">
  // La file d'attente : ce qui joue, puis ce qui suit.
  //
  // **Un menu dit le verbe du lieu où il s'ouvre.** V1 affichait ici le menu de la
  // bibliothèque, inchangé : « Add to queue » sur une piste qui est déjà dans la file, et
  // aucune entrée pour l'en retirer — la seule sortie était un `x` au survol. La ligne porte
  // donc son retrait, et c'est un écart assumé.
  //
  // ⚠️ Retirer ou déplacer une piste renvoie la file entière au moteur, et `play_tracks`
  // repart de la piste indiquée : le morceau en cours redémarrerait. Les deux gestes ne sont
  // donc offerts que sur les pistes **à venir**. Le remaniement à chaud demande une commande
  // du moteur, donc la zone audio — voir le résumé de session.
  import LignePiste from '../composants/LignePiste.svelte';
  import EtatVide from '../composants/EtatVide.svelte';
  import { bibliotheque } from '../../library/etat';
  import { estFavorite } from '../../library/collections.svelte';
  import { file, origineDeLaFile } from '../../etat/file.svelte';

  interface Props {
    /** L'index courant, tel que le MOTEUR le rend. Aucune copie locale à garder en phase. */
    index: number;
    onjouer: (index: number) => void;
    onretirer: (index: number) => void;
    onfavori: (chemin: string) => void;
  }

  let { index, onjouer, onretirer, onfavori }: Props = $props();

  const chemins = $derived(file());
  const pistes = $derived(
    chemins.map((c) => bibliotheque.parChemin.get(c)).filter((p) => p !== undefined),
  );

  function auClic(e: MouseEvent): void {
    const cible = e.target as HTMLElement | null;
    const porteur = cible?.closest<HTMLElement>('[data-action]');
    const ligne = cible?.closest<HTMLElement>('[data-index]');
    if (!porteur || !ligne) return;
    const i = Number(ligne.dataset.index);
    if (porteur.dataset.action === 'retirer') onretirer(i);
    else if (porteur.dataset.action === 'favori') onfavori(chemins[i] ?? '');
    else onjouer(i);
  }
</script>

{#if pistes.length === 0}
  <EtatVide
    titre="The queue is empty"
    cause="Playing an album or a playlist fills it. Tracks you add with « Add to queue » land here too."
  />
{:else}
  <p class="origine">{origineDeLaFile()}</p>
  <!-- La délégation vaut aussi ici : la file peut faire dix mille pistes si on lui envoie la
       bibliothèque entière, et c'est exactement ce que « Play all » fait. -->
  <div class="liste" onclick={auClic} role="presentation">
    {#each pistes as piste, i (chemins[i])}
      <div class="rang" class:passee={i < index}>
        <LignePiste
          {piste}
          numero={i + 1}
          index={i}
          enLecture={i === index}
          favorite={estFavorite(piste.path)}
          avecRetrait={i > index}
        />
      </div>
    {/each}
  </div>
{/if}

<style>
  .origine {
    margin: 0;
    padding: var(--sp-md) var(--sp-lg) var(--sp-sm);
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  .liste {
    padding-bottom: var(--sp-base);
  }

  /* Ce qui est déjà passé s'efface un peu : la file se lit de haut en bas, et l'œil doit
     trouver ce qui vient. Pas en dessous du plancher de lisibilité pour autant — les
     libellés de la file étaient parmi les gris que la revue a remontés. */
  .rang.passee {
    opacity: 0.55;
  }
</style>
