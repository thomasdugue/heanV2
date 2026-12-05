---
name: verifier-un-token-nouveau
description: Comment vérifier la règle de l'ADR 0023 « un token nouveau nomme une valeur existante » — les planches ne sont pas dans le dépôt, et la ligne « N relevées (ADR 0023) » de tokens.md dérive sans que rien ne la recompte
metadata:
  type: reference
---

**Les planches du canevas ne sont pas dans le dépôt.** `bootstrap/02-design/` ne contient que
`tokens.css`, `tokens-canevas.css`, `DESIGN-SYSTEM.md`, `ECARTS-DESIGN.md` et
`reference/` (le code **V1**, pas le canevas). Les dix-huit planches et `ds/hean/tokens.json`
vivent ailleurs : `grep` ne peut donc **pas** confirmer qu'une valeur est « relevée sur la
planche ». Ce qui est vérifiable dans le dépôt :

1. le commentaire posé **au-dessus du token** dans `bootstrap/02-design/tokens-canevas.css`
   (la source du générateur — `src/styles/tokens.css` est généré, ne jamais le lire comme source) ;
2. la table mesurée du document de revue (`docs/REVUE-CONFORMITE-CANEVAS-<date>.md`), qui donne
   « canevas contre app », nombre contre nombre ;
3. qu'aucun token existant ne porte déjà la valeur — et s'il la porte, pourquoi on n'a pas réutilisé
   (cas vu : `--color-text-secondary` = `#ccc` = `--color-accent-hover`, justifié par le registre).

**Le piège de comptage.** `tools/gen/tokens.mjs` (l. ~100) écrit
« `${desPlanches.length} relevées sur les planches (ADR 0023)` » dans `docs/generated/tokens.md`.
Ce nombre se met à jour tout seul, l'ADR non : l'amendement du 2026-12-03 de l'ADR 0023 annonce
**23** tokens, et toute vague de conformité qui en ajoute fait dire au fichier généré 26, 29… en
renvoyant à un texte qui en nomme 23. **C'est exactement le défaut que cet amendement avait été
écrit pour réparer**, et rien ne le recompte. À signaler à chaque diff qui ajoute un token.

**Why:** sans la planche sous la main, « relevé » est une affirmation ; la seule chose qui en reste
dans le dépôt est le commentaire à côté de la donnée et la table de la revue — et un nombre écrit à
la main que personne ne recompte est un mensonge en attente (ADR 0005).
**How to apply:** relire un diff de tokens = les trois points ci-dessus, puis vérifier si un ancien
token perd son dernier usage (`grep -rn "var(--x)" src/` ; `css-variables-definies.test.ts` ne voit
que le sens usage→définition, donc un token orphelin passe au vert). Voir
[[verifier-les-comptes-dinvariants]] pour la même méthode sur les comptes d'invariants.
