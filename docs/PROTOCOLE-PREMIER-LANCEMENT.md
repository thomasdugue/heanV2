# Protocole — le premier lancement, et ses sept pannes

Ce que les tests ne peuvent pas prouver : qu'un écran **se lit**. `tests/unit/bienvenue.test.ts`
éprouve les sept pannes — laquelle se déclenche, ce qu'elle dit, où le parcours retombe — mais
aucun test ne dira si le bloc est lisible, si le bouton est trouvable, ni si la phrase t'aurait
aidé le jour où ton NAS a refusé. Ça se regarde, et ça demande un vrai NAS.

Compte **vingt minutes** pour les trois premières parties, plus le temps d'un scan pour la
quatrième. Les étapes 1 à 3 sont dans l'ordre.

```bash
cd $HOME/Documents/Thomas/heanV2 && npm run tauri dev
```

## 0. Se remettre dans l'état d'un premier lancement

L'écran n'apparaît que si **trois** conditions tiennent (`etat/premier-lancement.svelte.ts`) :
la bibliothèque est chargée, elle est vide, et aucune source n'est déclarée. Il faut donc écarter
le dossier de données — et **les deux**, pas seulement celui de V2 :

```bash
mv "$HOME/Library/Application Support/hean" "$HOME/Library/Application Support/hean.de-cote" && mv "$HOME/Library/Application Support/noir" "$HOME/Library/Application Support/noir.de-cote"
```

⚠️ **`noir/` compte autant que `hean/`.** L'ADR 0003 fait migrer `noir/` vers `hean/` au premier
lancement : n'écarter que `hean/` ferait entrer toute la bibliothèque de V1, et l'écran de
bienvenue ne s'afficherait pas. Les deux `mv` se défont dans l'autre sens à la fin.

Puis, dans la console de la fenêtre (clic droit › Inspect Element › Console) :

```bash
localStorage.removeItem('hean.bienvenue.vue')
```

Recharge. La boîte doit s'ouvrir sur « Where is your music? », trois traits en haut, le premier
long.

## 1. Le chemin qui marche

1. **Les trois traits avancent.** « Network drive » → le deuxième trait s'allonge, le premier
   reste clair. Au choix du partage, le troisième. Sur l'indexation, les traits disparaissent :
   ce n'est plus une question.
2. **La machine se trouve toute seule.** Ton NAS doit apparaître avec son nom et son adresse, et
   la ligne du dessus doit dire combien ont répondu.
3. **Le mot de passe ne reste pas à l'écran.** Connecte-toi, reviens en arrière par « Another
   machine », repars : le champ doit être vide.
4. **Deux lignes et non une** (écart 17). Dans un partage, descends dans un dossier, puis
   **clique** un sous-dossier sans y entrer. La ligne grise du haut doit montrer où tu es, la
   ligne verte du bas `Will add //…/<le sous-dossier cliqué>`. Re-clique : elle revient au
   dossier courant.
5. **Le retour se nomme** (écart 18). À la racine d'un partage : « All shares ». Deux niveaux
   plus bas : « Back to <le dossier parent> ». Jamais `..`.
6. **Le scan démarre et ne promet rien.** Aucun pourcentage, aucune durée annoncée — un ruban qui
   traverse, le chemin scanné, et le temps écoulé qui monte.
7. **La fin compte juste.** Le nombre de pistes doit correspondre à ce que la sidebar affiche
   ensuite. Si des fichiers sont illisibles, la seconde phrase doit le dire.

## 2. Les sept pannes

Chacune doit laisser un bloc **qui reste** (pas un bandeau), avec une cause qui nomme ta machine,
un geste à faire, « Technical detail » replié, et **au moins un bouton qui avance**.

| Panne | Comment la provoquer |
|---|---|
| **1. La recherche échoue** | Réglages système › Confidentialité et sécurité › Réseau local : retire Hean. Relance la recherche. Le geste doit renvoyer à ce réglage-là |
| **2. Personne ne répond** | Éteins le NAS, puis « Search again ». ⚠️ Le piège de V1 : « Scanning network… » tournait **sans fin**. Ici la recherche doit se terminer et le dire |
| **3. La connexion est refusée** | Un mot de passe faux. Le bloc doit nommer trois choses à vérifier dans l'ordre, et **ne pas** prétendre savoir laquelle — SMB ne le dit pas |
| **4. Aucun partage** | Un compte qui ne voit rien (DSM › Dossier partagé › Permissions, tout retirer), ou « Connect as guest » sur un NAS où l'invité est fermé |
| **5. Le partage refuse sa liste** | Un partage visible mais interdit en lecture au compte utilisé |
| **6. L'enregistrement échoue** | `chmod 500 "$HOME/Library/Application Support/hean"` juste avant « Add selected folder ». ⚠️ Remets `chmod 700` après. L'écran **ne doit pas** passer à l'indexation : il n'y aurait rien à indexer |
| **7. Le scan s'interrompt** | Lance le scan, puis coupe le Wi-Fi ou endors le NAS. ⚠️ **C'est l'étape qui compte le plus** : en V1 l'écran restait là, le compteur figé, sans aucun bouton. Ici, deux issues — « Scan again » et « Keep what was read » |

Après la 7, vérifie le geste qu'elle promet : la source doit être **dans** Réglages › Network, et
« Scan this share » doit la reprendre. Si elle n'y est pas, la phrase mentait.

## 3. Ce que l'écran ne sait pas faire, et c'est voulu

- **Aucun compteur de fichiers pendant le scan.** `scan_network_source` ne rend un rapport qu'à la
  fin et n'émet rien pendant : le chiffre n'existe pas côté interface. L'afficher demanderait un
  canal de progression côté Rust. Même limite que le bloc « Indexing » de la barre latérale.
- **Aucune durée annoncée.** Le scan de ton NAS a pris 36 min, mesurées le 2026-11-25 sur
  3 116 pistes — un chiffre qui ne dit rien de celui de quelqu'un d'autre. V1 annonçait « environ
  deux minutes », estimées et jamais mesurées : c'est la faute qui a fait naître INV-28.

## 4. Remettre en place

```bash
rm -rf "$HOME/Library/Application Support/hean" && mv "$HOME/Library/Application Support/hean.de-cote" "$HOME/Library/Application Support/hean" && mv "$HOME/Library/Application Support/noir.de-cote" "$HOME/Library/Application Support/noir"
```

⚠️ Le `rm -rf` ne porte que sur le dossier **fabriqué par le test**. Relis la ligne avant de la
lancer : c'est la seule de ce document qui détruit quelque chose.
