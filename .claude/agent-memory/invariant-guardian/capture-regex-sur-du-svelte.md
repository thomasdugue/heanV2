---
name: capture-regex-sur-du-svelte
description: Dans un test qui lit la FORME d'un .svelte, une capture de balise en [^>]* se coupe au premier `=>` d'un gestionnaire fléché — toute assertion `not.toContain` sur ce fragment devient verte quoi qu'il arrive
metadata:
  type: reference
---

Piège de vérification, trouvé le 2026-12-05 sur `tests/ux/home.test.ts:85`.

```js
const grille = /<div class="grille"[^>]*>/.exec(accueil)?.[0] ?? '';
```

Le balisage Svelte met des **flèches** dans ses attributs
(`oncontextmenu={(e) => auMenuAlbum(joues, e)}`). `[^>]*` s'arrête donc au `>` du `=>`, pas à
celui de la balise : la capture vaut
`<div class="grille" onclick={auClicJoue} oncontextmenu={(e) =>`. Mesuré en rejouant la regex
sur les deux états (correct et fautif), au lieu de le déduire.

**Conséquence, et c'est elle qui compte** : une interdiction du type
`expect(grille).not.toContain('auClic(')` est **verte dans les deux états**, puisque le nom
interdit tombe toujours au-delà de la troncature. L'assertion positive
(`toContain('onclick={auClicJoue}')`) mord encore, parce que ce qu'elle cherche est avant la
première flèche — d'où un trou **partiel** : la règle reste tenue, mais par une seule des deux
assertions, et personne ne le voit.

**Why:** c'est la famille « éprouver un détecteur plutôt que le supposer » de
`hean-invariants/SKILL.md` appliquée au balisage : un test de forme sur du Svelte produit de la
confiance sans la mériter, et aucun auto-test ne le montre puisque le test est vert.
**How to apply:** devant tout test qui `exec()` une regex sur un `.svelte`, **rejouer la regex
sur l'état fautif** (un `node` de dix lignes suffit) avant de conclure que l'assertion protège
quoi que ce soit. Préférer une capture bornée explicitement (jusqu'à `role="presentation">`, ou
`[\s\S]*?>` non gourmand ancré sur la fin réelle de la balise) plutôt que `[^>]*`. Même
réflexe que [[verifier-les-assertions-de-matiere-reelle]].
