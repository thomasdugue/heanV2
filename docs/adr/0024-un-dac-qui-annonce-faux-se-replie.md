# 0024 — Un DAC qui annonce une fréquence sans la tenir se replie comme un DAC incapable

- **Date** : 2026-12-05
- **État** : Acceptée
- **Décideur** : **Thomas**, le 2026-12-05, après lecture de l'état réel du code.
- **Complète** : [0018](0018-le-bit-perfect-est-un-etat-affiche.md), dont elle prolonge la
  doctrine au seul cas qu'il ne traitait pas. Ne remplace rien.

## La décision, dans les mots de Thomas

> « Le son doit être dégradé uniquement quand le DAC n'est pas capable de lire la fréquence du
> fichier source. S'il n'est pas capable, alors il doit mettre la fréquence la plus haute pour
> la dégrader le moins possible. Alors, dans le player, il doit y avoir un indicateur qui dit
> qu'on a downgradé le son, on affiche la fréquence du fichier source et on affiche la
> fréquence de sortie pour que ce soit clair. »

Trois des quatre pièces existaient déjà et ont été vérifiées avant d'écrire une ligne : le
repli (`meilleure_frequence_supportee`), les deux chiffres (`Negociation`), l'affichage
(`PlaqueBitPerfect.svelte`, `SRC → OUT` et la plaque métal perdue). **Seul le quatrième cas
manquait**, et c'est lui que cet ADR tranche.

## Le cas : le périphérique dit oui, puis fait non

`definir_frequence_du_peripherique` écrit la fréquence, attend 100 ms, **et la relit** —
parce que `AudioObjectSetPropertyData` peut rendre `0` sans que le matériel ait suivi.
Mesuré sur les écouteurs de Thomas : ils annoncent 88 200 Hz dans
`kAudioDevicePropertyAvailableNominalSampleRates`, le HAL accepte l'écriture, et la relecture
rend **44 100**.

Jusqu'ici, cet écart levait `ErreurAudio::FormatRefuse`, donc **le morceau ne partait pas du
tout**. Un DAC qui annonce faux rendait muette toute une partie du catalogue, sans que rien ne
dise pourquoi.

Or un périphérique qui n'applique pas la fréquence qu'il annonce **n'en est pas capable** :
c'est la même incapacité que celle d'un haut-parleur qui plafonne à 96 kHz, découverte un cran
plus tard. Elle se traite donc de la même façon — on joue, converti, et on l'affiche.

## Décision

1. `definir_frequence_du_peripherique` rend la fréquence **obtenue** (`Result<u32>`) et ne
   lève plus `FormatRefuse`. Un écart reste journalisé en `warn!` : c'est la seule trace qui
   distingue « le DAC a menti » de « le fichier était en 44,1 ».
2. L'appelant (`backend.rs`) prend ce retour comme fréquence de sortie, et non la fréquence
   demandée. `Negociation` compare donc la source à ce que le matériel sert **réellement**,
   `sans_reechantillonnage()` tombe à faux, et la plaque affiche `SRC 24/88 → OUT 44,1 kHz ↓`
   sans badge bit-perfect — le chemin du repli ordinaire, sans aucune autre modification.
3. `FormatRefuse` reste, pour ce qui n'a aucun repli : un format que la chaîne ne sait pas
   porter, et l'écriture avant préparation.

## Ce que ça ne change pas

**La règle de choix du repli n'est pas touchée.** `meilleure_frequence_supportee` garde le
comportement de V1 — exact, sinon la plus petite fréquence supportée ≥ source, sinon la plus
haute. Thomas a dit « la fréquence la plus haute », ce qui n'est pas la même règle : sur un
fichier 88,2 avec un DAC qui fait 96 / 176,4 / 192, le code choisit 96 et sa phrase
choisirait 192. La question reste **ouverte** et lui appartient, pour une raison technique
qui mérite d'être tranchée sciemment : le moins destructeur n'est probablement ni l'un ni
l'autre, mais le **multiple entier** (88,2 → 176,4 est un doublement exact, 96 et 192 ne sont
pas des rapports entiers de 88,2). Inscrite comme question ouverte dans l'index des ADR.

## Alternatives écartées

| Alternative | Pourquoi écartée |
|---|---|
| **Garder le refus** (l'état d'avant) | Le morceau reste muet alors que le matériel était prêt à le jouer converti. C'est la même alternative que l'ADR 0018 écartait déjà un cran plus haut : « un lecteur qui refuse de jouer est inutilisable ». |
| **Réessayer avec la fréquence suivante de la liste** | Le périphérique a déjà menti une fois sur sa liste : rien ne dit que la suivante vaut mieux, et chaque essai coûte 100 ms d'attente de PLL. Ce qu'il sert est connu de façon certaine — on le prend. |
| **Signaler quand même, par un message en plus du badge** | Le badge dit déjà les deux fréquences. Un message distinguerait « le DAC n'en est pas capable » de « le DAC a annoncé faux » — une différence qui n'intéresse que celui qui écrit le pilote, pas celui qui écoute. |

## Conséquence acceptée, et elle est inhabituelle

**Ce changement n'a aucun test automatique, et il ne peut pas en avoir sans refondre la
frontière du HAL.** Le comportement vit dans la branche qui écrit puis relit une propriété
CoreAudio : il demande du matériel qui mente, et la CI n'a pas de matériel du tout. Écrire
un test sur `Negociation` donnerait l'illusion de la couverture sans pouvoir échouer si
l'appelant repassait à la fréquence demandée — exactement le test qui ne prouve rien.

La vérification est donc **manuelle et nommée** : étape **11bis** de
[`../PROTOCOLE-SON.md`](../PROTOCOLE-SON.md), sur les écouteurs qui ont produit la mesure.
Tant qu'elle n'est pas passée, ce repli est écrit et non éprouvé.
