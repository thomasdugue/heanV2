<script lang="ts">
  // La section « Playback » de la planche `PanSettings` : deux lignes, et elles ne se
  // ressemblent pas.
  //
  // **« Auto-resume » est un vrai interrupteur**, et il commande vraiment quelque chose :
  // `ui/coquille/reprise.svelte.ts`. Il fait ce que V1 faisait — la dernière piste est remise
  // dans la barre, prête — et la description le DIT, parce que « resume » promet un peu plus
  // que ça : rien ne joue tout seul au lancement, et la position n'est pas restaurée.
  //
  // **« Gapless playback » n'est PAS un interrupteur, et c'est la décision la plus discutable
  // de cet écran.** heanV2 est enchaîné par construction : `audio/lecteur/mod.rs` garde le
  // même tampon tant que le format ne change pas, donc il n'y a aucune machinerie à allumer.
  // L'éteindre voudrait dire INSÉRER du silence exprès — écrire du code pour dégrader le son,
  // dans une application d'écoute. L'interrupteur de V1 avait la bonne géométrie et ne
  // commandait rien : plutôt que de le redessiner vide, cet écran dit l'état réel et son
  // unique limite — le changement de fréquence, estimé à environ 200 ms dans
  // `audio/lecteur/mod.rs` et irréductible (le DAC reverrouille sa PLL). Le texte à l'écran
  // ne donne pas ce chiffre : il n'a pas été mesuré sur une vraie sortie, et INV-28 interdit
  // d'annoncer un nombre dont on ne peut pas dire d'où il vient.
  //
  // Et pourquoi ce n'est pas un interrupteur ici : le rendre réglable touche la zone audio,
  // que ce travail d'interface n'a pas le droit d'ouvrir (règle de zone).
  import Interrupteur from '../composants/Interrupteur.svelte';
  import { changerUnePreference, preferences } from '../../etat/preferences.svelte';
</script>

<section>
  <h3>Playback</h3>

  <div class="ligne">
    <span class="textes">
      <span class="lab">Auto-resume</span>
      <span class="desc">
        Puts the last track you played back in the player on startup, paused. Hean never starts
        playing on its own, and playback restarts from the beginning of the track.
      </span>
    </span>
    <Interrupteur
      allume={preferences().repriseAuto}
      libelle="Auto-resume"
      onbascule={(v) => changerUnePreference('repriseAuto', v)}
    />
  </div>

  <div class="ligne">
    <span class="textes">
      <span class="lab">Gapless playback</span>
      <span class="desc">
        Always on — there is nothing to switch. Hean keeps the same audio buffer from one track
        to the next, so a live album or a DJ mix plays through without a seam. The one
        exception: when the next track has a different sample rate, the DAC has to relock its
        clock, which takes a short silence no player can avoid.
      </span>
    </span>
    <span class="etat">Always on</span>
  </div>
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

  .textes .desc {
    font-size: var(--fs-caption);
    line-height: 1.6;
    color: var(--color-text-muted);
  }

  /* Un ÉTAT, pas un contrôle : pas de rail, pas de pastille, rien à cliquer. Un interrupteur
     désactivé aurait dit « on pourrait, mais pas maintenant », ce qui est faux. */
  .etat {
    flex: 0 0 auto;
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--color-text-muted);
    padding-top: 2px;
  }
</style>
