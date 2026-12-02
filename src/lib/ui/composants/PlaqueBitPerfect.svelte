<script lang="ts">
  // La plaque qui montre la chaîne du signal, et qui nomme le bit-perfect quand il est vrai.
  //
  // C'est le composant le plus important de l'application. Un badge qui annoncerait « bit
  // perfect » ne prouverait rien ; celui-ci MONTRE les deux bouts de la chaîne, puis NOMME
  // ce que ça veut dire.
  //
  // **Le mot ne sort que s'il est en jeu** (décidé par Thomas le 1er décembre 2026). Il y a
  // deux faits, pas un : la sortie est-elle à la fréquence de la source, et un traitement
  // tourne-t-il ? Croisés, ils font quatre états :
  //
  //   sortie = source, rien           -> plaque métal, « BIT PERFECT »
  //   sortie = source, égaliseur      -> chaîne + avertissement ROUGE : du bit-perfect est perdu
  //   rééchantillonnée, rien          -> plaque neutre, « 96 kHz ↓ »
  //   rééchantillonnée, égaliseur     -> chaîne + note GRISE : rien à perdre, mais c'est dit
  //
  // Crier la perte sur un flux déjà converti, c'est alarmer pour rien — et user l'alarme qui
  // compte. ⚠️ Deux rappels : le drapeau du moteur ne compare que la FRÉQUENCE, jamais la
  // profondeur de bits (`audio_engine.rs` de V1, l.546) ; et une bande à 0 dB est bypassée
  // côté Rust, donc le traitement commence au premier gain qui bouge.
  import { frequence } from '../affichage';

  interface Props {
    sourceHz: number;
    sourceBits: number;
    sortieHz: number;
    /** Le drapeau du MOTEUR. Jamais une déduction sur le fichier. */
    bitPerfect: boolean;
    /** L'égaliseur traite-t-il le signal ? Faux tant que l'égaliseur n'est pas branché. */
    traitement?: boolean;
    /** Cliquable quand un traitement tourne : la plaque est la porte de l'égaliseur. */
    onouvrir?: () => void;
  }

  let { sourceHz, sourceBits, sortieHz, bitPerfect, traitement = false, onouvrir }: Props = $props();

  const metal = $derived(bitPerfect && !traitement);
  const rouge = $derived(bitPerfect && traitement);
  const gris = $derived(!bitPerfect && traitement);

  const src = $derived(sourceBits > 0 ? `${sourceBits}/${Math.round(sourceHz / 1000)}` : frequence(sourceHz));
  const out = $derived(
    bitPerfect ? src : `${frequence(sortieHz)} ↓`,
  );
</script>

<div class="plaque" class:metal class:cliquable={traitement} data-etat={metal ? 'metal' : rouge ? 'rouge' : gris ? 'gris' : 'neutre'}>
  <div class="chaine">
    <span class="lab">SRC</span>
    <span class="val">{src}</span>
    {#if traitement}
      <!-- Le segment EQ ouvre le panneau : la fonction cesse d'être introuvable sans ajouter
           un bouton, et elle n'apparaît que quand elle agit. -->
      <button type="button" class="eq" onclick={onouvrir} title="Equalizer is processing this stream">EQ</button>
    {/if}
    <span class="fleche" aria-hidden="true">&rarr;</span>
    <span class="lab">OUT</span>
    <span class="val">{out}</span>
  </div>

  {#if metal}
    <span class="mots" aria-hidden="true">BIT PERFECT</span>
  {/if}

  {#if rouge}
    <p class="dit rouge">No longer bit-perfect — the equalizer is filtering the stream.</p>
  {:else if gris}
    <p class="dit">Processing on an already converted stream.</p>
  {/if}
</div>

<style>
  .plaque {
    /* 190 px au minimum : sans largeur plancher, le bloc saute à chaque bascule entre les
       specs et les mots, et la colonne de la barre de lecture se redimensionne en rythme. */
    min-width: 190px;
    padding: var(--sp-sm) var(--sp-md);
    border-radius: var(--radius-sm);
    background: var(--fond-plaque);
    border: 1px solid var(--color-border-light);
    display: flex;
    flex-direction: column;
    gap: 4px;
    position: relative;
    overflow: hidden;
  }

  .chaine {
    display: flex;
    align-items: center;
    gap: 6px;
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    letter-spacing: 0.04em;
    white-space: nowrap;
  }

  .lab {
    color: var(--color-text-faint);
  }

  .val {
    color: var(--color-text-muted);
    font-variant-numeric: tabular-nums;
  }

  .fleche {
    color: var(--color-text-faint);
  }

  .eq {
    font-family: var(--font-mono);
    font-size: var(--fs-caption);
    padding: 1px 5px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--glass-hi);
    color: var(--color-text);
    background: var(--glass-md);
  }

  .eq:hover {
    background: var(--glass-hi);
  }

  /* Sortie identique à la source, et rien dans la chaîne : tout passe au platine. */
  .plaque.metal {
    background: color-mix(in srgb, var(--metal-platine) 8%, transparent);
    border-color: color-mix(in srgb, var(--metal-platine) 35%, transparent);
  }

  .plaque.metal .val {
    color: var(--metal-platine);
    font-weight: 700;
    text-shadow: 0 0 6px color-mix(in srgb, var(--metal-platine) 50%, transparent);
  }

  .plaque.metal .lab,
  .plaque.metal .fleche {
    color: color-mix(in srgb, var(--metal-platine) 60%, transparent);
  }

  /* Le cycle : les specs se lisent, puis les mots sortent, puis on revient. Les deux parts
     partagent la même durée, ce qui les garde en phase. Le cycle est réparti en TEMPS DE
     LECTURE et non en pourcentages hérités : raccourcir la durée sans toucher aux parts
     avait donné un mot visible 0,65 s, illisible. */
  .plaque.metal .chaine {
    animation: specs 15s var(--ease-smooth) infinite;
  }

  .mots {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: var(--font-mono);
    font-size: 9px;
    font-weight: 700;
    letter-spacing: 3px;
    color: var(--metal-platine);
    opacity: 0;
    animation: mots 15s var(--ease-smooth) infinite;
  }

  @keyframes specs {
    0%, 74% { opacity: 1; }
    78%, 94% { opacity: 0; }
    98%, 100% { opacity: 1; }
  }

  @keyframes mots {
    0%, 74% { opacity: 0; }
    78%, 94% { opacity: 1; }
    98%, 100% { opacity: 0; }
  }

  .dit {
    margin: 0;
    font-size: var(--fs-caption);
    line-height: 1.4;
    color: var(--color-text-muted);
  }

  .dit.rouge {
    color: var(--color-error-muted);
  }

  /* Tout s'arrête : les specs restent affichées, les mots restent cachés. Un cycle de 15 s
     sur l'élément le plus regardé de l'écran est exactement ce qu'une réduction des
     animations demande de supprimer. */
  @media (prefers-reduced-motion: reduce) {
    .plaque.metal .chaine,
    .mots {
      animation: none;
    }

    .mots {
      opacity: 0;
    }
  }
</style>
