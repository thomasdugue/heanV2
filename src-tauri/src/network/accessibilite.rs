//! « Est-ce que quelque chose répond à cette adresse ? », posée avant de demander un mot
//! de passe.
//!
//! **Pourquoi ce module existe.** `libsmbclient` écrase toutes les causes d'échec en EBADF
//! — « server returned a bad file descriptor » — pour un mot de passe refusé comme pour une
//! route qui n'existe pas. L'en-tête d'[`super::erreur`] raconte ce que cette confusion a
//! coûté le 2026-11-25, à l'ouverture d'un dossier. Le 2026-12-05 elle est revenue un cran
//! plus tôt, sur une adresse morte : l'écran a demandé un mot de passe, et rien n'était
//! jamais parti vers la machine.
//!
//! SMB ne sait pas distinguer les deux. Une connexion TCP, si : ouvrir un socket sur le
//! port 445 sépare « personne à cette adresse » de « quelqu'un a refusé ». C'est la seule
//! question à laquelle on sait répondre **sans deviner** — alors on la pose d'abord, et on
//! ne réclame pas d'identifiants tant qu'elle n'a pas sa réponse.
//!
//! Ce module ne touche pas à `libsmbclient` : il ne prend donc pas le verrou de process de
//! PLAT-2 et peut répondre pendant qu'un scan lit des fichiers.

use std::net::{SocketAddr, TcpStream, ToSocketAddrs};
use std::time::Duration;

/// Le port de SMB. Il apparaît en toutes lettres dans les messages ci-dessous : c'est la
/// première chose qu'on vérifie au pare-feu, et un message de diagnostic qui tait le port
/// oblige à aller le chercher ailleurs.
const PORT: u16 = 445;

/// Par adresse essayée. Assez pour un NAS qui dort sur le réseau local, assez court pour ne
/// pas figer l'écran : une route inexistante, le cas du 2026-12-05, échoue immédiatement
/// sans consommer ce délai — seul un port filtré le paie.
const DELAI: Duration = Duration::from_secs(2);

/// Pourquoi la machine n'a pas répondu. Deux causes, parce qu'elles ne se réparent pas du
/// même geste : un nom qui ne résout pas et une adresse qui ne répond pas sont deux pannes
/// différentes, et les confondre renverrait l'utilisateur vers la mauvaise.
#[derive(Debug, Clone, PartialEq, Eq, thiserror::Error)]
pub enum Injoignable {
    #[error(
        "aucune adresse ne correspond à « {hote} » sur ce réseau. Vérifier que la machine \
         est allumée et branchée au même réseau que ce Mac"
    )]
    NomInconnu { hote: String },
    #[error(
        "« {hote} » n'a pas répondu sur le port 445 (SMB). Soit le partage de fichiers est \
         éteint sur la machine, soit cette adresse n'est plus la sienne — une adresse IPv6 \
         de box change à chaque renouvellement de préfixe, un nom en .local y survit"
    )]
    SansReponse { hote: String },
}

/// Vrai si quelque chose écoute SMB à cette adresse.
///
/// Ne dit **rien** des identifiants, et c'est tout l'intérêt : son « oui » signifie
/// seulement que la question du mot de passe a un sens.
pub fn verifier(hote: &str) -> Result<(), Injoignable> {
    let adresses: Vec<SocketAddr> = (pour_resolution(hote), PORT)
        .to_socket_addrs()
        .map(Iterator::collect)
        .unwrap_or_default();
    let une_a_repondu = adresses.iter().any(repond);
    verdict(hote, &adresses, une_a_repondu)
}

/// La tentative elle-même. Séparée pour que [`verdict`] reste sans réseau.
fn repond(adresse: &SocketAddr) -> bool {
    TcpStream::connect_timeout(adresse, DELAI).is_ok()
}

/// Le verdict, à partir de deux faits : ce que la résolution a rendu, et si l'une des
/// adresses a répondu. Sans socket, donc éprouvable — c'est ici que vit la règle, la partie
/// qui ouvre des sockets n'a pas de décision à prendre.
fn verdict(hote: &str, adresses: &[SocketAddr], une_a_repondu: bool) -> Result<(), Injoignable> {
    if adresses.is_empty() {
        return Err(Injoignable::NomInconnu { hote: hote.to_string() });
    }
    if !une_a_repondu {
        return Err(Injoignable::SansReponse { hote: hote.to_string() });
    }
    Ok(())
}

/// Une IPv6 nue arrive parfois entre crochets, parce que c'est sa forme dans une URL.
/// `to_socket_addrs` n'en veut pas, là où `client::url_du_serveur` les remet : les deux
/// fonctions parlent de la même adresse sous deux formes, et chacune le dit.
fn pour_resolution(hote: &str) -> &str {
    hote.strip_prefix('[')
        .and_then(|h| h.strip_suffix(']'))
        .unwrap_or(hote)
}

#[cfg(test)]
mod tests {
    use super::{pour_resolution, verdict, Injoignable};

    fn une_adresse() -> std::net::SocketAddr {
        "192.168.1.171:445".parse().expect("adresse d'exemple valide")
    }

    #[test]
    fn un_nom_qui_ne_resout_pas_nest_pas_un_refus() {
        // La distinction que tout ce module existe pour faire : personne n'a dit non, il n'y
        // a personne à qui parler.
        let hote = "nas-qui-nexiste-pas.local";
        assert_eq!(
            verdict(hote, &[], false),
            Err(Injoignable::NomInconnu { hote: hote.to_string() })
        );
    }

    #[test]
    fn une_adresse_resolue_mais_muette_se_dit_autrement() {
        let hote = "2a01:e0a:ee5:5ab0:200:3ff:fecb:8de3";
        assert_eq!(
            verdict(hote, &[une_adresse()], false),
            Err(Injoignable::SansReponse { hote: hote.to_string() })
        );
    }

    #[test]
    fn une_machine_qui_repond_ne_rend_aucune_erreur() {
        assert_eq!(verdict("dugstation.local", &[une_adresse()], true), Ok(()));
    }

    #[test]
    fn le_message_ne_parle_jamais_du_mot_de_passe() {
        // Le défaut d'origine tenait dans un mot : « password » devant une route morte. Les
        // deux messages doivent nommer la machine et se taire sur les identifiants.
        for e in [
            Injoignable::NomInconnu { hote: "dugstation.local".to_string() },
            Injoignable::SansReponse { hote: "dugstation.local".to_string() },
        ] {
            let dit = e.to_string();
            assert!(dit.contains("dugstation.local"), "la machine est nommée : {dit}");
            assert!(!dit.contains("mot de passe"), "rien sur les identifiants : {dit}");
        }
    }

    #[test]
    fn les_crochets_dune_ipv6_ne_vont_pas_au_resolveur() {
        assert_eq!(pour_resolution("[fe80::1]"), "fe80::1");
        assert_eq!(pour_resolution("fe80::1"), "fe80::1");
        assert_eq!(pour_resolution("dugstation.local"), "dugstation.local");
        assert_eq!(pour_resolution("192.168.1.171"), "192.168.1.171");
    }
}
