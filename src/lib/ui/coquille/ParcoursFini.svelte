<script lang="ts">
  // L'ÉTAPE 3 du premier lancement : « You're all set », et les trois nombres de V1.
  //
  // **Les nombres sont ceux de la BIBLIOTHÈQUE, pas ceux du rapport de scan.** Le rapport dit
  // ce que le scan a fait (ajoutées, modifiées, disparues) ; cet écran dit ce qu'on a
  // maintenant — et c'est la question qu'on se pose à la fin d'un premier scan. Ils se
  // comptent donc sur les pistes chargées, par les mêmes regroupements que les vues Albums et
  // Artistes : un troisième compte écrit à la main dériverait du leur.
  //
  // **Un scan qui n'a rien trouvé le dit.** Zéro piste après un scan n'est pas un succès
  // discret : c'est le cas le plus probable d'un mauvais dossier choisi, et le seul écran où
  // l'on peut encore le rattraper sans rien connaître de l'application.
  import BoiteParcours from './BoiteParcours.svelte';
  import Bouton from '../composants/Bouton.svelte';
  import { toutesLesPistes } from '../../library/etat.svelte';
  import { grouperEnAlbums, grouperParArtiste } from '../../library/groupement';
  import type { RapportDeScan } from '../../../ipc/client';

  interface Props {
    /** Le rapport du scan, ou `null` s'il a échoué. */
    rapport: RapportDeScan | null;
    /** Rouvrir le choix d'une source : le bouton de secours d'une bibliothèque vide. */
    onautreSource: () => void;
    oncommencer: () => void;
  }

  let { rapport, onautreSource, oncommencer }: Props = $props();

  const pistes = $derived(toutesLesPistes());
  const chiffres = $derived([
    { v: pistes.length, l: 'Tracks' },
    { v: grouperEnAlbums(pistes).length, l: 'Albums' },
    { v: grouperParArtiste(pistes).length, l: 'Artists' },
  ]);
  const vide = $derived(pistes.length === 0);
  /** Les fichiers que le scan n'a pas pu lire. Dits seulement s'il y en a. */
  const illisibles = $derived(rapport?.illisibles ?? 0);
</script>

<BoiteParcours
  etape={3}
  titre={vide ? 'Nothing found yet' : "You're all set"}
  sous={vide
    ? 'Hean did not find any audio file in what you picked.'
    : 'Your library is ready to play.'}
>
  {#snippet enfants()}
    <div class="fin">
      {#if vide}
        <span class="marque rate" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10" /><path d="M12 8v4" /><path d="M12 16h.01" />
          </svg>
        </span>
        <p class="indice">
          Check that the folder holds music files Hean can read — FLAC, ALAC, AIFF, WAV, MP3 —
          and that it is the folder itself, not the drive above it.
        </p>
      {:else}
        <span class="marque" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </span>

        <div class="chiffres">
          {#each chiffres as c (c.l)}
            <span class="chiffre">
              <span class="v">{c.v.toLocaleString('en-US')}</span>
              <span class="l">{c.l}</span>
            </span>
          {/each}
        </div>

        {#if illisibles > 0}
          <!-- Dit, pas caché : des fichiers illisibles expliquent un compte plus bas que prévu. -->
          <p class="indice">
            {illisibles.toLocaleString('en-US')}
            {illisibles === 1 ? 'file' : 'files'} could not be read and were left out.
          </p>
        {/if}
      {/if}
    </div>
  {/snippet}

  {#snippet pied()}
    {#if vide}
      <Bouton variante="primaire" onclick={onautreSource}>Pick another source</Bouton>
      <button type="button" class="plus-tard" onclick={oncommencer}>Continue anyway</button>
    {:else}
      <Bouton variante="primaire" onclick={oncommencer}>Start listening</Bouton>
    {/if}
  {/snippet}
</BoiteParcours>

<style>
  .fin {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--sp-xl);
    text-align: center;
  }

  .marque {
    width: 72px;
    height: 72px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    border: 1px solid var(--color-border-light);
    background: var(--color-bg-surface);
    color: var(--color-accent);
    animation: poser 0.5s var(--ease-out-expo) both;
  }

  .marque svg {
    width: 30px;
    height: 30px;
  }

  .marque.rate {
    color: var(--color-text-muted);
  }

  @keyframes poser {
    from { opacity: 0; transform: scale(0.8); }
    to { opacity: 1; transform: scale(1); }
  }

  .chiffres {
    display: flex;
    gap: var(--sp-2xl);
  }

  .chiffre {
    display: flex;
    flex-direction: column;
    gap: var(--sp-xs);
  }

  .v {
    font-size: var(--fs-page-title);
    font-weight: 600;
    letter-spacing: -0.02em;
  }

  .l {
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  .indice {
    margin: 0;
    max-width: 340px;
    font-size: var(--fs-small);
    line-height: 1.5;
    color: var(--color-text-muted);
  }

  .plus-tard {
    display: block;
    margin: var(--sp-md) auto 0;
    padding: var(--sp-xs) var(--sp-md);
    border-radius: var(--radius-sm);
    font-size: var(--fs-small);
    color: var(--color-text-muted);
    transition: color var(--transition-fast);
  }

  .plus-tard:hover {
    color: var(--color-text);
  }

  @media (prefers-reduced-motion: reduce) {
    .marque {
      animation: none;
    }
  }
</style>
