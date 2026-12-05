---
name: perimetre-du-verdict-de-check
description: Ce que ./check fait ROUGIR et ce qu'il se contente d'afficher — tests/ux est hors du verdict de `npm run test`, mais check-comportements.mjs le rattrape en entier depuis le 2026-11-25, y compris les tests sans Vxxx
metadata:
  type: reference
---

Dans `./check`, le bloc « comportements UX » capture la sortie de `npm run test:ux` dans une
variable **sans jamais toucher `fail`** : ce bloc-là est un tableau de bord. Le verdict de
`npm run test` a pour périmètre `vitest.config.ts` — `tests/architecture/**`, `tests/unit/**`,
et `tests/ux/contrat-complet.test.ts` **uniquement** (vérifié le 2026-12-05 : toujours vrai).

**Mais `tests/ux/` n'est plus hors verdict pour autant**, et c'est la correction à retenir :
`./check` lance `run "comportements portés" node tools/check-comportements.mjs`, et `run()` met
`fail=1`. Ce script compose le verdict en trois sections :
1. un comportement **porté** doit passer (sinon « RÉGRESSION — Vxxx … ») ;
2. un comportement **à porter** doit échouer (sinon : retirer son `aPorter()`) ;
3. **§3, depuis le 2026-11-25 : tout test de `tests/ux/` qui ne cite aucun `Vxxx`/`Wxxx` est
   un test ordinaire et doit passer** (`tools/check-comportements.mjs`, boucle sur
   `json.testResults` qui saute `TITRES_DE_COMPORTEMENT` et les titres en `^[VW]\d{3}`).

**Donc le troisième trou que j'avais relevé le 2026-11-25 est FERMÉ** : un test ajouté dans
`tests/ux/` sans identifiant de contrat *est* surveillé, contrairement à ce que cette note
disait jusqu'au 2026-12-05. Vérifié en relisant §3 à l'occasion du diff « Recently Played
lance l'album » (`tests/ux/home.test.ts`), dont le commentaire annonçait exactement ça — et
il avait raison.

**Why:** la version précédente de cette note m'aurait fait signaler à tort « ce test n'est
surveillé par rien », c'est-à-dire reprocher à un diff un trou déjà bouché — le symétrique du
faux positif de [[zone-audio-chemins-rust-seulement]].
**How to apply:** sur un diff qui ajoute un test dans `tests/ux/`, la question n'est plus
« est-il dans le périmètre ? » mais **« son titre cite-t-il un `Vxxx` ? »** — s'il en cite un,
il bascule dans le compte des portés et doit passer ; sinon §3 l'exige vert. Reste à vérifier
dans les deux cas que les **assertions** mordent vraiment : voir
[[capture-regex-sur-du-svelte]] et [[verifier-les-assertions-de-matiere-reelle]].
