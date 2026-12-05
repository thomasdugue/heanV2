//! Les partages qu'une machine expose.
//!
//! Module **enfant** de `client` pour la même raison que `octets` : lister les partages
//! parle à `libsmbclient`, donc cela reste sous le module qui déclare en être le seul
//! endroit, et sous son verrou unique (PLAT-2).
//!
//! **La connexion se fait au niveau du SERVEUR, pas d'un partage.** C'est la différence de
//! fond avec tout le reste du module : `ClientSmb` est bâti autour d'un partage précis, mais
//! quand on cherche quels partages existent, on n'en connaît encore aucun. Le partage vide
//! produit une connexion `smb://hôte/` que `list_dir("")` sait énumérer, et chaque entrée de
//! type `FileShare` est un partage.

use super::{ClientSmb, Erreur};

/// Les noms des partages de disque exposés par la machine, triés.
///
/// Les partages d'imprimante et les tuyaux administratifs (`IPC$`) ne sont pas rendus : on
/// cherche un dossier de musique, et proposer `print$` dans la liste ferait perdre un clic à
/// chaque fois. Le tri est alphabétique parce que l'ordre que donne le serveur n'est stable
/// ni entre deux machines ni entre deux appels.
pub(super) fn lister(client: &ClientSmb) -> Result<Vec<String>, Erreur> {
    client.avec_reprise(|| {
        client.avec(|smb| {
            let entrees = smb.list_dir("").map_err(|e| Erreur::Dossier {
                hote: client.hote.clone(),
                chemin: "/".to_string(),
                detail: e.to_string(),
            })?;
            let mut noms: Vec<String> = entrees
                .into_iter()
                .filter(|e| matches!(e.get_type(), pavao::SmbDirentType::FileShare))
                .map(|e| e.name().to_string())
                .filter(|n| !n.ends_with('$'))
                .collect();
            noms.sort_by_key(|n| n.to_lowercase());
            noms.dedup();
            Ok(noms)
        })
    })
}
