<script lang="ts">
  // Les trois modales des playlists : nommer, renommer, supprimer, plus le choix d'une
  // playlist d'accueil pour « Add to playlist ».
  //
  // **Une modale, deux modes.** Créer et renommer ne sont pas deux boîtes : quatre choses
  // changent — le titre, l'intitulé du champ, le texte du bouton, et le champ prérempli ou
  // vide. Tout le reste est identique, parce que la décision demandée est la même : donner un
  // nom. C'est `showPlaylistModal` de V1, qui prend un mode en argument.
  import { untrack } from 'svelte';
  import Modale from '../composants/Modale.svelte';
  import Bouton from '../composants/Bouton.svelte';
  import MosaiquePochettes from '../composants/MosaiquePochettes.svelte';
  import { playlists } from '../../library/collections.svelte';
  import { compte } from '../affichage';

  export type Demande =
    | { genre: 'creer' }
    | { genre: 'renommer'; id: number; nom: string }
    | { genre: 'supprimer'; id: number; nom: string }
    | { genre: 'choisir'; combien: number };

  interface Props {
    demande: Demande;
    onfermer: () => void;
    oncreer: (nom: string) => void;
    onrenommer: (id: number, nom: string) => void;
    onsupprimer: (id: number) => void;
    onchoisir: (id: number) => void;
  }

  let { demande, onfermer, oncreer, onrenommer, onsupprimer, onchoisir }: Props = $props();

  // `untrack` : le nom de départ est lu UNE fois, exprès. Le composant est monté à
  // l'ouverture de la modale et détruit à sa fermeture, donc la valeur initiale est la bonne —
  // et sans `untrack`, Svelte signale à juste titre qu'une lecture de propriété dans un
  // `$state` ne capture que la valeur du premier rendu.
  let nom = $state(untrack(() => (demande.genre === 'renommer' ? demande.nom : '')));
  const lesPlaylists = $derived(playlists());
  const pret = $derived(nom.trim() !== '');
</script>

{#if demande.genre === 'creer' || demande.genre === 'renommer'}
  <Modale titre={demande.genre === 'creer' ? 'New playlist' : 'Rename playlist'} onfermer={onfermer}>
    <label class="champ">
      <span>Name</span>
      <!-- `autofocus` : la modale n'a qu'un champ, et c'est la seule chose à faire dedans. -->
      <!-- svelte-ignore a11y_autofocus -->
      <input
        type="text"
        autofocus
        bind:value={nom}
        placeholder="Jazz for late nights"
        onkeydown={(e) => {
          if (e.key !== 'Enter' || !pret) return;
          if (demande.genre === 'creer') oncreer(nom.trim());
          else if (demande.genre === 'renommer') onrenommer(demande.id, nom.trim());
        }}
      />
    </label>
    {#snippet pied()}
      <Bouton onclick={onfermer}>Cancel</Bouton>
      <Bouton
        variante="primaire"
        desactive={!pret}
        onclick={() => {
          if (demande.genre === 'creer') oncreer(nom.trim());
          else if (demande.genre === 'renommer') onrenommer(demande.id, nom.trim());
        }}
      >
        {demande.genre === 'creer' ? 'Create' : 'Rename'}
      </Bouton>
    {/snippet}
  </Modale>
{:else if demande.genre === 'supprimer'}
  <Modale titre="Delete playlist" onfermer={onfermer}>
    <p class="texte">
      « {demande.nom} » will be deleted. The tracks themselves stay in your library — a playlist
      is only an order of play.
    </p>
    {#snippet pied()}
      <Bouton onclick={onfermer}>Cancel</Bouton>
      <!-- Supprimer ferme la modale ET quitte la page, parce que la page qu'on regardait
           n'existe plus. C'est l'appelant qui s'en charge. -->
      <Bouton variante="danger" onclick={() => onsupprimer(demande.id)}>Delete</Bouton>
    {/snippet}
  </Modale>
{:else}
  <Modale titre="Add to playlist" onfermer={onfermer}>
    <p class="texte">{compte(demande.combien, 'track')} to add.</p>
    {#if lesPlaylists.length === 0}
      <p class="texte">No playlist yet. Create one from the sidebar, then try again.</p>
    {:else}
      <ul>
        {#each lesPlaylists as p (p.id)}
          <li>
            <button type="button" role="option" aria-selected="false" onclick={() => onchoisir(p.id)}>
              <MosaiquePochettes chemins={p.pistes} taille={32} />
              <span class="textes">
                <span class="nom">{p.nom}</span>
                <span class="compte">{compte(p.pistes.length, 'track')}</span>
              </span>
            </button>
          </li>
        {/each}
      </ul>
    {/if}
    {#snippet pied()}
      <Bouton onclick={onfermer}>Cancel</Bouton>
    {/snippet}
  </Modale>
{/if}

<style>
  .champ {
    display: flex;
    flex-direction: column;
    gap: var(--sp-sm);
    padding-bottom: var(--sp-sm);
  }

  .champ span {
    font-size: var(--fs-body);
    color: var(--color-text-muted);
  }

  input {
    height: 34px;
    padding: 0 var(--sp-md);
    border-radius: var(--radius-md);
    border: 1px solid var(--color-border-light);
    background: var(--color-bg-light);
    color: var(--color-text);
    font-size: var(--fs-label);
  }

  input:focus {
    outline: none;
    border-color: var(--color-border-muted);
  }

  .texte {
    margin: 0 0 var(--sp-md);
    font-size: var(--fs-body);
    line-height: 1.6;
    color: var(--color-text-muted);
  }

  ul {
    margin: 0;
    padding: 0 0 var(--sp-sm);
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: var(--sp-xs);
  }

  ul button {
    width: 100%;
    display: flex;
    align-items: center;
    gap: var(--sp-md);
    padding: var(--sp-sm);
    border-radius: var(--radius-md);
    text-align: left;
  }

  ul button:hover {
    background: var(--glass-md);
  }

  .textes {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }

  .nom {
    font-size: var(--fs-label);
    color: var(--color-text);
  }

  .compte {
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    color: var(--color-text-muted);
  }
</style>
