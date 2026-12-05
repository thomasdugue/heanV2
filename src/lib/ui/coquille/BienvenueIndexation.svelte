<script lang="ts">
  // L'indexation du premier scan — et la seule panne de l'application qui n'avait aucune
  // sortie.
  //
  // **C'est l'écart 19.** L'étape d'indexation de V1 n'écoutait que `scan_progress` et
  // `scan_complete` (`onboarding.js` 848-905) : aucun écouteur d'erreur, aucun délai de garde,
  // aucun bouton — ni retour, ni fermeture. Un NAS qui s'endort pendant le premier scan est le
  // cas le plus banal du produit, et l'écran restait là, le compteur figé, définitivement.
  //
  // **Rien n'est annoncé en pourcentage, et ce n'est pas une paresse.** `scan_network_source`
  // ne rend un rapport qu'à la FIN et n'émet rien pendant : afficher 40 % serait inventer un
  // chiffre, ce qu'INV-28 interdit. `Indexation.svelte` a tranché la même question de la même
  // façon pour la barre latérale. Ce qui est montré est donc ce qui est vrai : quelque chose
  // travaille, depuis combien de temps, et sur quoi.
  //
  // **Aucune durée n'est promise non plus.** Le scan du NAS de Thomas a pris 36 min, mesurées
  // le 2026-11-25 sur 3 116 pistes — un chiffre qui ne dit rien du NAS de quelqu'un d'autre.
  // V1 annonçait « environ deux minutes » — estimées, jamais mesurées, et écrites avant que
  // le scan n'ait tourné une seule fois. C'est la faute qui a fait naître INV-28, et on ne la
  // réécrit pas en l'actualisant.
  import Bouton from '../composants/Bouton.svelte';
  import BlocErreur from '../composants/BlocErreur.svelte';
  import type { Parcours } from './bienvenue.svelte';

  interface Props {
    parcours: Parcours;
    /** Garder ce qui a été lu et sortir du parcours. */
    ongarder: () => void;
  }

  let { parcours: p, ongarder }: Props = $props();

  // La période du compteur : une seconde, ni mesurée ni estimée — c'est le pas d'un affichage.
  const PERIODE = 1000;

  let depuis = $state(Date.now());
  let maintenant = $state(Date.now());

  $effect(() => {
    // Le compteur ne tourne que pendant le scan : figé sur l'écran de panne, il donnerait
    // l'impression que quelque chose travaille encore.
    if (p.panne() !== null) return;
    depuis = Date.now();
    maintenant = Date.now();
    const bat = setInterval(() => (maintenant = Date.now()), PERIODE);
    return () => clearInterval(bat);
  });

  const ecoule = $derived(Math.max(0, Math.floor((maintenant - depuis) / 1000)));
  const horloge = $derived(
    `${Math.floor(ecoule / 60)}:${String(ecoule % 60).padStart(2, '0')}`,
  );
</script>

{#if p.dit() !== null}
  <BlocErreur cause={p.dit()?.cause ?? ''} geste={p.dit()?.geste ?? ''} brut={p.brut() ?? ''}>
    {#snippet issue()}
      <Bouton variante="primaire" onclick={() => void p.indexer()} desactive={p.occupe()}>
        {p.occupe() ? 'Scanning…' : 'Scan again'}
      </Bouton>
      <Bouton onclick={ongarder}>Keep what was read</Bouton>
    {/snippet}
  </BlocErreur>
{:else}
  <div class="travail">
    <span class="piste" aria-hidden="true"><span class="ruban"></span></span>
    <p class="quoi" data-selectable>//{p.hote()}/{p.partage()}{p.cheminChoisi()}</p>
    <p class="combien">
      Reading the tags of every file on the share.
      <span class="horloge">{horloge}</span>
      elapsed, counted here.
    </p>
  </div>
{/if}

<style>
  .travail {
    display: flex;
    flex-direction: column;
    gap: var(--sp-md);
  }

  /* Indéterminée : un ruban qui traverse la piste, et qui ne la remplit pas. Voir l'en-tête,
     et `Indexation.svelte` qui porte la même décision pour la barre latérale. */
  .piste {
    position: relative;
    height: 2px;
    border-radius: 1px;
    overflow: hidden;
    background: var(--color-bg-active);
  }

  .ruban {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 40%;
    border-radius: 1px;
    background: var(--ruban-carrousel);
    animation: traverser 1.6s var(--ease-smooth) infinite;
  }

  @keyframes traverser {
    from { left: -40%; }
    to { left: 100%; }
  }

  .quoi {
    margin: 0;
    font-family: var(--font-mono);
    font-size: var(--fs-small);
    color: var(--color-text);
    word-break: break-all;
  }

  .combien {
    margin: 0;
    font-size: var(--fs-body);
    line-height: 1.6;
    color: var(--color-text-muted);
  }

  .horloge {
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
    color: var(--color-text);
  }

  @media (prefers-reduced-motion: reduce) {
    .ruban {
      animation: none;
      left: 0;
      width: 100%;
      opacity: 0.4;
    }
  }
</style>
