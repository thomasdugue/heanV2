<script lang="ts">
  // La coquille des cinq panneaux. **Ce n'est pas cinq composants, c'est une famille** :
  // même bord, même verre, même en-tête, même glissement, même fermeture par Échap.
  //
  // La règle « un seul ouvert à la fois » ne vit pas ici : elle vit dans le champ d'état
  // unique de `etat/panneau.svelte.ts`, donc elle est vraie par construction et cette
  // coquille n'a rien à synchroniser.
  //
  // **L'ombre porte vers la GAUCHE.** Elle dit que le panneau flotte au-dessus de la page ;
  // une ombre vers le bas dirait qu'il l'a poussée.
  import type { Snippet } from 'svelte';
  import { PANNEAUX, fermerLePanneau, type Panneau as Lequel } from '../../etat/panneau.svelte';

  interface Props {
    lequel: Lequel;
    /** Vrai quand rien ne joue : la barre de lecture n'existe pas, les cinq descendent
     *  jusqu'en bas. */
    sansBarre: boolean;
    /** Ce que `Lyrics` ajoute à droite de son titre : la source des paroles. */
    /** `| undefined` explicite : le projet compile avec `exactOptionalPropertyTypes`, donc
     *  « absent » et « valant undefined » ne sont pas la même chose. */
    surtitre?: string | undefined;
    /** Le contenu. `children` est le nom que Svelte 5 donne au contenu par défaut. */
    children: Snippet;
  }

  let { lequel, sansBarre, surtitre, children }: Props = $props();

  const def = $derived(PANNEAUX[lequel]);

  $effect(() => {
    const auClavier = (e: KeyboardEvent) => {
      if (e.key === 'Escape') fermerLePanneau();
    };
    window.addEventListener('keydown', auClavier);
    return () => window.removeEventListener('keydown', auClavier);
  });
</script>

<aside
  class="panneau"
  style:--pa-largeur={def.largeur}
  style:--pa-bas={def.pleineHauteur || sansBarre ? '0px' : 'var(--l-player)'}
  aria-label={def.titre}
>
  <header class:reglages={lequel === 'reglages'}>
    <!-- TROIS registres de titre, et c'est une divergence que PERSONNE n'a décidée : `Queue`
         et `Equalizer` en 14 px poids 400, `Lyrics` en 12 px capitales espacées poids 600,
         `Settings` en 15 px poids 600. Ce n'est toujours pas un écart assumé, c'est toujours
         à trancher — mais chaque registre est désormais fidèle à SA planche, ce qui n'est pas
         le même sujet : tant que le code s'en écartait, on ne pouvait même pas voir le
         désaccord qu'il y a à trancher. -->
    <h2 class:capitales={lequel === 'paroles'} class:titre-reglages={lequel === 'reglages'}>{def.titre}</h2>
    {#if surtitre}<span class="source">{surtitre}</span>{/if}
    <button type="button" class="x" aria-label="Close panel" onclick={fermerLePanneau}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M18 6 6 18" /><path d="m6 6 12 12" />
      </svg>
    </button>
  </header>
  <div class="corps">{@render children()}</div>
</aside>

<style>
  .panneau {
    position: absolute;
    top: 0;
    right: 0;
    bottom: var(--pa-bas, 0px);
    width: var(--pa-largeur, var(--l-panneau));
    z-index: 30;
    display: flex;
    flex-direction: column;
    background: var(--surface-panneau);
    backdrop-filter: blur(20px) saturate(1.2);
    border-left: 1px solid var(--glass-border);
    box-shadow: var(--ombre-panneau);
    animation: glisse 0.35s var(--ease-out-expo);
  }

  @keyframes glisse {
    from { transform: translateX(100%); }
    to { transform: translateX(0); }
  }

  /* La hauteur est ÉCRITE et non déduite du contenu. Déduite, elle valait 57 px — 16 px de
     marge en haut, le bouton de fermeture de 24 px, 16 px en bas, 1 px de filet — et elle
     aurait rebougé au premier titre dont la boîte de ligne dépasse 24 px. Les planches en
     posent 60, et 64 pour `Settings`, dont le titre est d'un cran au-dessus.
     La réserve des boutons de fenêtre ne concerne pas les panneaux : ils sont ancrés à
     droite, et les boutons macOS sont à gauche. */
  header {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 60px;
    box-sizing: border-box;
    padding: 0 var(--sp-lg);
    border-bottom: 1px solid var(--glass-border);
  }

  header.reglages {
    height: 64px;
  }

  h2 {
    margin: 0;
    flex: 1 1 auto;
    font-size: var(--fs-subheading);
    font-weight: 400;
  }

  h2.capitales {
    font-size: var(--fs-body);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  h2.titre-reglages {
    font-size: var(--fs-title);
    font-weight: 600;
    letter-spacing: -0.01em;
  }

  .source {
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    color: var(--color-text-muted);
  }

  .x {
    width: 24px;
    height: 24px;
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-sm);
    color: var(--color-text-muted);
  }

  .x svg { width: 16px; height: 16px; }

  .x:hover {
    background: var(--glass-md);
    color: var(--color-text);
  }

  .corps {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
  }

  @media (prefers-reduced-motion: reduce) {
    .panneau { animation: none; }
  }
</style>
