<script lang="ts">
  // La section « Keyboard shortcuts » : les treize actions, leur touche, et la réassignation.
  //
  // La table, les défauts et l'écouteur unique vivent dans `ui/raccourcis.svelte.ts` ; cet
  // écran ne fait que montrer et capturer. C'est la même frontière que partout ailleurs ici :
  // le composant dessine, le module décide.
  //
  // **La capture passe en phase de CAPTURE, et c'est mécanique.** L'écouteur global des
  // raccourcis est posé sur `window` en phase de remontée ; un écouteur de capture sur la même
  // cible passe avant lui, et `stopPropagation()` l'empêche d'arriver — sans quoi appuyer sur
  // ⎵ pour l'assigner mettrait la lecture en pause au passage, et appuyer sur ⌘, fermerait le
  // panneau qu'on est en train de régler.
  //
  // **Une combinaison déjà prise est RETIRÉE à son propriétaire** (c'est `changerLeRaccourci`
  // qui le fait), et l'écran le dit : une touche qui en déclenche deux, ou une seule au hasard
  // de l'ordre de la table, est pire que la touche qu'on vient de perdre.
  import { onDestroy } from 'svelte';

  import Bouton from '../composants/Bouton.svelte';
  import {
    changerLeRaccourci,
    combinaison,
    dejaPrise,
    ecrireLaTouche,
    raccourcis,
    reinitialiserLesRaccourcis,
    type Action,
  } from '../raccourcis.svelte';

  /** L'identifiant de l'action en attente d'une frappe. `null` = rien en capture. */
  let enCapture = $state<string | null>(null);
  /** Ce qu'on vient de retirer à une autre action, pour le dire. */
  let deplacee = $state<string | null>(null);

  /** Les touches qui ne sont pas une combinaison à elles seules. */
  const MODIFICATEURS = new Set(['MetaLeft', 'MetaRight', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight']);

  let ecouteur: ((e: KeyboardEvent) => void) | null = null;

  function arreterLaCapture(): void {
    if (ecouteur) window.removeEventListener('keydown', ecouteur, true);
    ecouteur = null;
    enCapture = null;
  }

  function capturer(action: Action): void {
    arreterLaCapture();
    deplacee = null;
    enCapture = action.id;
    ecouteur = (e: KeyboardEvent): void => {
      // ⌘ seul n'est pas un raccourci : on attend la touche qui l'accompagne.
      if (MODIFICATEURS.has(e.code)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        arreterLaCapture();
        return;
      }
      const touche = combinaison(e);
      const autre = dejaPrise(touche, action.id);
      changerLeRaccourci(action.id, touche);
      deplacee = autre ? `${ecrireLaTouche(touche)} was on “${autre.libelle}” — that action has no key now.` : null;
      arreterLaCapture();
    };
    window.addEventListener('keydown', ecouteur, true);
  }

  // Le panneau peut être fermé en pleine capture : sans ça, l'écouteur resterait posé sur la
  // fenêtre et volerait les touches de toute l'application.
  onDestroy(arreterLaCapture);
</script>

<section>
  <h3>Keyboard shortcuts</h3>

  <ul>
    {#each raccourcis() as r (r.action.id)}
      <li>
        <span class="lab">{r.action.libelle}</span>
        <button
          type="button"
          class="touche"
          class:capture={enCapture === r.action.id}
          class:change={r.change}
          title={enCapture === r.action.id ? 'Press a key, or Esc to cancel' : 'Click to edit'}
          onclick={() => capturer(r.action)}
        >
          {enCapture === r.action.id ? 'Press a key…' : ecrireLaTouche(r.touche)}
        </button>
      </li>
    {/each}
  </ul>

  {#if deplacee}
    <p class="desc">{deplacee}</p>
  {/if}

  <!-- « Reset shortcuts » de la planche. Il efface les écarts, donc chaque action retrouve le
       défaut du code du jour — et pas celui du jour où on avait enregistré. -->
  <div class="actions">
    <Bouton
      onclick={() => {
        arreterLaCapture();
        deplacee = null;
        reinitialiserLesRaccourcis();
      }}
    >
      Reset shortcuts
    </Bouton>
  </div>

  <p class="desc">
    These work inside Hean's window. The keyboard's own media keys (⏯ ⏭ ⏮) are not wired yet —
    they need macOS's command center, which is a change to the audio side of the app.
  </p>
</section>

<style>
  section {
    padding: var(--sp-lg);
    display: flex;
    flex-direction: column;
    gap: var(--sp-md);
    border-bottom: 1px solid var(--glass-border);
  }

  h3 {
    margin: 0;
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.16em;
    text-transform: uppercase;
    font-weight: 400;
    color: var(--color-text-muted);
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: var(--sp-xs);
  }

  li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--sp-base);
    min-height: 26px;
  }

  .lab {
    font-size: var(--fs-body);
    color: var(--color-text-secondary);
  }

  .desc {
    margin: 0;
    font-size: var(--fs-body);
    line-height: 1.6;
    color: var(--color-text-muted);
  }

  /* La touche est en chasse fixe et alignée à droite : treize lignes de glyphes de largeurs
     différentes se lisent en colonne, pas en escalier. */
  .touche {
    flex: 0 0 auto;
    min-width: 72px;
    padding: 3px var(--sp-sm);
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border-light);
    background: var(--color-bg-light);
    color: var(--color-text);
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    text-align: center;
    cursor: pointer;
  }

  .touche:hover {
    border-color: var(--color-border-muted);
  }

  .touche:focus-visible {
    outline: 1px solid var(--color-accent);
    outline-offset: 1px;
  }

  /* En capture, le bouton DIT qu'il attend : sans ce changement visible, une fenêtre qui ne
     réagit plus aux raccourcis ressemble à une fenêtre bloquée. */
  .touche.capture {
    border-color: var(--color-accent);
    color: var(--color-accent);
  }

  /* Une touche réassignée n'est pas un défaut : la pastille le dit sans mot. */
  .touche.change::after {
    content: '•';
    margin-left: 4px;
    color: var(--color-accent);
  }

  .actions {
    display: flex;
    gap: var(--sp-sm);
  }
</style>
