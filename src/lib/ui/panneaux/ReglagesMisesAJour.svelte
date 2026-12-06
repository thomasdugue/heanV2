<script lang="ts">
  // La section « Updates » de la planche `PanSettings`.
  //
  // **Il n'y a pas de bouton « Install », et c'en est le fait marquant.** La planche en pose
  // un ; l'installer demanderait l'updater de Tauri, donc une clé de signature, un
  // `latest.json` publié à chaque version et un tarball fabriqué après la notarisation — les
  // quatre étapes manuelles du guide de release de V1. heanV2 n'a aucune de ces pièces, et un
  // bouton « Install » qui échouerait est précisément la faute qu'on ne refait pas. Ce qui est
  // montré est donc ce qui est VRAI : il existe une version plus récente, voici son numéro,
  // voici l'adresse de sa page. Le reste revient avec la chaîne de release.
  //
  // **L'adresse est du texte sélectionnable, pas un lien.** heanV2 n'embarque aucun ouvreur
  // d'URL (`tauri-plugin-opener` serait une dépendance de plus, et un `<a href>` dans une
  // WebView Tauri ouvre la page DANS la fenêtre de l'application, par-dessus le lecteur).
  // Copier une ligne est moins élégant que cliquer ; perdre son écran de musique au profit
  // d'une page GitHub l'est beaucoup moins.
  import BoutonMono from '../composants/BoutonMono.svelte';
  import Interrupteur from '../composants/Interrupteur.svelte';
  import { changerUnePreference, preferences } from '../../etat/preferences.svelte';
  import { checkForUpdate, type Publication } from '../../../ipc/client';
  import { plusRecente } from '../versions';

  interface Props {
    /** La version de CETTE application, telle que le Rust la déclare. */
    version: string | null;
  }

  let { version }: Props = $props();

  type Resultat =
    | { genre: 'rien' }
    | { genre: 'encours' }
    | { genre: 'ajour' }
    | { genre: 'nouvelle'; publication: Publication }
    | { genre: 'echec'; message: string };

  let resultat = $state<Resultat>({ genre: 'rien' });

  async function verifier(): Promise<void> {
    resultat = { genre: 'encours' };
    try {
      const p = await checkForUpdate();
      // `null` = le dépôt n'a aucune publication. C'est le cas aujourd'hui, et le dire est
      // plus honnête que « up to date », qui laisserait croire qu'une comparaison a eu lieu.
      if (p === null) {
        resultat = { genre: 'echec', message: 'No release has been published yet.' };
        return;
      }
      resultat = plusRecente(p.version, version ?? '0.0.0')
        ? { genre: 'nouvelle', publication: p }
        : { genre: 'ajour' };
    } catch (e) {
      resultat = { genre: 'echec', message: String(e) };
    }
  }
</script>

<section>
  <h3>Updates</h3>

  <div class="ligne">
    <span class="textes">
      <span class="lab">Auto-check</span>
      <span class="desc">Ask GitHub for a newer version on startup. Nothing is sent.</span>
    </span>
    <Interrupteur
      allume={preferences().verifierLesMisesAJour}
      libelle="Check for updates on startup"
      onbascule={(v) => changerUnePreference('verifierLesMisesAJour', v)}
    />
  </div>

  <div class="ligne">
    <span class="lab">Current version: {version ?? '—'}</span>
    <BoutonMono variante="nu" onclick={() => void verifier()} desactive={resultat.genre === 'encours'}>
      {resultat.genre === 'encours' ? 'Checking…' : 'Check'}
    </BoutonMono>
  </div>

  {#if resultat.genre === 'ajour'}
    <p class="desc">Hean is up to date.</p>
  {:else if resultat.genre === 'nouvelle'}
    <p class="nouvelle">
      {resultat.publication.etiquette} is available{resultat.publication.prepublication
        ? ' (pre-release)'
        : ''}.
    </p>
    <!-- Pas de téléchargement : l'adresse, à copier. Voir l'en-tête. -->
    <p class="desc">Download it from its release page:</p>
    <code data-selectable>{resultat.publication.page}</code>
  {:else if resultat.genre === 'echec'}
    <p class="desc">{resultat.message}</p>
  {/if}
</section>

<style>
  section {
    padding: var(--sp-lg);
    display: flex;
    flex-direction: column;
    gap: var(--sp-md);
    border-bottom: 1px solid var(--glass-border);
  }

  h3 {
    margin: 0;
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.16em;
    text-transform: uppercase;
    font-weight: 400;
    color: var(--color-text-muted);
  }

  .ligne {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--sp-base);
  }

  .textes {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .lab {
    font-size: var(--fs-body);
    color: var(--color-text-secondary);
  }

  .desc {
    margin: 0;
    font-size: var(--fs-body);
    line-height: 1.6;
    color: var(--color-text-muted);
  }

  .textes .desc {
    font-size: var(--fs-caption);
  }

  /* V1 posait cette ligne en ambre. Le blanc plein, ici : la palette de heanV2 est
     monochrome, l'accent EST le blanc, et ajouter une couleur d'alerte au jeu de tokens pour
     une ligne serait une décision de système de design prise dans un coin. Entre les gris qui
     l'entourent, le blanc ressort autant. */
  .nouvelle {
    margin: 0;
    font-size: var(--fs-body);
    line-height: 1.6;
    color: var(--color-text);
  }

  code {
    font-family: var(--font-mono);
    font-size: var(--fs-small);
    color: var(--color-text);
    overflow-wrap: anywhere;
  }
</style>
