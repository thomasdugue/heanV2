<script lang="ts">
  // Le bloc d'indexation du bas de la barre latérale, tel que la planche `Main` le pose.
  //
  // C'est lui qui portait l'écart le plus grand : la planche range les cinq compteurs et
  // « Add content » DANS un bloc « Indexing » qui se replie, avec une pastille d'état, un
  // bouton de réindexation et un bouton d'ajout de dossier. La version d'avant avait les cinq
  // compteurs et le bouton, posés nus, sans le bloc ni aucun de ses trois contrôles.
  //
  // **La barre de progression est indéterminée, et c'est la planche qui est en avance sur le
  // backend.** Elle dessine une barre remplie à un pourcentage et un compteur de fichiers ;
  // `scan_library` ne rend un rapport qu'à la FIN et n'émet rien pendant. Afficher 40 % sans
  // rien pour le mesurer serait inventer un chiffre — exactement ce qu'INV-28 interdit. Ce qui
  // est montré est donc ce qui est vrai : quelque chose travaille, et sur quoi.
  import ResumeBibliotheque from './ResumeBibliotheque.svelte';
  import { toutesLesPistes, estChargee } from '../../library/etat.svelte';

  interface Props {
    /** Le scan en cours, s'il y en a un. */
    scanEnCours?: string | null;
    repliee: boolean;
    onajouter: () => void;
    onreindexer: () => void;
  }

  let { scanEnCours = null, repliee, onajouter, onreindexer }: Props = $props();

  // Déplié par défaut : c'est l'état de la planche, et c'est là que vivent les cinq chiffres
  // et la seule porte vers les réglages qui ne dépende pas de la lecture.
  let deplie = $state(true);

  const scanne = $derived(scanEnCours !== null);
  const vide = $derived(estChargee() && toutesLesPistes().length === 0);
</script>

<div class="bloc">
  <div class="tete">
    <span class="pastille" class:scanne class:vide aria-hidden="true"></span>
    <span class="libelle titre">Indexing</span>
    <span class="libelle actions">
      {#if scanne}
        <!-- Indéterminée : voir l'en-tête. Le ruban traverse la piste, il ne la remplit pas. -->
        <span class="piste" aria-hidden="true"><span class="ruban"></span></span>
      {:else}
        <button type="button" class="bouton" title="Reindex" aria-label="Reindex" onclick={onreindexer}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
            <path d="M21 3v5h-5" />
          </svg>
        </button>
      {/if}
      <button type="button" class="bouton" title="Add folder" aria-label="Add folder" onclick={onajouter}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 5v14" /><path d="M5 12h14" />
        </svg>
      </button>
      <button
        type="button"
        class="bouton chevron"
        class:ferme={!deplie}
        title="Show or hide details"
        aria-label="Show or hide details"
        aria-expanded={deplie}
        onclick={() => (deplie = !deplie)}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
    </span>
  </div>

  {#if scanne && !repliee}
    <div class="encours">
      <span class="quoi">{scanEnCours}</span>
      <span class="piste large" aria-hidden="true"><span class="ruban"></span></span>
    </div>
  {/if}

  {#if deplie && !scanne}
    <ResumeBibliotheque onajouter={onajouter} />
  {/if}
</div>

<style>
  /* `14px 0 4px` et la bordure à 4 % : les mesures de la planche. La bordure est `glass-lo`
     et non `glass-border` — 0,04 et non 0,06 — parce que c'est un séparateur interne, pas le
     contour d'une surface. */
  .bloc {
    flex: 0 0 auto;
    padding: var(--sp-md) 0 var(--sp-xs);
    border-top: 1px solid var(--glass-lo);
  }

  .tete {
    display: flex;
    align-items: center;
    gap: var(--sp-sm);
    padding: 0 var(--sp-md) 10px;
  }

  /* Verte au repos, blanche et battante pendant un scan, grise quand il n'y a rien à
     indexer. La couleur dit l'état sans qu'on lise le mot à côté. */
  .pastille {
    width: 6px;
    height: 6px;
    flex: 0 0 auto;
    border-radius: 50%;
    background: var(--color-green);
  }

  .pastille.scanne {
    background: var(--color-accent);
    animation: pouls 1.6s var(--ease-smooth) infinite;
  }

  .pastille.vide {
    background: var(--color-bg-muted);
  }

  @keyframes pouls {
    0%, 100% { opacity: 0.25; }
    50% { opacity: 1; }
  }

  .titre {
    flex: 1 1 auto;
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  .actions {
    display: flex;
    align-items: center;
    gap: 2px;
  }

  .bouton {
    width: 20px;
    height: 20px;
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 3px;
    color: var(--color-text-muted);
    transition:
      color var(--transition-fast),
      background-color var(--transition-fast);
  }

  .bouton svg { width: 13px; height: 13px; }

  .bouton.chevron svg { width: 12px; height: 12px; }

  .bouton:hover {
    color: var(--color-text);
    background: var(--glass-md);
  }

  .chevron svg {
    transition: transform var(--transition-normal) var(--ease-smooth);
  }

  .chevron.ferme svg {
    transform: rotate(-90deg);
  }

  .piste {
    width: 38px;
    height: 3px;
    margin-right: var(--sp-xs);
    border-radius: 2px;
    background: var(--color-border);
    overflow: hidden;
  }

  .piste.large {
    display: block;
    width: 100%;
    margin: 7px 0 0;
  }

  .ruban {
    display: block;
    width: 40%;
    height: 100%;
    border-radius: 2px;
    background: var(--color-accent);
    animation: va-et-vient 1.4s var(--ease-smooth) infinite;
  }

  @keyframes va-et-vient {
    0% { transform: translateX(-100%); }
    100% { transform: translateX(250%); }
  }

  .encours {
    padding: 0 var(--sp-md) var(--sp-md);
  }

  .quoi {
    display: block;
    font-size: var(--fs-small);
    color: var(--color-text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  @media (prefers-reduced-motion: reduce) {
    .pastille.scanne { animation: none; opacity: 1; }
    .ruban { animation: none; width: 100%; }
    .chevron svg { transition: none; }
  }
</style>
