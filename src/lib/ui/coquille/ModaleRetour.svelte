<script lang="ts">
  // « Give feedback » : la modale de la planche `Main`, jusqu'à une issue GitHub.
  //
  // **Posée par `App.svelte` et pas par l'accueil** — INV-31 : une surface portant
  // `backdrop-filter` devient le bloc conteneur de ses descendants en `position: fixed`.
  //
  // **Deux écarts assumés**, parce que la planche promet ce que l'application n'a pas :
  //   1. « Attach recent logs — last ~200 KB » devient « Attach diagnostics ». heanV2
  //      journalise sur la sortie standard et n'écrit AUCUN fichier : il n'y a rien à joindre.
  //      Ce qui part est montré en clair, ce qui vaut mieux qu'un bloc opaque qu'on accepte
  //      sans le lire.
  //   2. Le champ e-mail de la planche n'était relié à rien (`value` sans `onInput`).
  import Modale from '../composants/Modale.svelte';
  import { sendFeedback, type EtatLecture } from '../../../ipc/client';

  interface Props {
    version: string | null;
    etat: EtatLecture;
    /** Combien de pistes la bibliothèque porte : le chiffre le plus utile d'un rapport. */
    pistes: number;
    onfermer: () => void;
    /** Ce qu'on dit après l'envoi. L'avis vit au niveau de la coquille. */
    onenvoye: (message: string) => void;
  }

  let { version, etat, pistes, onfermer, onenvoye }: Props = $props();

  const GENRES = ['Bug', 'Feature', 'UX', 'Other'] as const;
  const SEVERITES = ['Blocker', 'High', 'Medium', 'Low'] as const;
  const MAX_TITRE = 80;

  let genre = $state<(typeof GENRES)[number]>('Bug');
  let severite = $state<(typeof SEVERITES)[number]>('Medium');
  let titre = $state('');
  let description = $state('');
  let email = $state('');
  let joindre = $state(true);
  let envoi = $state(false);
  let echec = $state<string | null>(null);

  /** Ce que « Attach diagnostics » envoie, en clair. Rien d'autre ne part. */
  const diagnostics = $derived(
    [
      `Hean ${version ?? 'unknown'}`,
      `Platform: ${navigator.userAgent}`,
      `Library: ${pistes.toLocaleString('en-US')} tracks`,
      `Output: ${etat.peripherique === '' ? 'none' : etat.peripherique}`,
      etat.source_hz > 0
        ? `Stream: ${etat.source_bits} bit / ${etat.source_hz} Hz → ${etat.sortie_hz} Hz, bit perfect ${etat.bit_perfect ? 'yes' : 'no'}`
        : 'Stream: nothing playing',
      // Les famines sont le chiffre qui dit « le son a sauté » : c'est la première chose
      // qu'on veut savoir d'un rapport sur la lecture, et personne ne pense à la donner.
      `Buffer underruns since launch: ${etat.famines}`,
      `Exclusive mode: ${etat.mode_exclusif ? 'on' : 'off'}`,
    ].join('\n'),
  );

  const pret = $derived(titre.trim() !== '' && description.trim() !== '' && !envoi);

  async function envoyer(): Promise<void> {
    if (!pret) return;
    envoi = true;
    echec = null;
    try {
      await sendFeedback({
        genre,
        titre: titre.trim(),
        description: description.trim(),
        email: email.trim() === '' ? null : email.trim(),
        severite: genre === 'Bug' ? severite : null,
        diagnostics: joindre ? diagnostics : null,
      });
      onenvoye('Sent — it opens an issue on GitHub.');
      onfermer();
    } catch (e) {
      // L'échec reste DANS la modale : ce qui vient d'être écrit ne doit pas disparaître
      // parce que le réseau a refusé. C'est la faute que V1 faisait avec ses toasts.
      echec = String(e instanceof Error ? e.message : e);
    } finally {
      envoi = false;
    }
  }
</script>

<Modale titre="Beta feedback" largeur={460} {onfermer}>
  <div class="corps">
    <span class="legende">Type</span>
    <div class="choix" role="radiogroup" aria-label="Type">
      {#each GENRES as g (g)}
        <button type="button" role="radio" aria-checked={genre === g} class:actif={genre === g} onclick={() => (genre = g)}>
          {g}
        </button>
      {/each}
    </div>

    <span class="legende">
      Summary <span class="requis">*</span>
      <span class="compteur" class:limite={titre.length >= MAX_TITRE}>{titre.length}/{MAX_TITRE}</span>
    </span>
    <input type="text" maxlength={MAX_TITRE} placeholder="One-line summary…" aria-label="Summary" bind:value={titre} />

    <span class="legende">Description <span class="requis">*</span></span>
    <textarea
      rows="5"
      aria-label="Description"
      placeholder="Steps to reproduce, expected vs actual behaviour…"
      bind:value={description}
    ></textarea>

    <span class="legende">
      Email
      <span class="note">optional — so Thomas can follow up</span>
    </span>
    <input type="email" placeholder="you@example.com" aria-label="Email" bind:value={email} />

    {#if genre === 'Bug'}
      <span class="legende">Severity</span>
      <div class="choix" role="radiogroup" aria-label="Severity">
        {#each SEVERITES as s (s)}
          <button type="button" role="radio" aria-checked={severite === s} class:actif={severite === s} onclick={() => (severite = s)}>
            {s}
          </button>
        {/each}
      </div>
    {/if}

    <div class="joindre">
      <span class="dit">
        <span class="l1">Attach diagnostics</span>
        <span class="l2">Version, output device, stream format, buffer underruns — shown below</span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={joindre}
        aria-label="Attach diagnostics"
        class="interrupteur"
        class:on={joindre}
        onclick={() => (joindre = !joindre)}
      >
        <span class="pastille" aria-hidden="true"></span>
      </button>
    </div>

    {#if joindre}
      <pre class="diag" data-selectable>{diagnostics}</pre>
    {/if}

    {#if echec}
      <p class="echec" role="alert">{echec}</p>
    {/if}

    <div class="boutons">
      <button type="button" class="second" onclick={onfermer}>Cancel</button>
      <button type="button" class="premier" disabled={!pret} onclick={() => void envoyer()}>
        {envoi ? 'Sending…' : 'Send'}
      </button>
    </div>
  </div>
</Modale>

<style>
  .corps {
    display: flex;
    flex-direction: column;
  }

  /* 9 px, interlettrage 0,2 em : la mesure de la planche. C'est sous le plancher de 10 px du
     système de design, et c'est noté — les 242 textes sous 10 px sont une décision que Thomas
     n'a pas tranchée, donc on suit la planche au lieu de trancher à sa place. */
  .legende {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--sp-sm);
    margin-bottom: 7px;
    font-family: var(--font-mono);
    font-size: 9px;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  .requis { color: var(--color-error-muted); }

  .note,
  .compteur {
    font-size: var(--fs-caption);
    letter-spacing: normal;
    text-transform: none;
    color: var(--color-text-muted);
    font-variant-numeric: tabular-nums;
  }

  .compteur.limite { color: var(--color-error-muted); }

  .choix {
    display: flex;
    gap: 6px;
    margin-bottom: 18px;
  }

  .choix button {
    flex: 1;
    padding: 7px 0;
    border-radius: var(--radius-sm);
    border: 1px solid var(--color-border-light);
    color: var(--color-text-muted);
    font-size: var(--fs-body);
    transition:
      color var(--transition-fast),
      border-color var(--transition-fast),
      background-color var(--transition-fast);
  }

  .choix button:hover { color: var(--color-text); border-color: var(--color-border-muted); }

  .choix button.actif {
    background: var(--glass-hi);
    border-color: var(--color-accent);
    color: var(--color-text);
  }

  input,
  textarea {
    width: 100%;
    box-sizing: border-box;
    margin-bottom: 18px;
    padding: var(--sp-md) 14px;
    background: var(--color-bg);
    border: 1px solid var(--color-border-light);
    border-radius: var(--radius-md);
    color: var(--color-text);
    font-family: inherit;
    font-size: var(--fs-subheading);
    outline: none;
    transition: border-color var(--transition-normal);
  }

  textarea {
    resize: vertical;
    line-height: 1.5;
  }

  input:focus,
  textarea:focus {
    border-color: var(--glass-hi);
  }

  input::placeholder,
  textarea::placeholder {
    color: var(--color-text-muted);
  }

  .joindre {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--sp-base);
    padding: 11px 13px;
    border-radius: 6px;
    background: var(--glass-xs);
  }

  .dit {
    display: flex;
    flex-direction: column;
    gap: 3px;
    flex: 1 1 auto;
    min-width: 0;
  }

  .l1 {
    font-size: var(--fs-body);
    color: var(--color-accent-hover);
  }

  .l2 {
    font-size: var(--fs-caption);
    color: var(--color-text-muted);
  }

  .interrupteur {
    position: relative;
    width: 36px;
    height: 20px;
    flex: 0 0 auto;
    border-radius: 20px;
    background: var(--color-bg-surface);
    border: 1px solid var(--color-border-light);
    transition: border-color var(--transition-normal);
  }

  .interrupteur.on { border-color: var(--color-accent); }

  .pastille {
    position: absolute;
    left: 2px;
    top: 2px;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--color-text-muted);
    transition:
      transform 180ms var(--ease-smooth),
      background-color 180ms ease;
  }

  .interrupteur.on .pastille {
    transform: translateX(16px);
    background: var(--color-accent);
  }

  .diag {
    margin: var(--sp-md) 0 0;
    padding: var(--sp-md);
    max-height: 140px;
    overflow-y: auto;
    border-radius: 6px;
    background: var(--color-bg);
    border: 1px solid var(--color-border);
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    line-height: 1.5;
    color: var(--color-text-muted);
    white-space: pre-wrap;
    word-break: break-word;
  }

  .echec {
    margin: var(--sp-md) 0 0;
    padding: 10px var(--sp-md);
    border-radius: 6px;
    background: color-mix(in srgb, var(--color-error) 10%, transparent);
    border: 1px solid color-mix(in srgb, var(--color-error) 35%, transparent);
    font-size: var(--fs-body);
    line-height: 1.45;
    color: var(--color-error-muted);
  }

  .boutons {
    display: flex;
    justify-content: flex-end;
    gap: var(--sp-sm);
    margin-top: 18px;
  }

  .premier {
    background: var(--color-accent);
    color: var(--color-bg);
    padding: 10px 18px;
    font-size: var(--fs-label);
    font-weight: 500;
    border-radius: var(--radius-md);
    transition:
      background-color var(--transition-fast),
      opacity var(--transition-fast),
      transform 0.1s ease;
  }

  .premier:disabled {
    opacity: 0.35;
    cursor: default;
  }

  .premier:hover:not(:disabled) { background: var(--color-accent-hover); transform: translateY(-1px); }
  .premier:active:not(:disabled) { transform: translateY(0) scale(0.97); }

  .second {
    padding: 10px 18px;
    font-size: var(--fs-label);
    font-weight: 500;
    border: 1px solid var(--color-border-light);
    border-radius: var(--radius-md);
    color: var(--color-text-muted);
    transition:
      color var(--transition-fast),
      border-color var(--transition-fast);
  }

  .second:hover {
    color: var(--color-text);
    border-color: var(--color-accent);
  }

  @media (prefers-reduced-motion: reduce) {
    .pastille,
    .premier,
    .premier:hover:not(:disabled) {
      transition: none;
      transform: none;
    }
  }
</style>
