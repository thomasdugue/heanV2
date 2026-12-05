<script lang="ts">
  // Un état vide est un état comme un autre : un titre, une cause probable, une issue.
  //
  // Deux culs-de-sac mesurés dans V1 : la recherche réseau qui ne trouve rien laisse
  // « Scanning network… » tourner sans fin, et l'étape d'indexation n'écoute ni erreur ni
  // délai de garde, sans aucun bouton. Un écran qui explique sans offrir de sortie est un
  // cul-de-sac avec de la politesse.
  import type { Snippet } from 'svelte';

  interface Props {
    titre: string;
    /** Pourquoi c'est vide, en une phrase. Jamais « Aucun résultat » tout seul. */
    cause?: string;
    /** L'issue. Obligatoire dans l'esprit, optionnelle dans le type : certains vides sont
     *  des conséquences d'un choix de l'utilisateur, qui sait déjà comment en sortir. */
    issue?: Snippet;
  }

  let { titre, cause, issue }: Props = $props();
</script>

<div class="vide">
  <p class="titre">{titre}</p>
  {#if cause}<p class="cause">{cause}</p>{/if}
  {#if issue}<div class="issue">{@render issue()}</div>{/if}
</div>

<style>
  .vide {
    padding: var(--sp-3xl) var(--sp-xl);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--sp-md);
    text-align: center;
  }

  .titre {
    margin: 0;
    font-size: var(--fs-subheading);
    color: var(--color-text);
  }

  .cause {
    margin: 0;
    max-width: 44ch;
    font-size: var(--fs-body);
    line-height: 1.6;
    color: var(--color-text-muted);
  }

  .issue {
    margin-top: var(--sp-sm);
  }
</style>
