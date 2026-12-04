# ADR 0025 — La mise à jour s'annonce, elle ne s'installe pas

- **Date** : 2026-12-04
- **État** : Acceptée
- **Tranchée par** : Thomas, le 2026-12-04 — « les 7 sections, tout branché », sur les réglages

## La question

La planche `PanSettings` pose une section **Updates** avec trois choses : un interrupteur
« Auto-check », un bouton « Check », et un bouton **« Install »** qui apparaît quand une version
existe. V1 les avait tous les trois, portés par l'updater de Tauri.

Reproduire cette section demandait de décider **jusqu'où** : annoncer, ou installer.

## Ce que coûterait « installer »

L'updater de Tauri ne se branche pas, il **s'alimente**. Il demande, à chaque version :

1. une **paire de clés de signature** de mise à jour, et le secret gardé hors du dépôt ;
2. un **`latest.json`** publié et à jour, avec la signature de l'archive ;
3. un **tarball** fabriqué *après* la notarisation, parce que signer puis archiver et archiver
   puis signer ne donnent pas le même fichier ;
4. un endpoint qui répond.

Ce sont les quatre étapes manuelles du guide de release de V1 — et le relevé de V1 dit ce qui
arrive quand l'une manque : **l'endpoint de mise à jour a renvoyé 404 depuis le lancement de la
bêta**, donc « Check » n'a jamais rien trouvé chez personne, et « Install » n'a jamais rien
installé. Un bouton qui échoue en silence est pire que pas de bouton : il fait croire que la
question est réglée.

heanV2 est en **0.0.0** et n'a **aucune publication**. Aucune des quatre pièces n'existe.

## La décision

**La vérification entre ; l'installation n'entre pas.**

- Une commande Rust, `check_for_update` (`commands/mises_a_jour.rs`), demande à l'**API publique
  de GitHub** la liste des publications du dépôt et rend la plus récente : son étiquette, sa
  page, et si c'en est une prépublication.
- La comparaison est faite **côté frontend** (`ui/versions.ts`), parce que c'est lui qui connaît
  déjà sa propre version (`appVersion`) — et parce que `'0.10.0' < '0.9.0'` en lexicographie,
  faute qui rend muet exactement au moment où elle compte.
- L'interface montre le numéro trouvé et **l'adresse de la page, en texte sélectionnable**.
  Pas de lien : heanV2 n'embarque aucun ouvreur d'URL, et un `<a href>` dans une WebView Tauri
  ouvre la page **dans** la fenêtre de l'application, par-dessus le lecteur.
- « Auto-check » est un vrai réglage (`verifierLesMisesAJour`, vrai par défaut) et déclenche la
  demande au lancement, en dernier et sans attendre sa réponse. **Un échec au lancement est
  muet** : « could not reach GitHub » ne répond à aucune question que quelqu'un se pose en
  ouvrant son lecteur de musique. Le bouton « Check », lui, dit tout.

## Les deux points qui pourraient se rouvrir

**Le dépôt est en dur** dans la commande. Une adresse réglable serait une adresse qu'un fichier
de préférences modifié peut détourner vers un hôte choisi par quelqu'un d'autre ; or ce qu'on
affiche ensuite est une adresse à ouvrir. Tant qu'il n'y a qu'un dépôt, le compromis est gratuit.

**Les prépublications comptent.** `/releases/latest` de GitHub exclut brouillons *et*
prépublications, et les bêtas de Hean sont publiées en prépublication : interroger `latest`
aurait répondu « rien » le jour où une bêta sort. On liste donc les publications, on écarte les
brouillons — invisibles du public, donc une page en 404 — et l'écran **dit** qu'il s'agit d'une
prépublication. Si un jour Hean a des utilisateurs stables qui ne veulent pas des bêtas, c'est
cette ligne-là qu'il faudra rouvrir, pas le reste.

## Ce qui reste ouvert

**Installer depuis l'application.** Elle revient avec la chaîne de release — pas avant, et pas
morceau par morceau : les quatre pièces ne servent à rien séparément. L'écart est consigné dans
[`../ECARTS-ASSUMES.md`](../ECARTS-ASSUMES.md) § 25, et la décision ouverte dans l'index.
