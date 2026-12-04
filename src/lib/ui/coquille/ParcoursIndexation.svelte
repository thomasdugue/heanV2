<script lang="ts">
  // L'ÉTAPE 2 du premier lancement : « Indexing your library ».
  //
  // ⚠️ **La barre est indéterminée, et c'est le backend qui est en retard sur la planche.**
  // V1 affichait un pourcentage, un compteur « tracks discovered » qui montait et le dossier
  // en cours ; `scan_library` ne rend un rapport qu'à la FIN et n'émet rien pendant. Afficher
  // 40 % sans rien pour le mesurer serait inventer un chiffre, ce qu'INV-28 interdit. Ce qui
  // est montré est donc ce qui est vrai : quelque chose travaille, et sur quoi. C'est le même
  // arbitrage que le bloc « Indexing » de la barre latérale, pris pour la même raison.
  //
  // **On peut partir.** Un scan SMB dure des dizaines de minutes (`ATTENTE_SMB`) : un parcours
  // qui retiendrait l'écran jusqu'au bout enfermerait quelqu'un devant une barre qui tourne
  // pendant quarante minutes (36 min mesurées le 2026-11-25 sur 3 116 pistes, ADR 0016 §3).
  // Le bouton n'annule pas le scan, il rend l'application — l'indexation continue, et le
  // bloc de la barre latérale la montre.
  import BoiteParcours from './BoiteParcours.svelte';
  import Bouton from '../composants/Bouton.svelte';
  import { ATTENTE_SMB } from '../mesures';

  interface Props {
    /** Ce qui est indexé : un chemin de dossier, ou le nom d'une source réseau. */
    quoi: string;
    distant: boolean;
    onpasser: () => void;
  }

  let { quoi, distant, onpasser }: Props = $props();
</script>

<BoiteParcours
  etape={2}
  titre="Indexing your library"
  sous={distant ? 'Hean is reading your share.' : 'This will only take a moment.'}
>
  {#snippet enfants()}
    <div class="travail">
      <span class="anneaux" aria-hidden="true">
        <span class="anneau dehors"></span>
        <span class="anneau dedans"></span>
        <span class="coeur">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" />
          </svg>
        </span>
      </span>

      <!-- `aria-busy` et non une valeur : il n'y a pas de valeur à donner. -->
      <span class="piste" role="progressbar" aria-busy="true" aria-label="Indexing">
        <span class="ruban"></span>
      </span>

      <p class="quoi" data-selectable>{quoi}</p>
      <p class="indice">Reading metadata and extracting artwork…</p>
      {#if distant}
        <p class="indice long">{ATTENTE_SMB}</p>
      {/if}
    </div>
  {/snippet}

  {#snippet pied()}
    <Bouton onclick={onpasser}>{distant ? 'Start listening meanwhile' : 'Continue'}</Bouton>
  {/snippet}
</BoiteParcours>

<style>
  .travail {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--sp-lg);
    text-align: center;
  }

  .anneaux {
    position: relative;
    width: 96px;
    height: 96px;
    display: block;
  }

  .anneau {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    border: 1px solid var(--color-border);
  }

  /* Deux anneaux qui tournent en sens inverse : le mouvement dit « ça travaille » sans
     prétendre dire combien il reste. */
  .anneau.dehors {
    border-top-color: var(--color-accent);
    animation: tourner 1.4s linear infinite;
  }

  .anneau.dedans {
    inset: 14px;
    border-bottom-color: var(--color-accent-muted);
    animation: tourner 2.1s linear infinite reverse;
  }

  .coeur {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--color-text-muted);
  }

  .coeur svg {
    width: 26px;
    height: 26px;
  }

  @keyframes tourner {
    to { transform: rotate(360deg); }
  }

  /* Le ruban TRAVERSE la piste, il ne la remplit pas : une barre qui se remplit annoncerait
     une proportion. */
  .piste {
    position: relative;
    display: block;
    width: 100%;
    height: 2px;
    border-radius: 1px;
    background: var(--color-border);
    overflow: hidden;
  }

  .ruban {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 40%;
    border-radius: 1px;
    background: var(--color-accent);
    animation: traverser 1.6s var(--ease-smooth) infinite;
  }

  @keyframes traverser {
    from { left: -40%; }
    to { left: 100%; }
  }

  .quoi {
    margin: 0;
    max-width: 100%;
    font-family: var(--font-mono);
    font-size: var(--fs-small);
    color: var(--color-text);
    overflow-wrap: anywhere;
  }

  .indice {
    margin: 0;
    font-size: var(--fs-small);
    color: var(--color-text-muted);
  }

  .indice.long {
    line-height: 1.5;
  }

  @media (prefers-reduced-motion: reduce) {
    .anneau,
    .ruban {
      animation: none;
    }
  }
</style>
