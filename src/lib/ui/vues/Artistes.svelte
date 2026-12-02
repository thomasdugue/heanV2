<script lang="ts">
  // La grille des artistes.
  //
  // **`albums` est un Array, et il se compte avec `.length`** (V014). En V1 ce champ est passé
  // d'un Set à un Array sans que les appelants suivent : `artist.albums.size` rendait
  // `undefined`, et l'écran affichait « undefined albums ». Le type l'interdit maintenant, et
  // `npm run typecheck` fait partie de `./check`.
  import Pochette from '../composants/Pochette.svelte';
  import EnteteVue from './EnteteVue.svelte';
  import EtatVide from '../composants/EtatVide.svelte';
  import { grouperParArtiste } from '../../library/groupement';
  import { bibliotheque } from '../../library/etat';
  import { allerALArtiste } from '../../etat/vue.svelte';
  import { compte } from '../affichage';

  const TRIS = [
    { id: 'nom', libelle: 'Artist A → Z' },
    { id: 'albums', libelle: 'Most albums' },
    { id: 'pistes', libelle: 'Most tracks' },
  ] as const;

  let tri = $state<string>('nom');

  const artistes = $derived.by(() => {
    const copie = [...grouperParArtiste(bibliotheque.pistes)];
    if (tri === 'albums') copie.sort((a, b) => b.albums.length - a.albums.length || a.nom.localeCompare(b.nom));
    if (tri === 'pistes') copie.sort((a, b) => b.pistes.length - a.pistes.length || a.nom.localeCompare(b.nom));
    return copie;
  });

  function auClic(e: MouseEvent): void {
    const carte = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-index]');
    if (!carte) return;
    const artiste = artistes[Number(carte.dataset.index)];
    if (artiste) allerALArtiste(artiste);
  }
</script>

<EnteteVue
  titre="Artists"
  compte={compte(artistes.length, 'artist')}
  tris={TRIS}
  triActif={tri}
  ontrier={(id) => (tri = id)}
/>

{#if artistes.length === 0}
  <EtatVide titre="No artists yet" cause="Artists appear once the library has been scanned." />
{:else}
  <div class="grille" onclick={auClic} role="presentation">
    {#each artistes as artiste, i (artiste.nom)}
      <button type="button" class="carte" data-index={i} data-action="ouvrir">
        <!-- Pas de photo d'artiste : rien dans la bibliothèque n'en porte. La pochette du
             premier album tient ce rôle, en rond, et c'est ce que V1 faisait. -->
        <span class="rond">
          <Pochette
            cle={artiste.albums[0]?.cle ?? artiste.nom}
            genre="album"
            chemins={artiste.albums[0]?.pistes.map((p) => p.path) ?? []}
            taille={148}
            nom={artiste.nom}
            rayon="50%"
          />
        </span>
        <span class="nom">{artiste.nom}</span>
        <span class="sous">{compte(artiste.albums.length, 'album')}</span>
      </button>
    {/each}
  </div>
{/if}

<style>
  .grille {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
    gap: var(--sp-xl) var(--sp-base);
    padding: var(--sp-sm) var(--sp-xl) var(--sp-3xl);
    justify-items: center;
  }

  .carte {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--sp-sm);
    max-width: 100%;
    transition: transform 0.3s var(--ease-out-expo);
  }

  .carte:hover {
    transform: translateY(-6px);
  }

  .rond {
    border-radius: 50%;
    overflow: hidden;
    display: block;
  }

  .nom {
    font-size: var(--fs-label);
    font-weight: 500;
    color: var(--color-text);
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sous {
    font-family: var(--font-mono);
    font-size: var(--fs-body);
    color: var(--color-text-muted);
  }

  @media (prefers-reduced-motion: reduce) {
    .carte:hover { transform: none; }
  }
</style>
