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
  //
  // ⚠️ **L'ÉTAT ROUGE EST DEVENU INATTEIGNABLE LE 2026-12-04**, et ce fichier ne l'a su que
  // parce qu'on est venu l'y brancher. L'égaliseur a rejoint les conditions du bit-perfect
  // côté moteur (`lecteur/publication.rs`), donc `bitPerfect && traitement` — l'ancienne
  // définition du rouge — ne peut plus être vrai : le drapeau tombe à faux dès que la courbe
  // bouge. Le croisement de la décision du 1er décembre demande donc **trois** entrées et non
  // deux : le drapeau, le traitement, et le rééchantillonnage, qui dit laquelle des deux
  // conditions manque. C'est aussi lui, et non le drapeau, qui décide de la flèche « ↓ » :
  // avec l'ancien code, un égaliseur actif sur un flux non converti affichait « 44,1 kHz ↓ »,
  // soit une conversion qui n'avait pas lieu.
  //
  // **Le rendu du métal vit dans `PlaqueMetal.svelte`**, et seulement pour l'état « metal ».
  // Les planches ne connaissent que celui-là : les trois autres sont nés de la décision du
  // 1er décembre, qui leur est postérieure. Les planches donnent donc la MATIÈRE de l'état
  // qu'elles montrent, et la décision donne les trois états qu'elles ignorent.
  import PlaqueMetal from './PlaqueMetal.svelte';
  import { frequence } from '../affichage';

  interface Props {
    sourceHz: number;
    sourceBits: number;
    sortieHz: number;
    /** Le format du fichier, pour la ligne de caractéristiques de la bande d'accueil. */
    format?: string;
    /** `hero` dans la bande d'accueil, `barre` dans la barre de lecture. */
    variante?: 'hero' | 'barre';
    /** Le drapeau du MOTEUR, ses quatre conditions comprises. Jamais une déduction. */
    bitPerfect: boolean;
    /** La sortie tourne-t-elle à la fréquence de la source ? Le second drapeau du moteur :
     *  il dit, quand le premier est faux, si c'est une conversion ou un traitement. */
    sansReechantillonnage: boolean;
    /** L'égaliseur traite-t-il le signal ? Faux quand sa courbe est plate. */
    traitement?: boolean;
    /** Cliquable quand un traitement tourne : la plaque est la porte de l'égaliseur. */
    onouvrir?: () => void;
  }

  let {
    sourceHz,
    sourceBits,
    sortieHz,
    format = '',
    variante = 'barre',
    bitPerfect,
    sansReechantillonnage,
    traitement = false,
    onouvrir,
  }: Props = $props();

  // Le moteur dit oui : alors rien ne traite, c'est l'une de ses quatre conditions.
  const metal = $derived(bitPerfect);
  // Il dit non alors que la fréquence est tenue : c'est l'égaliseur qui coûte le mot.
  const rouge = $derived(!bitPerfect && traitement && sansReechantillonnage);
  const gris = $derived(!bitPerfect && traitement && !sansReechantillonnage);

  const src = $derived(sourceBits > 0 ? `${sourceBits}/${Math.round(sourceHz / 1000)}` : frequence(sourceHz));
  const out = $derived(
    sansReechantillonnage ? src : `${frequence(sortieHz)} ↓`,
  );

  /** Ce que la plaque de métal écrit. La bande d'accueil nomme le format et les deux chiffres
   *  en clair ; la barre de lecture montre les DEUX bouts de la chaîne, parce que c'est là
   *  qu'on vérifie qu'ils sont égaux. */
  const specsMetal = $derived(
    variante === 'hero'
      ? [format.toUpperCase(), sourceBits > 0 ? `${sourceBits} bit` : null, frequence(sourceHz)]
          .filter((x) => x !== null && x !== '')
          .join(' · ')
      : `SRC ${src} → OUT ${out}`,
  );

  const ditMetal = $derived(
    `${specsMetal.replace(/ · /g, ', ').replace('→', 'to')}, bit perfect`,
  );
</script>

{#if metal}
  <PlaqueMetal specs={specsMetal} mot={variante === 'hero' ? 'BIT PERFECT' : 'Bit perfect'} dit={ditMetal} {variante} />
{:else}

<div class="plaque">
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

  {#if rouge}
    <p class="dit rouge">No longer bit-perfect — the equalizer is filtering the stream.</p>
  {:else if gris}
    <p class="dit">Processing on an already converted stream.</p>
  {/if}
</div>
{/if}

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

  .dit {
    margin: 0;
    font-size: var(--fs-caption);
    line-height: 1.4;
    color: var(--color-text-muted);
  }

  .dit.rouge {
    color: var(--color-error-muted);
  }

</style>
