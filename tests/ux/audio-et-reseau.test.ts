// Comportements de l'audio (phase 1) et du NAS (phase 5).
// Cinq des six restants sont des pièges de plateforme : ils reviendront quelle que soit la techno.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { aPorter } from './_contrat';

const RACINE = resolve(import.meta.dirname, '../..');
const lire = (p: string): string => readFileSync(join(RACINE, p), 'utf8');

describe('audio', () => {
  it('V007 — les touches media contrôlent Hean même si Apple Music tourne', () => aPorter('V007'));
  it('V008 — une session AirPlay survit à un changement de device', () => aPorter('V008'));
});

describe('réseau', () => {
  it('V009 — aucun dialogue Keychain au lancement', () => aPorter('V009'));

  it('W005 — l’UI ne gèle pas quand le NAS est injoignable', () => {
    // **LA CAUSE V1 EST UN FIL**, donc c'est le fil qu'on vérifie — la même forme que l'ordre
    // de W001. `get_cover` et `write_metadata` faisaient leur I/O SMB sur le fil qui reçoit
    // les messages de la fenêtre : pendant les trente-six minutes d'un scan, plus rien ne
    // passait. Le gel n'était pas une lenteur, c'était une file bloquée.
    //
    // Ce que ce test NE prouve pas : les 60 fps à l'écran. Ça se mesure sur un rendu, et la
    // régression visuelle est gelée (ADR 0017). Il prouve le mécanisme, aux deux bouts.

    // 1. Côté Rust, les deux coupables que la fiche NOMME. La règle générale — toute commande
    //    qui attend le réseau ou le disque sort du fil — est détectée sur l'ensemble des
    //    commandes par `tests/architecture/commandes-hors-du-fil.test.ts`, qui tire sa liste
    //    du code et suit les fonctions privées. Ici on épingle les deux que V1 a cassées,
    //    pour que la fiche garde sa trace même si le détecteur change de forme.
    expect(lire('src-tauri/src/commands/pochettes.rs')).toMatch(
      /pub async fn cover_for_album[\s\S]{0,600}hors_du_fil/,
    );
    expect(lire('src-tauri/src/commands/bibliotheque.rs')).toMatch(
      /pub async fn write_metadata[\s\S]{0,600}hors_du_fil/,
    );

    // 2. Côté frontend, le même gel se refait en JS sans qu'aucun fil Rust soit en cause : un
    //    rendu qui ATTEND une pochette gèle sa vue tout seul. `Pochette.svelte` ne l'attend
    //    pas — elle lance la demande et pose l'image quand elle vient.
    const pochette = lire('src/lib/ui/composants/Pochette.svelte');
    expect(pochette, 'la demande est lancée sans être attendue').toMatch(/void p\s*\.then\(/);
    expect(pochette, 'une pochette illisible laisse la case vide, pas une erreur').toMatch(/\.catch\(/);

    // 3. Et la file est bornée AVANT l'appel, pas après : un jeton pris après l'aller-retour
    //    ne borne rien, et ouvrir la grille des albums sur un NAS endormi empilerait trois
    //    cents lectures derrière celle qu'on regarde.
    //
    //    Que la borne TIENNE, et que la file locale soit indépendante de la distante, est
    //    éprouvé pour de vrai — en exécution, pas sur la forme — par
    //    `tests/unit/pochettes-file.test.ts`. Ici on ne garde que l'ordre, parce que c'est
    //    la seule moitié que W005 a cassée en V1.
    const file = lire('src/lib/library/pochettes.ts');
    const jeton = file.indexOf('.jeton()');
    const appel = file.indexOf('await appel()');
    expect(jeton, 'un jeton est pris').toBeGreaterThan(-1);
    expect(appel, 'la commande est appelée').toBeGreaterThan(-1);
    expect(jeton, 'le jeton est pris avant l’appel').toBeLessThan(appel);
  });

  it('W008 — les fichiers temporaires SMB ne s’accumulent pas', () => aPorter('W008'));
});
