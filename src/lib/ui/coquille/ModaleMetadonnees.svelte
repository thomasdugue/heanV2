<script lang="ts">
  // L'édition des métadonnées. **Une modale, deux modes** — une piste, ou un lot.
  //
  // L'écran n'existait pas : les commandes (`write_metadata`, `bulk_edit`) étaient écrites et
  // testées depuis la phase 2, le panneau « Track info » portait son bouton « Edit metadata »,
  // et il ne menait nulle part (`onerreur('… is not wired to this panel yet')`). C'était une
  // des décisions ouvertes de l'index des ADR.
  //
  // **Un champ vide VEUT DIRE « ne touche pas ».** C'est la sémantique du type `Edition` côté
  // Rust (`None` = ne pas écrire ce champ, `Some("")` = vider le tag), et c'est ce dont le
  // lot a besoin : la modale de V1 affichait « N different values » là où les pistes ne
  // s'accordent pas, et n'écrivait que ce qu'on avait rempli. Reprise à l'identique.
  //
  // **On n'envoie que ce qui a CHANGÉ.** Réécrire un champ à sa valeur actuelle réécrit le
  // fichier audio — des mégaoctets déplacés pour rien, et sur un NAS c'est bien pire. Le
  // backend s'en protège déjà pour l'édition entièrement vide (`Edition::est_vide`) ; cette
  // comparaison champ par champ ferme le reste.
  import { untrack } from 'svelte';
  import Modale from '../composants/Modale.svelte';
  import Bouton from '../composants/Bouton.svelte';
  import { toutesLesPistes } from '../../library/etat.svelte';
  import type { Edition, Track } from '../../../ipc/client';

  interface Props {
    pistes: readonly Track[];
    occupe?: boolean;
    onfermer: () => void;
    /** `numeroter` vrai : les pistes reçoivent 1, 2, 3… dans l'ordre affiché. */
    onenregistrer: (edition: Edition, numeroter: boolean) => void;
  }

  let { pistes, occupe = false, onfermer, onenregistrer }: Props = $props();

  const lot = $derived(pistes.length > 1);
  const premiere = $derived(pistes[0]);

  /**
   * La valeur commune d'un champ, et combien de valeurs distinctes il porte.
   *
   * `commonValue` de V1, au mot près : les valeurs vides ne comptent pas — trois pistes sans
   * genre et une en « Jazz » ont une valeur commune, « Jazz », et non deux valeurs qui
   * divergent. C'est ce qui évite qu'un champ se présente comme « 2 different values » alors
   * qu'il n'y a qu'une information à l'intérieur.
   */
  function commun(lire: (p: Track) => string | number | null | undefined): {
    valeur: string;
    combien: number;
  } {
    const vues = new Set<string>();
    for (const p of pistes) {
      const v = lire(p);
      if (v === null || v === undefined || v === '') continue;
      vues.add(String(v));
    }
    if (vues.size === 1) return { valeur: [...vues][0] as string, combien: 1 };
    return { valeur: '', combien: vues.size };
  }

  const dTitre = $derived(commun((p) => p.titre));
  const dArtiste = $derived(commun((p) => p.artiste));
  const dAlbum = $derived(commun((p) => p.album));
  const dAnnee = $derived(commun((p) => p.annee));
  const dPiste = $derived(commun((p) => p.piste));
  const dGenre = $derived(commun((p) => p.genre));

  // Les champs sont lus UNE fois, à la construction : la modale naît à l'ouverture et meurt à
  // la fermeture, donc il n'y a rien à resynchroniser pendant sa vie. `untrack` le dit à
  // Svelte, qui signalerait sinon — à juste titre — qu'une lecture de propriété dans un
  // `$state` ne capture que la valeur du premier rendu. Même motif que `ModalesPlaylist`.
  let titre = $state(untrack(() => dTitre.valeur));
  let artiste = $state(untrack(() => dArtiste.valeur));
  let album = $state(untrack(() => dAlbum.valeur));
  let annee = $state(untrack(() => dAnnee.valeur));
  let numero = $state(untrack(() => dPiste.valeur));
  let genre = $state(untrack(() => dGenre.valeur));
  let numeroter = $state(false);

  /** Les genres déjà présents dans la bibliothèque, pour la liste de suggestions. */
  const genresConnus = $derived(
    [...new Set(toutesLesPistes().map((p) => p.genre).filter((g): g is string => !!g))]
      .sort((a, b) => a.localeCompare(b))
      .slice(0, 200),
  );

  /** L'invite d'un champ qui porte plusieurs valeurs. Le texte de V1. */
  function invite(d: { combien: number }, defaut: string): string {
    return d.combien > 1 ? `${d.combien} different values` : defaut;
  }

  /** Un texte à écrire, ou `null` quand il n'a pas bougé. */
  function texteChange(saisi: string, avant: string): string | null {
    const propre = saisi.trim();
    // En lot, un champ laissé vide garde la valeur de chaque piste : on ne vide pas quarante
    // tags parce qu'un champ était blanc. Au singulier, vider le champ VIDE le tag — c'est la
    // seule façon de retirer un genre, et V1 le faisait déjà.
    if (propre === '' && (lot || avant === '')) return null;
    return propre === avant ? null : propre;
  }

  /** Un entier à écrire, ou `null`. Une saisie illisible ne devient jamais un zéro. */
  function nombreChange(saisi: string, avant: string): number | null {
    const propre = saisi.trim();
    if (propre === '' || propre === avant) return null;
    const n = Number.parseInt(propre, 10);
    return Number.isFinite(n) && n >= 0 ? n : null;
  }

  const edition = $derived<Edition>({
    titre: lot ? null : texteChange(titre, dTitre.valeur),
    artiste: texteChange(artiste, dArtiste.valeur),
    album: texteChange(album, dAlbum.valeur),
    annee: nombreChange(annee, dAnnee.valeur),
    piste: lot ? null : nombreChange(numero, dPiste.valeur),
    genre: texteChange(genre, dGenre.valeur),
  });

  /** Rien à écrire : le bouton ne doit pas promettre une écriture qui n'aura pas lieu. */
  const quelqueChose = $derived(
    numeroter || Object.values(edition).some((v) => v !== null && v !== undefined),
  );
</script>

<Modale
  titre={lot ? `Edit ${pistes.length} tracks` : 'Edit metadata'}
  largeur={460}
  onfermer={onfermer}
>
  {#if lot}
    <p class="aide">Leave a field empty to keep each track's own value.</p>
  {:else if premiere}
    <p class="aide mono">{premiere.path}</p>
  {/if}

  <div class="champs">
    {#if !lot}
      <label class="champ">
        <span>Title</span>
        <!-- svelte-ignore a11y_autofocus -->
        <input type="text" autofocus bind:value={titre} placeholder="Title" />
      </label>
    {/if}

    <label class="champ">
      <span>Artist</span>
      <input type="text" bind:value={artiste} placeholder={invite(dArtiste, 'Artist')} />
    </label>

    <label class="champ">
      <span>Album</span>
      <input type="text" bind:value={album} placeholder={invite(dAlbum, 'Album')} />
    </label>

    <div class="paire">
      <label class="champ court">
        <span>Year</span>
        <!-- `value` + `oninput` et non `bind:value` : sur un champ `number`, Svelte lie un
             NOMBRE, et ces deux champs portent du texte — « ne touche pas » (vide) et
             « plusieurs valeurs » ne sont pas des nombres. -->
        <input
          type="number"
          min="1"
          max="2999"
          value={annee}
          oninput={(e) => (annee = e.currentTarget.value)}
          placeholder={invite(dAnnee, '2024')}
        />
      </label>

      {#if !lot}
        <label class="champ court">
          <span>Track #</span>
          <input
            type="number"
            min="1"
            value={numero}
            oninput={(e) => (numero = e.currentTarget.value)}
            placeholder={invite(dPiste, '1')}
          />
        </label>
      {/if}
    </div>

    <label class="champ">
      <span>Genre</span>
      <!-- Un `<datalist>` et non un menu dessiné : les genres de la bibliothèque sont des
           suggestions, pas une liste fermée, et le champ reste libre. V1 avait une combobox
           écrite à la main pour le même usage. -->
      <input type="text" list="genres-connus" bind:value={genre} placeholder={invite(dGenre, 'Genre')} />
      <datalist id="genres-connus">
        {#each genresConnus as g (g)}<option value={g}></option>{/each}
      </datalist>
    </label>

    {#if lot}
      <!-- « Auto-number tracks » de V1. Il ne passe PAS par `bulk_edit`, qui écrit la même
           valeur partout : chaque piste reçoit son propre numéro, dans l'ordre affiché. -->
      <label class="case">
        <input type="checkbox" bind:checked={numeroter} />
        <span>Auto-number tracks (1, 2, 3…)</span>
      </label>
    {/if}
  </div>

  {#snippet pied()}
    <Bouton onclick={onfermer} desactive={occupe}>Cancel</Bouton>
    <Bouton
      variante="primaire"
      desactive={occupe || !quelqueChose}
      onclick={() => onenregistrer(edition, numeroter)}
    >
      {#if occupe}
        Saving…
      {:else}
        {lot ? `Save ${pistes.length} tracks` : 'Save'}
      {/if}
    </Bouton>
  {/snippet}
</Modale>

<style>
  .aide {
    margin: 0 0 var(--sp-md);
    font-size: var(--fs-small);
    line-height: 1.5;
    color: var(--color-text-muted);
  }

  .mono {
    font-family: var(--font-mono);
    overflow-wrap: anywhere;
  }

  .champs {
    display: flex;
    flex-direction: column;
    gap: var(--sp-md);
  }

  .champ {
    display: flex;
    flex-direction: column;
    gap: var(--sp-xs);
  }

  .champ span {
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  .champ input {
    height: 34px;
    padding: 0 var(--sp-md);
    border-radius: var(--radius-md);
    border: 1px solid var(--color-border-light);
    background: var(--color-bg-light);
    color: var(--color-text);
    font-size: var(--fs-body);
  }

  .champ input:focus {
    outline: none;
    border-color: var(--color-border-muted);
  }

  .paire {
    display: flex;
    gap: var(--sp-md);
  }

  .court {
    flex: 1 1 0;
    min-width: 0;
  }

  .case {
    display: flex;
    align-items: center;
    gap: var(--sp-sm);
    font-size: var(--fs-body);
    color: var(--color-text-muted);
  }

  .case input {
    width: 14px;
    height: 14px;
    accent-color: var(--color-accent);
  }
</style>
