<script lang="ts">
  // Track info : ce que l'application sait du fichier, dit en clair et sans emphase.
  //
  // **Une donnée absente retire sa ligne.** Jamais un tiret à la place d'une valeur
  // manquante : un MP3 n'a pas de profondeur de bits, et écrire « — » en face de « Bit
  // depth » fait croire à une lecture ratée. C'est déjà la règle des cellules de mesure, et
  // elle vaut pour tout le panneau.
  import Pochette from '../composants/Pochette.svelte';
  import Bouton from '../composants/Bouton.svelte';
  import type { Track } from '../../../ipc/client';
  import { duree, frequence } from '../affichage';

  interface Props {
    piste: Track;
    /** Le drapeau du moteur, quand c'est cette piste qui joue. */
    bitPerfect: boolean | null;
    onediter: () => void;
  }

  let { piste, bitPerfect, onediter }: Props = $props();

  /** Les lignes du tableau, celles qui ont une valeur et elles seules. */
  const lignes = $derived.by(() => {
    const out: { cle: string; valeur: string; mono?: boolean }[] = [];
    out.push({ cle: 'Title', valeur: piste.titre });
    out.push({ cle: 'Artist', valeur: piste.artiste });
    if (piste.album.trim() !== '') out.push({ cle: 'Album', valeur: piste.album });
    if (piste.album_artiste?.trim()) out.push({ cle: 'Album artist', valeur: piste.album_artiste });
    if (piste.annee !== null) out.push({ cle: 'Year', valeur: String(piste.annee), mono: true });
    if (piste.genre?.trim()) out.push({ cle: 'Genre', valeur: piste.genre });
    if (piste.piste !== null) out.push({ cle: 'Track', valeur: String(piste.piste), mono: true });
    if (piste.disque !== null) out.push({ cle: 'Disc', valeur: String(piste.disque), mono: true });
    out.push({ cle: 'Duration', valeur: duree(piste.duree_ms), mono: true });
    return out;
  });

  /** Les cellules de mesure : la signature audiophile de Hean. */
  const cellules = $derived.by(() => {
    const out: { cle: string; valeur: string }[] = [];
    if (piste.bits !== null && piste.bits > 0) out.push({ cle: 'Bit depth', valeur: `${piste.bits} bit` });
    if (piste.echantillonnage !== null && piste.echantillonnage > 0) {
      out.push({ cle: 'Sample', valeur: frequence(piste.echantillonnage) });
    }
    out.push({ cle: 'Format', valeur: piste.format });
    if (bitPerfect !== null) out.push({ cle: 'Bit perfect', valeur: bitPerfect ? 'Yes' : 'No' });
    return out;
  });
</script>

<div class="haut">
  <Pochette cle={piste.path} genre="piste" taille={120} nom={piste.album} />
  <div class="mesures">
    {#each cellules as c (c.cle)}
      <span class="cellule">
        <span class="lab">{c.cle}</span>
        <span class="val">{c.valeur}</span>
      </span>
    {/each}
  </div>
</div>

<dl>
  {#each lignes as l (l.cle)}
    <dt>{l.cle}</dt>
    <dd class:mono={l.mono}>{l.valeur}</dd>
  {/each}
</dl>

<div class="chemin">
  <span class="lab">File</span>
  <!-- Sélectionnable : c'est la donnée qu'on copie dans un rapport de bug. -->
  <code data-selectable>{piste.path}</code>
</div>

<div class="actions">
  <Bouton onclick={onediter}>Edit metadata</Bouton>
</div>

<style>
  .haut {
    display: flex;
    flex-direction: column;
    gap: var(--sp-base);
    padding: var(--sp-lg);
    align-items: center;
  }

  .mesures {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--sp-sm);
    width: 100%;
  }

  .cellule {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: var(--sp-sm) var(--sp-md);
    border-radius: var(--radius-sm);
    border: 1px solid var(--glass-md);
    background: var(--glass-xs);
  }

  .lab {
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  .val {
    font-family: var(--font-mono);
    font-size: var(--fs-label);
    color: var(--color-text);
    font-variant-numeric: tabular-nums;
  }

  dl {
    margin: 0;
    padding: 0 var(--sp-lg) var(--sp-base);
    display: grid;
    grid-template-columns: 110px minmax(0, 1fr);
    gap: var(--sp-sm) var(--sp-md);
    font-size: var(--fs-body);
  }

  dt {
    color: var(--color-text-muted);
  }

  dd {
    margin: 0;
    color: var(--color-text);
    overflow-wrap: anywhere;
  }

  dd.mono {
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
  }

  .chemin {
    padding: 0 var(--sp-lg) var(--sp-base);
    display: flex;
    flex-direction: column;
    gap: var(--sp-xs);
  }

  code {
    font-family: var(--font-mono);
    font-size: var(--fs-small);
    line-height: 1.5;
    color: var(--color-text-muted);
    overflow-wrap: anywhere;
  }

  .actions {
    padding: 0 var(--sp-lg) var(--sp-lg);
  }
</style>
