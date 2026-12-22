<script lang="ts">
  // La section « Privacy » de la planche `PanSettings`.
  //
  // **Il n'y a pas d'interrupteur « Send error reports », et ce n'est pas un oubli : heanV2
  // n'envoie aucun rapport d'erreur.** V1 avait Sentry, donc son interrupteur avait un sens —
  // et son RGPD. heanV2 n'a aucun client de télémétrie : aucune panne, aucun plantage, aucune
  // trace ne quitte cette machine, jamais, et il n'y a donc rien à éteindre. Dessiner
  // l'interrupteur quand même serait pire qu'inutile : il laisserait croire que par défaut
  // quelque chose part.
  //
  // Ce que cet écran dit à la place est la seule chose qu'un écran de confidentialité doive
  // dire : **ce qui sort, quand, et sur quel geste.** Deux choses sortent, les deux à la
  // demande, et le détail est ouvrable.
  import { preferences } from '../../etat/preferences.svelte';
</script>

<section>
  <h3>Privacy</h3>

  <p class="desc">
    Hean has no analytics and no crash reporting. Nothing leaves this Mac on its own — not your
    library, not your file paths, not what you listen to.
  </p>

  <div class="lignes">
    <p class="desc">
      <span class="quoi">Feedback</span> — only when you fill in the feedback form and press
      send. It shows you the exact diagnostics block before it goes, and it goes to Hean's issue
      tracker.
    </p>
    <p class="desc">
      <span class="quoi">Update check</span> — a request to GitHub's public API asking which
      version is the latest. It sends no data about you or this Mac, and it is
      {preferences().verifierLesMisesAJour ? 'on' : 'off'} right now (Updates, above).
    </p>
  </div>

  <!-- « What gets sent » de la planche : replié, parce que la plupart du temps on veut la
       phrase du haut, et dépliable, parce qu'un « nous respectons votre vie privée » sans
       détail n'est qu'une affirmation. -->
  <details>
    <summary>What a feedback report contains</summary>
    <ul>
      <li>
        <span class="oui">Sent</span> — what you typed (summary, description, and your email
        if you filled it in), the app version, and the diagnostics block shown to you in the
        form: macOS version, audio output, current format.
      </li>
      <li>
        <span class="non">Not sent</span> — your file paths, your library, your listening
        history, logs, or anything you did not type into that form.
      </li>
      <li>
        <span class="oui">Note</span> — a report becomes a public issue on Hean's tracker. Write
        it as something you would be comfortable having read.
      </li>
    </ul>
  </details>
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

  .lignes {
    display: flex;
    flex-direction: column;
    gap: var(--sp-sm);
  }

  .desc {
    margin: 0;
    font-size: var(--fs-body);
    line-height: 1.6;
    color: var(--color-text-muted);
  }

  .quoi {
    color: var(--color-text);
  }

  details {
    font-size: var(--fs-body);
    color: var(--color-text-muted);
  }

  summary {
    cursor: pointer;
    color: var(--color-text);
    font-size: var(--fs-label);
  }

  summary:focus-visible {
    outline: 1px solid var(--color-accent);
    outline-offset: 2px;
  }

  ul {
    margin: var(--sp-sm) 0 0;
    padding: 0 0 0 var(--sp-base);
    display: flex;
    flex-direction: column;
    gap: var(--sp-xs);
    line-height: 1.6;
  }

  /* « Sent » en chasse fixe : une étiquette qu'on relit en diagonale, pas de la prose. */
  .oui {
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--color-text);
  }

  /* « Not sent » est la seule ligne de la liste que la planche écrit en DM Sans et en rouge
     atténué, et c'est juste : elle ne nomme pas une étiquette, elle nomme ce que Hean NE fait
     pas — vos chemins, votre bibliothèque, vos écoutes. L'app l'avait en `--color-text-dimmed`,
     qui donne 3,4:1 sur le fond, sous le seuil, et dont la note du système réserve l'usage au
     texte de 24 px et plus. C'était donc aussi un défaut d'accessibilité, sur du 10 px.
     (La valeur n'est pas écrite ici : le détecteur de couleurs en dur lit les commentaires du
     bloc `<style>` aussi, et il a raison de le faire.) */
  .non {
    font-size: var(--fs-caption);
    color: var(--color-error-muted);
  }
</style>
