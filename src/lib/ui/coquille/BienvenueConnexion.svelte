<script lang="ts">
  // Étape 2b — s'identifier sur la machine.
  //
  // **Une seule panne, et c'est la plus probable du produit.** V1 lui donnait
  // `showToast('Connection failed: ' + e)` : un bandeau qui s'efface, portant la ligne brute
  // de libsmbclient, identique pour un mot de passe faux, un serveur éteint et un compte sans
  // droits (écart 15). Le bloc qui la remplace ne devine toujours pas laquelle — `pavao` ne
  // le dit pas — mais il nomme les trois dans l'ordre où il faut les vérifier, et il reste à
  // l'écran.
  //
  // **Le mot de passe ne traverse pas cet écran deux fois.** Il part au backend, qui le tient
  // le temps de l'exploration, et le parcours l'efface d'ici dès que la connexion a réussi.
  // Il ne va au trousseau qu'à la toute fin : un essai abandonné ne laisse pas d'entrée
  // orpheline.
  import Bouton from '../composants/Bouton.svelte';
  import BlocErreur from '../composants/BlocErreur.svelte';
  import type { Parcours } from './bienvenue.svelte';

  interface Props {
    parcours: Parcours;
  }

  let { parcours: p }: Props = $props();

  const pret = $derived(p.utilisateur().trim() !== '' && p.motDePasse() !== '');
</script>

{#if p.dit() !== null}
  <BlocErreur cause={p.dit()?.cause ?? ''} geste={p.dit()?.geste ?? ''} brut={p.brut() ?? ''} />
{/if}

<label class="champ">
  <span>Username</span>
  <input
    type="text"
    autocomplete="username"
    value={p.utilisateur()}
    oninput={(e) => p.direLUtilisateur(e.currentTarget.value)}
  />
</label>

<label class="champ">
  <span>Password</span>
  <input
    type="password"
    autocomplete="current-password"
    value={p.motDePasse()}
    oninput={(e) => p.direLeMotDePasse(e.currentTarget.value)}
    onkeydown={(e) => {
      if (e.key === 'Enter' && pret && !p.occupe()) void p.connecter(false);
    }}
  />
</label>

<p class="aide">
  Kept in the macOS Keychain once the source is saved, never in the app — and not at all until
  then.
</p>

<div class="boutons">
  <Bouton onclick={() => void p.connecter(true)} desactive={p.occupe()}>Connect as guest</Bouton>
  <Bouton variante="primaire" desactive={p.occupe() || !pret} onclick={() => void p.connecter(false)}>
    {p.occupe() ? 'Connecting…' : 'Connect'}
  </Bouton>
</div>

<style>
  .champ {
    display: flex;
    flex-direction: column;
    gap: var(--sp-xs);
  }

  .champ span {
    font-size: var(--fs-small);
    color: var(--color-text-muted);
  }

  .champ input {
    padding: var(--sp-sm) var(--sp-md);
    border-radius: var(--radius-sm);
    background: var(--color-bg);
    border: 1px solid var(--color-border);
    color: var(--color-text);
    font-size: var(--fs-body);
  }

  .champ input:focus-visible {
    border-color: var(--color-accent);
  }

  .aide {
    margin: 0;
    font-size: var(--fs-small);
    line-height: 1.6;
    color: var(--color-text-muted);
  }

  /* Les deux issues sont dans le corps et non au pied : « invité » et « se connecter » sont
     deux façons de répondre à la question posée juste au-dessus, pas la navigation de la
     boîte. Le pied, lui, porte le retour et l'abandon. */
  .boutons {
    display: flex;
    justify-content: flex-end;
    gap: var(--sp-sm);
  }
</style>
