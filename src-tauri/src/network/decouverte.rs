//! Trouver les machines qui offrent un partage SMB sur le réseau local, en mDNS/Bonjour.
//!
//! **Pourquoi chercher plutôt que demander.** Le canevas range « Discover » en premier et
//! « Manual » en second, et l'ordre dit quelque chose de vrai : personne ne connaît par cœur
//! l'adresse de son NAS. V1 le savait déjà — c'est le même service et la même durée.
//!
//! Ce module ne touche **pas** `libsmbclient` : il écoute des annonces mDNS, ce qui n'ouvre
//! aucune connexion SMB et ne prend donc pas le verrou de PLAT-2. Une découverte peut tourner
//! pendant qu'un scan lit des fichiers.

use std::time::{Duration, Instant};

use mdns_sd::{ServiceDaemon, ServiceEvent};

/// Le type de service annoncé par un serveur SMB.
const SERVICE: &str = "_smb._tcp.local.";

/// Combien de temps on écoute. Cinq secondes : la valeur de V1, qui trouvait le NAS de
/// Thomas en moins de deux — le reste est de la marge pour une machine qui dort.
const ECOUTE: Duration = Duration::from_secs(5);

/// Une machine vue sur le réseau.
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize, serde::Deserialize, specta::Type)]
pub struct Appareil {
    /// Le nom d'hôte annoncé, sans le point final de la notation mDNS.
    pub hote: String,
    /// L'adresse à employer pour se connecter. **IPv4 de préférence** : `libsmbclient` la
    /// gère mieux, et c'est une leçon de V1, pas une préférence de style.
    pub adresse: String,
    /// Le nom lisible, celui que le serveur se donne.
    pub nom: String,
}

/// Écoute le réseau et rend les machines trouvées, sans doublon.
///
/// Rend une liste **vide** plutôt qu'une erreur quand personne ne répond : un réseau sans NAS
/// n'est pas une panne, et le canevas lui donne son propre message (« No device answered »)
/// avec un bouton pour recommencer. Seule l'impossibilité d'écouter du tout est une erreur.
pub fn chercher() -> Result<Vec<Appareil>, String> {
    let mdns = ServiceDaemon::new().map_err(|e| format!("mDNS indisponible : {e}"))?;
    let reception = mdns
        .browse(SERVICE)
        .map_err(|e| format!("écoute de {SERVICE} refusée : {e}"))?;

    let mut trouves: Vec<Appareil> = Vec::new();
    let fin = Instant::now() + ECOUTE;

    loop {
        let reste = fin.saturating_duration_since(Instant::now());
        if reste.is_zero() {
            break;
        }
        // Une erreur de réception est une fin d'écoute, pas un échec : le délai est écoulé ou
        // le démon s'est arrêté. Ce qu'on a trouvé avant reste bon.
        let Ok(evenement) = reception.recv_timeout(reste) else {
            break;
        };
        if let ServiceEvent::ServiceResolved(info) = evenement {
            let appareil = depuis_lannonce(&info);
            if !trouves.iter().any(|d| d.hote == appareil.hote) {
                tracing::debug!(hote = %appareil.hote, adresse = %appareil.adresse, "NAS annoncé");
                trouves.push(appareil);
            }
        }
    }

    // On arrête explicitement : laisser un démon mDNS vivant après chaque recherche ferait
    // autant de sockets ouverts que de clics sur « Search again ».
    let _ = mdns.stop_browse(SERVICE);
    let _ = mdns.shutdown();
    Ok(trouves)
}

/// Ce qu'on retient d'une annonce. Isolé pour une raison de test : le reste de la fonction
/// demande un réseau, cette partie-ci ne demande qu'une annonce.
fn depuis_lannonce(info: &mdns_sd::ServiceInfo) -> Appareil {
    let hote = info.get_hostname().trim_end_matches('.').to_string();
    let adresse = info
        .get_addresses()
        .iter()
        .find(|a| a.is_ipv4())
        .or_else(|| info.get_addresses().iter().next())
        .map(|a| a.to_string())
        .unwrap_or_else(|| hote.clone());
    Appareil {
        nom: nom_lisible(info.get_fullname(), &hote),
        hote,
        adresse,
    }
}

/// Le nom affiché : la première étiquette du nom complet, débarrassée du souligné que la
/// notation mDNS met devant les types de service.
fn nom_lisible(complet: &str, repli: &str) -> String {
    let premier = complet.split('.').next().unwrap_or(repli);
    let propre = premier.trim_start_matches('_').trim();
    if propre.is_empty() {
        repli.to_string()
    } else {
        propre.to_string()
    }
}

#[cfg(test)]
mod tests {
    use super::nom_lisible;

    #[test]
    fn le_nom_affiche_est_la_premiere_etiquette() {
        assert_eq!(nom_lisible("dugstation._smb._tcp.local.", "x"), "dugstation");
    }

    #[test]
    fn le_souligne_de_la_notation_mdns_ne_sort_pas_a_lecran() {
        assert_eq!(nom_lisible("_smb._tcp.local.", "dugstation.local"), "smb");
    }

    #[test]
    fn un_nom_vide_retombe_sur_lhote() {
        assert_eq!(nom_lisible("", "dugstation.local"), "dugstation.local");
        assert_eq!(nom_lisible("_.local.", "dugstation.local"), "dugstation.local");
    }
}
