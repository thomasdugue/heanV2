<script lang="ts">
  // La fin du parcours : ce que le scan a trouvé, dit en chiffres que le backend a comptés.
  //
  // **Les trois chiffres viennent du rapport, aucun n'est déduit.** `RapportDeScan` porte
  // `ajoutees`, `modifiees`, `disparues` et `illisibles` ; cet écran en montre deux et ne
  // calcule rien. Un total « votre bibliothèque » qui additionnerait des sources serait un
  // chiffre de plus à tenir juste.
  //
  // **Zéro piste est un résultat, pas un succès.** Un dossier sans musique rend un rapport
  // valide et une bibliothèque vide : l'écran le dit et renvoie au choix du dossier, au lieu
  // d'annoncer « All set » devant rien. C'est le même raisonnement que l'écart 16 sur la
  // recherche qui n'aboutit pas.
  //
  // **Les fichiers illisibles sont nommés, et ils ne sont pas une panne.** Le scan les compte
  // et continue — un fichier abîmé au milieu de 10 000 pistes n'interrompt rien (`RapportDeScan`
  // le documente) — mais quelqu'un qui voit 3 110 pistes là où il en attendait 3 116 mérite de
  // savoir où sont passées les six.
  import Bouton from '../composants/Bouton.svelte';
  import type { Parcours } from './bienvenue.svelte';

  interface Props {
    parcours: Parcours;
    onecouter: () => void;
  }

  let { parcours: p, onecouter }: Props = $props();

  const rapport = $derived(p.rapport());
  const trouvees = $derived(rapport?.ajoutees ?? 0);
  const illisibles = $derived(rapport?.illisibles ?? 0);
</script>

{#if trouvees === 0}
  <p class="texte">
    The scan finished and found no playable file in
    <span class="mono" data-selectable>{p.partage()}{p.cheminChoisi()}</span>. The folder itself
    answered — it just holds no audio Hean can read. Pick another one, or keep this source and
    add a folder later from Settings › Network.
  </p>
{:else}
  <p class="chiffre">
    <strong>{trouvees.toLocaleString('en-US')}</strong>
    {trouvees === 1 ? 'track' : 'tracks'}
  </p>
  <p class="texte">
    Indexed from <span class="mono" data-selectable>//{p.hote()}/{p.partage()}{p.cheminChoisi()}</span>.
    Covers and lyrics load as you browse, so the first pass through an album is the slow one.
  </p>
  {#if illisibles > 0}
    <p class="texte secondaire">
      {illisibles.toLocaleString('en-US')}
      {illisibles === 1 ? 'file was' : 'files were'} seen but could not be read — damaged tags, or
      permissions that refuse them. They are counted here and listed in the log; the scan did not
      stop for them.
    </p>
  {/if}
{/if}

<div class="boutons">
  {#if trouvees === 0}
    <Bouton onclick={() => void p.remonter()}>Pick another folder</Bouton>
  {/if}
  <Bouton variante="primaire" onclick={onecouter}>
    {trouvees === 0 ? 'Finish anyway' : 'Start listening'}
  </Bouton>
</div>

<style>
  .chiffre {
    margin: 0;
    font-size: var(--fs-page-title);
    color: var(--color-text-muted);
  }

  .chiffre strong {
    font-size: var(--fs-hero);
    font-weight: 600;
    color: var(--color-text);
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.02em;
  }

  .texte {
    margin: 0;
    font-size: var(--fs-body);
    line-height: 1.6;
    color: var(--color-text-muted);
  }

  .texte.secondaire {
    padding-top: var(--sp-sm);
    border-top: 1px solid var(--glass-border);
    font-size: var(--fs-small);
  }

  .mono {
    font-family: var(--font-mono);
    font-size: var(--fs-small);
    color: var(--color-text);
    word-break: break-all;
  }

  .boutons {
    display: flex;
    justify-content: flex-end;
    gap: var(--sp-sm);
  }
</style>
