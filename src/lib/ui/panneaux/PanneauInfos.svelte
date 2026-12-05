<script lang="ts">
  // Track info : ce que l'application sait du fichier, dit en clair et sans emphase.
  //
  // **Une donnée absente retire sa ligne.** Jamais un tiret à la place d'une valeur
  // manquante : un MP3 n'a pas de profondeur de bits, et écrire « — » en face de « Bit
  // depth » fait croire à une lecture ratée. C'est déjà la règle des cellules de mesure, et
  // elle vaut pour tout le panneau.
  //
  // **Les doublons sont comptés et dits.** 21 % de la bibliothèque de Thomas est en double —
  // le même morceau en deux qualités, ou deux fois le même fichier à deux endroits. La
  // planche `PanInfo` pose un bandeau « 2 duplicates found in library », et c'est le seul
  // endroit de l'application d'où l'on peut voir le problème. Deux pistes comptent pour des
  // doublons quand leur TITRE et leur ARTISTE coïncident : c'est faillible, et c'est pourquoi
  // le bandeau ne propose rien — il signale.
  import Pochette from '../composants/Pochette.svelte';
  import Bouton from '../composants/Bouton.svelte';
  import { toutesLesPistes } from '../../library/etat.svelte';
  import { aller } from '../../etat/vue.svelte';
  import { fermerLePanneau } from '../../etat/panneau.svelte';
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

  const artiste = $derived(piste.album_artiste?.trim() || piste.artiste);

  /** Combien d'AUTRES pistes portent le même titre et le même artiste. */
  const doublons = $derived.by(() => {
    const titre = piste.titre.trim().toLowerCase();
    const qui = piste.artiste.trim().toLowerCase();
    if (titre === '') return 0;
    return toutesLesPistes().filter(
      (p) => p.path !== piste.path && p.titre.trim().toLowerCase() === titre && p.artiste.trim().toLowerCase() === qui,
    ).length;
  });

  function allerA(ou: 'artiste' | 'album'): void {
    fermerLePanneau();
    aller(ou === 'album' ? { nom: 'album', cle: piste.cle_album } : { nom: 'artiste', artiste });
  }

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
  <Pochette cle={piste.path} genre="piste" taille={160} nom={piste.album} rayon="var(--radius-md)" />

  {#if doublons > 0}
    <p class="doublons">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="8" y="8" width="13" height="13" rx="2" /><path d="M4 16V5a1 1 0 0 1 1-1h11" />
      </svg>
      {doublons === 1 ? '1 duplicate' : `${doublons} duplicates`} found in library
    </p>
  {/if}

  <div class="liens">
    <button type="button" class="lien" title="Go to artist" onclick={() => allerA('artiste')}>{artiste}</button>
    {#if piste.album.trim() !== ''}
      <button type="button" class="lien" title="Go to album" onclick={() => allerA('album')}>{piste.album}</button>
    {/if}
  </div>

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

  /* Le bandeau des doublons : il SIGNALE, il ne propose rien. La comparaison titre+artiste
     est faillible — deux prises live du même morceau ne sont pas un doublon — et une action
     « supprimer » posée dessus effacerait des fichiers sur une heuristique. */
  .doublons {
    display: flex;
    align-items: center;
    gap: var(--sp-sm);
    width: 100%;
    margin: 0;
    padding: var(--sp-sm) var(--sp-md);
    box-sizing: border-box;
    border-radius: var(--radius-sm);
    background: var(--glass-xs);
    border: 1px solid var(--glass-md);
    font-size: var(--fs-small);
    color: var(--color-text-muted);
  }

  .doublons svg { width: 14px; height: 14px; flex: 0 0 auto; }

  .liens {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--sp-xs);
    width: 100%;
  }

  .lien {
    max-width: 100%;
    font-size: var(--fs-label);
    color: var(--color-text-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    transition: color var(--transition-fast);
  }

  .lien:hover {
    color: var(--color-text);
    text-decoration: underline;
    text-underline-offset: 3px;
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
