//! Les commandes IPC des sources réseau. Minces, comme celles de la bibliothèque : chacune
//! délègue et traduit l'erreur. Toute la logique est dans `network`, qui se teste sans Tauri.
//!
//! **Aucune de ces commandes ne rend de piste**, et c'est ce qui les garde hors du périmètre
//! du détecteur d'INV-06 : un scan rend un `RapportDeScan`, et c'est le dépôt du frontend
//! qui recharge la liste si ce rapport dit que quelque chose a bougé (V004).
//!
//! **Et aucune ne transporte un mot de passe vers l'interface.** `save_network_password`
//! n'en prend un que dans le sens descendant ; rien ne le rend, parce qu'un mot de passe
//! qui remonte apparaît dans les outils de développement de la WebView (ADR 0015).

use tauri::State;

use crate::library::{RapportDeScan, SourceReseau};
use crate::network;

use super::bibliotheque::Bibliotheque;

/// Traduit une erreur interne en message pour l'interface, après l'avoir journalisée.
/// `{:#}` suit la chaîne des causes : « une erreur est survenue » est ce qui a coûté le plus
/// de temps de diagnostic en V1.
fn echec(contexte: &str, e: impl std::fmt::Display) -> String {
    tracing::error!(contexte, erreur = %e, "commande réseau en échec");
    format!("{contexte} : {e}")
}

fn depot<'a>(etat: &'a State<'_, Bibliotheque>) -> std::sync::MutexGuard<'a, crate::library::Depot> {
    etat.inner().lock().unwrap_or_else(|e| e.into_inner())
}

/// Les sources réseau enregistrées. Pas de mot de passe dedans : il n'y en a pas dans
/// `SourceReseau`.
#[tauri::command]
#[specta::specta]
pub fn network_sources(etat: State<'_, Bibliotheque>) -> Result<Vec<SourceReseau>, String> {
    depot(&etat)
        .sources_reseau()
        .map_err(|e| echec("lecture des sources réseau", e))
}

/// Cherche les machines qui offrent un partage SMB sur le réseau local.
///
/// **`async`, et c'est délibéré** — mais `async` seul ne suffisait pas, et le commentaire qui
/// était ici le disait de travers. Le macro de Tauri n'a pas d'`ExecutionContext::Blocking` :
/// il développe une commande non-`async` en appel direct, sur le fil qui reçoit le message
/// IPC. `async` sortait donc bien ces trois-ci de ce fil-là, mais leur corps bloquant — cinq
/// secondes d'écoute mDNS ici, un aller-retour SMB pour les deux autres — restait posé sur un
/// ouvrier du runtime asynchrone. D'où `hors_du_fil`, qui ferme l'autre moitié. C'est W005
/// repris par l'autre bout.
///
/// Elle **dure cinq secondes** par construction : c'est une écoute, pas une question. Une
/// liste vide n'est pas une erreur — c'est « No device answered », et la modale propose de
/// recommencer ou de taper une adresse.
#[tauri::command]
#[specta::specta]
pub async fn discover_nas_devices() -> Result<Vec<network::decouverte::Appareil>, String> {
    super::hors_du_fil(|| {
        network::decouverte::chercher().map_err(|e| echec("recherche des NAS du réseau local", e))
    })
    .await
}

/// Se connecte à une machine et rend ses partages. L'étape « Sign in » du canevas.
///
/// **Le mot de passe descend ici et nulle part ailleurs.** Il reste dans `network::exploration`
/// le temps de la navigation, ne remonte jamais, et n'est écrit dans le trousseau qu'au moment
/// où la source est confirmée — pas avant, sinon chaque essai annulé y laisserait une entrée.
#[tauri::command]
#[specta::specta]
pub async fn connect_to_host(
    hote: String,
    utilisateur: String,
    mot_de_passe: String,
    invite: bool,
) -> Result<Vec<String>, String> {
    super::hors_du_fil(move || {
        network::exploration::ouvrir(hote, utilisateur, mot_de_passe, invite)
            .map_err(|e| echec("connexion à la machine", e))
    })
    .await
}

/// L'hôte répond-il, avant qu'on lui demande un mot de passe ?
///
/// Appelée par « Add a network source » **avant** d'afficher le formulaire de connexion, et
/// de nouveau quand une connexion échoue — ce sont les deux moments où la réponse change ce
/// qu'on affiche. Elle n'ouvre aucune connexion SMB, donc elle ne prend pas le verrou de
/// process de PLAT-2 et répond même pendant un scan.
#[tauri::command]
#[specta::specta]
pub async fn check_host_reachable(hote: String) -> Result<(), String> {
    super::hors_du_fil(move || {
        network::accessibilite::verifier(&hote).map_err(|e| echec("accès à la machine", e))
    })
    .await
}

/// Le contenu d'un dossier du partage, pour la session ouverte par `connect_to_host`.
///
/// C'est la commande que `ReglagesReseau` déclarait manquante, et son absence est ce qui
/// obligeait à saisir `/LOSSLESS/complete` de mémoire.
#[tauri::command]
#[specta::specta]
pub async fn list_remote_folder(
    partage: String,
    chemin: String,
) -> Result<Vec<network::exploration::EntreeDistante>, String> {
    super::hors_du_fil(move || {
        network::exploration::lister(&partage, &chemin)
            .map_err(|e| echec("lecture d'un dossier distant", e))
    })
    .await
}

/// Ferme la session d'exploration. Appelée à la fermeture de la modale, quelle qu'en soit
/// l'issue : le mot de passe ne survit pas à l'écran qui l'a demandé.
#[tauri::command]
#[specta::specta]
pub async fn close_network_browser() -> Result<(), String> {
    super::hors_du_fil(|| {
        network::exploration::fermer();
        Ok(())
    })
    .await
}

/// Enregistre la source explorée, et **seulement maintenant** son mot de passe.
///
/// Elle remplace l'ancien `add_network_source`, et la différence est de fond : on ne peut
/// plus déclarer un partage sans s'y être connecté. V1 le permettait, et le résultat était
/// une source qui échouait au premier scan sans qu'on sache si la faute était à l'adresse,
/// au partage, au chemin ou au mot de passe.
///
/// **L'identifiant est dérivé de l'hôte, du partage et du chemin** — il n'est pas tiré au
/// hasard. Conséquence voulue : ajouter deux fois le même partage rend la **même** source,
/// donc les pistes déjà scannées ne deviennent pas orphelines. Un UUID aurait l'effet
/// inverse, et c'est un geste qu'on fait par erreur plus souvent qu'à son tour.
#[tauri::command]
#[specta::specta]
pub async fn confirm_network_source(
    etat: State<'_, Bibliotheque>,
    nom: String,
    hote: String,
    partage: String,
    chemin_distant: String,
) -> Result<Vec<SourceReseau>, String> {
    let partagee = std::sync::Arc::clone(etat.inner());
    super::hors_du_fil(move || confirmer(&partagee, nom, hote, partage, chemin_distant)).await
}

/// Le corps, sorti de la commande pour pouvoir être porté sur un autre fil : le trousseau
/// macOS et la fermeture de session SMB attendent tous les deux quelque chose.
fn confirmer(
    etat: &Bibliotheque,
    nom: String,
    hote: String,
    partage: String,
    chemin_distant: String,
) -> Result<Vec<SourceReseau>, String> {
    let (utilisateur, invite) = network::exploration::utilisateur_de_session()
        .ok_or_else(|| "aucune session ouverte : il faut d'abord se connecter à la machine".to_string())?;
    let source = SourceReseau {
        id: network::uri::identifiant_derive(&hote, &partage, &chemin_distant),
        nom: if nom.trim().is_empty() { hote.clone() } else { nom },
        hote,
        partage,
        chemin_distant,
        utilisateur,
        domaine: None,
        invite,
        active: true,
    };

    // Le mot de passe AVANT l'enregistrement : une source écrite sans son mot de passe
    // serait une source qui ne scanne pas, et l'écran ne le dirait qu'au scan suivant.
    if let Some(mot_de_passe) = network::exploration::mot_de_passe_de_session() {
        network::identifiants::enregistrer(&source.id, &mot_de_passe)
            .map_err(|e| echec("enregistrement du mot de passe de la source réseau", e))?;
    }

    let mut d = super::bibliotheque::verrou(etat);
    d.enregistrer_source_reseau(&source)
        .map_err(|e| echec("ajout d'une source réseau", e))?;
    let sources = d
        .sources_reseau()
        .map_err(|e| echec("lecture des sources réseau", e))?;
    drop(d);
    network::exploration::fermer();
    Ok(sources)
}

/// Enregistre le mot de passe d'une source dans le trousseau macOS.
///
/// Il descend ici et ne remonte jamais. Un mot de passe vide est **refusé** et non enregistré
/// (INV-04) : stocker une chaîne vide ferait tenter au NAS une connexion anonyme, donc
/// risquerait le verrouillage du compte.
#[tauri::command]
#[specta::specta]
pub async fn save_network_password(source_id: String, mot_de_passe: String) -> Result<(), String> {
    super::hors_du_fil(move || {
        network::identifiants::enregistrer(&source_id, &mot_de_passe)
            .map_err(|e| echec("enregistrement du mot de passe de la source réseau", e))
    })
    .await
}

/// Scanne une source réseau et rend ce qui a changé.
///
/// ⚠️ **Cette commande dure des minutes** au premier scan d'une grande source : elle lit
/// l'en-tête de chaque fichier sur le NAS (ADR 0016 §3). Elle ne tient pas le verrou de la
/// bibliothèque pendant ce temps — `network::scanner_une_source` le prend deux fois, court —
/// et depuis qu'elle passe par `hors_du_fil` elle ne tient plus non plus le fil qui porte la
/// fenêtre. Les deux étaient nécessaires : le verrou relâché ne servait à rien tant que le
/// fil, lui, restait pris.
#[tauri::command]
#[specta::specta]
pub async fn scan_network_source(
    etat: State<'_, Bibliotheque>,
    injoignables: State<'_, super::pochettes::HorsDePortee>,
    source_id: String,
) -> Result<RapportDeScan, String> {
    // Trente-six minutes mesurées sur le NAS de Thomas. C'est LA commande qui justifiait tout
    // ce passage : tant qu'elle tournait sur le fil de la fenêtre, l'application était figée.
    let partage = std::sync::Arc::clone(etat.inner());
    let rapport = super::hors_du_fil(move || {
        network::scanner_une_source(&partage, &source_id)
            .map_err(|e| echec("scan d'une source réseau", e))
    })
    .await?;
    // Le NAS vient de répondre : les pochettes qu'on avait renoncé à lire méritent une
    // deuxième chance, tout de suite et pas au prochain lancement.
    super::pochettes::rouvrir_les_injoignables(&injoignables);
    Ok(rapport)
}

#[cfg(test)]
mod tests {
    /// Le message d'erreur porte son contexte, comme celui des commandes de bibliothèque :
    /// sans contexte, Thomas envoie une capture d'écran inexploitable.
    #[test]
    fn un_echec_est_lisible() {
        let m = super::echec("scan d'une source réseau", "NAS injoignable");
        assert_eq!(m, "scan d'une source réseau : NAS injoignable");
    }
}
