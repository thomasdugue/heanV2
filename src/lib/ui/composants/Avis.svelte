<script lang="ts">
  // Un avis bref, posé en bas à droite : « ce qui vient de se passer », puis il s'en va.
  //
  // **Il existe parce qu'une action réussie n'avait nulle part où le dire.** L'import d'un M3U
  // qui retrouve 12 titres sur 40 a quelque chose d'important à annoncer, et le seul canal de
  // l'application était `erreur`, affiché dans le panneau des réglages — c'est-à-dire pas là
  // où l'action a eu lieu. Une action dont on ne voit pas le résultat est une action dont on
  // doute, et c'est ainsi que V1 perdait la confiance de qui l'utilisait.
  //
  // **Monochrome, y compris pour un succès.** Le système de design dit `color-success: #fff`
  // et pas de vert : « un toast de confirmation reste monochrome ». Seule l'erreur a droit à
  // sa couleur, parce que l'erreur a besoin d'être trouvée dans un écran qu'on parcourt.
  import { onMount } from 'svelte';

  interface Props {
    texte: string;
    /** `erreur` colore le filet de gauche. Le reste de l'avis ne change pas. */
    genre?: 'avis' | 'erreur';
    /** Au bout de combien de temps il s'efface. 6 s : mesuré sur un texte de deux lignes lu
     *  à voix haute, avec la marge qu'il faut pour le remarquer d'abord. */
    duree?: number;
    onfermer: () => void;
  }

  let { texte, genre = 'avis', duree = 6000, onfermer }: Props = $props();

  onMount(() => {
    const t = setTimeout(onfermer, duree);
    return () => clearTimeout(t);
  });
</script>

<!-- `role="status"` et non `alert` : un lecteur d'écran annonce celui-ci à la fin de ce qu'il
     lit, au lieu de couper la phrase en cours. Pour une erreur, il coupe — c'est le sens
     d'`assertive`. -->
<div class="avis" class:erreur={genre === 'erreur'} role="status" aria-live={genre === 'erreur' ? 'assertive' : 'polite'}>
  <span class="texte">{texte}</span>
  <button type="button" class="fermer" aria-label="Dismiss" onclick={onfermer}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  </button>
</div>

<style>
  .avis {
    position: fixed;
    right: var(--sp-xl);
    bottom: calc(var(--l-player) + var(--sp-base));
    z-index: 60;
    max-width: 380px;
    display: flex;
    align-items: flex-start;
    gap: var(--sp-md);
    padding: var(--sp-md) var(--sp-base);
    background: var(--surface-flottante);
    backdrop-filter: var(--glass-blur);
    border: 1px solid var(--glass-border);
    border-left: 2px solid var(--color-success);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-lg);
    font-size: var(--fs-label);
    color: var(--color-text);
    animation: entrer var(--transition-normal) var(--ease-out-expo);
  }

  .avis.erreur {
    border-left-color: var(--color-error);
  }

  @keyframes entrer {
    from { opacity: 0; transform: translateY(8px); }
    to { opacity: 1; transform: translateY(0); }
  }

  .texte {
    flex: 1 1 auto;
    min-width: 0;
    line-height: 1.45;
  }

  .fermer {
    flex: 0 0 auto;
    width: 20px;
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-sm);
    color: var(--color-text-muted);
  }

  .fermer svg { width: 13px; height: 13px; }

  .fermer:hover {
    color: var(--color-text);
    background: var(--glass-md);
  }

  @media (prefers-reduced-motion: reduce) {
    .avis { animation: none; }
  }
</style>
