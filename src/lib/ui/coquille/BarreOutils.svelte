<script lang="ts">
  // La rangée du haut, identique sur cinq planches : chercher, donner un retour, les réglages.
  //
  // Elle est UNE et pas cinq, parce que les planches la dessinent cinq fois à l'identique —
  // seul le texte d'invite du champ change (« Search tracks, albums, artists », « Search
  // albums », « Search artists »…). Cinq copies, c'est la famille de défaut de V1 : celle
  // qu'on oublie de mettre à jour est précisément celle qu'on regarde.
  //
  // Ce qu'elle ne décide pas : ce que la recherche FAIT. Sur l'accueil elle ouvre un panneau
  // de résultats ; sur les vues de bibliothèque elle filtre la liste sur place. D'où l'extrait
  // `sous` — la vue pose ce qu'elle veut sous le champ — et la valeur liée.
  import type { Snippet } from 'svelte';

  interface Props {
    /** Le texte d'invite du champ. */
    invite: string;
    /** La saisie, liée à l'appelant. */
    valeur: string;
    /** Un identifiant unique de champ : deux `id` identiques cassent les `<label for>`. */
    id?: string;
    /** Ce qui se pose SOUS le champ, dans son enveloppe positionnée. */
    sous?: Snippet;
    onreglages: () => void;
    onretour: () => void;
  }

  let { invite, valeur = $bindable(), id = 'recherche', sous, onreglages, onretour }: Props = $props();
</script>

<div class="entete">
  <label class="invisible" for={id}>Search</label>
  <span class="enveloppe">
    <input
      {id}
      type="search"
      placeholder={invite}
      bind:value={valeur}
      onkeydown={(e) => {
        // Échap vide le champ au lieu de laisser le navigateur décider : dans une WebView,
        // le geste natif du champ `search` n'est pas garanti.
        if (e.key === 'Escape') valeur = '';
      }}
    />
    {#if sous}{@render sous()}{/if}
  </span>

  <!-- `margin-left: auto` sur le premier des deux : c'est lui qui pousse la paire à droite,
       et les planches le font ainsi plutôt qu'avec un remplisseur. -->
  <button type="button" class="retour" title="Give feedback" onclick={onretour}>
    Give feedback
    <span class="beta">BETA</span>
  </button>

  <button type="button" class="engrenage" title="Settings" aria-label="Settings" onclick={onreglages}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  </button>
</div>

<style>
  /* Écart de 12 : la mesure des planches. Le rembourrage vertical appartient à la vue —
     l'accueil met `20px 0 28px`, les autres `0 0 26px` sous leur propre `padding-top`. */
  .entete {
    display: flex;
    align-items: center;
    gap: var(--sp-md);
  }

  .invisible {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  .enveloppe {
    position: relative;
    display: inline-block;
    width: 420px;
    max-width: 100%;
  }

  input {
    box-sizing: border-box;
    width: 100%;
    padding: 9px var(--sp-md);
    background: var(--glass-bg);
    border: 1px solid var(--glass-border);
    border-radius: var(--radius-sm);
    color: var(--color-text);
    font: inherit;
    outline: none;
    transition: border-color var(--transition-normal);
  }

  input:focus {
    border-color: var(--glass-hi);
  }

  input::placeholder {
    color: var(--color-text-muted);
  }

  .retour {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: var(--sp-sm);
    height: 36px;
    padding: 0 var(--sp-md);
    box-sizing: border-box;
    border: 1px solid var(--glass-border);
    border-radius: var(--radius-sm);
    color: var(--color-text-muted);
    font-size: var(--fs-small);
    white-space: nowrap;
    transition:
      color var(--transition-fast),
      border-color var(--transition-fast);
  }

  .retour:hover {
    color: var(--color-text);
    border-color: var(--glass-hi);
  }

  .beta {
    font-family: var(--font-mono);
    font-size: 9px;
    letter-spacing: 0.12em;
    padding: 2px 5px;
    border-radius: 3px;
    background: var(--color-border);
    color: var(--color-text);
  }

  .engrenage {
    width: 36px;
    height: 36px;
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--glass-border);
    border-radius: var(--radius-sm);
    color: var(--color-text-muted);
    transition:
      color var(--transition-fast),
      border-color var(--transition-fast);
  }

  .engrenage svg { width: 16px; height: 16px; }

  .engrenage:hover {
    color: var(--color-text);
    border-color: var(--glass-hi);
  }
</style>
