<script lang="ts">
  // Un échec se raconte en trois temps : la cause, le geste, puis la ligne brute — repliée.
  //
  // V1 ne faisait que le troisième : `showToast('Connection failed: ' + e)`, un bandeau qui
  // disparaît en portant le texte de libsmbclient. Mot de passe faux, serveur éteint et
  // partage interdit donnaient exactement le même message. La panne la plus probable du
  // produit était la moins expliquée de l'application.
  //
  // **Pas de fond rouge.** Fond blanc à 4 %, bordure d'un cran plus forte que celle d'un
  // bandeau d'information, et seuls le titre et son icône en `color-error-muted`. Une
  // surface rouge dans une interface qui n'a que deux couleurs crie plus fort que ce qu'elle
  // annonce : un mot de passe refusé n'est pas une alarme.
  import type { Snippet } from 'svelte';

  interface Props {
    /** La cause, en une ligne, nommant la machine. « 192.168.1.42 refused this user ». */
    cause: string;
    /** Le geste : où aller, quoi vérifier. */
    geste?: string;
    /** Ce que le backend a réellement renvoyé. Jamais supprimé : c'est la seule trace
     *  utilisable dans un rapport de bug. */
    brut?: string;
    /** Au moins un bouton, et il doit faire avancer. */
    issue?: Snippet;
  }

  let { cause, geste, brut, issue }: Props = $props();
  let deplie = $state(false);
</script>

<div class="bloc" role="alert">
  <p class="cause">
    <span class="ico" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 8v4" />
        <path d="M12 16h.01" />
      </svg>
    </span>
    {cause}
  </p>
  {#if geste}<p class="geste">{geste}</p>{/if}
  {#if brut}
    <button type="button" class="repli" aria-expanded={deplie} onclick={() => (deplie = !deplie)}>
      {deplie ? 'Hide technical detail' : 'Technical detail'}
    </button>
    {#if deplie}<pre class="brut" data-selectable>{brut}</pre>{/if}
  {/if}
  {#if issue}<div class="issue">{@render issue()}</div>{/if}
</div>

<style>
  .bloc {
    background: var(--glass-lo);
    border: 1px solid var(--color-border-muted);
    border-radius: var(--radius-md);
    padding: var(--sp-base);
    display: flex;
    flex-direction: column;
    gap: var(--sp-sm);
  }

  .cause {
    margin: 0;
    display: flex;
    align-items: flex-start;
    gap: var(--sp-sm);
    font-size: var(--fs-label);
    font-weight: 500;
    color: var(--color-error-muted);
  }

  .ico svg {
    width: 16px;
    height: 16px;
    display: block;
    margin-top: 1px;
  }

  /* Le texte explicatif est en gris clair, jamais en rouge : le rouge nomme la panne, il ne
     colore pas un paragraphe. */
  .geste {
    margin: 0;
    font-size: var(--fs-body);
    line-height: 1.6;
    color: var(--color-accent-hover);
  }

  .repli {
    align-self: flex-start;
    font-size: var(--fs-small);
    color: var(--color-text-muted);
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  .repli:hover {
    color: var(--color-text);
  }

  .brut {
    margin: 0;
    padding: var(--sp-sm) var(--sp-md);
    background: var(--fond-plaque);
    border-radius: var(--radius-sm);
    font-family: var(--font-mono);
    font-size: var(--fs-small);
    line-height: 1.5;
    color: var(--color-text-muted);
    white-space: pre-wrap;
    word-break: break-word;
  }

  .issue {
    margin-top: var(--sp-xs);
    display: flex;
    gap: var(--sp-sm);
  }
</style>
