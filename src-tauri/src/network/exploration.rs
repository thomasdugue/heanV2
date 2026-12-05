//! Explorer un partage **avant** d'en faire une source.
//!
//! C'est la pièce qui manquait et que `ReglagesReseau.svelte` nommait : « le parcours de V1 a
//! cinq étapes dont une navigation dans l'arborescence du partage. Elle demande une commande
//! qui liste un dossier distant, et il n'y en a pas : le chemin se saisit donc. » La capacité
//! existait pourtant — `Smb::lister` parcourt un dossier depuis le premier jour. Ce qui
//! manquait était une porte IPC et un endroit où tenir la session.
//!
//! **Le mot de passe ne traverse l'IPC qu'une fois.** Il arrive avec `ouvrir`, reste dans ce
//! module le temps de l'exploration, et ne remonte jamais vers l'interface (ADR 0015). Les
//! appels suivants — lister un dossier, descendre d'un niveau — n'en portent pas. Sans cette
//! session, chaque clic dans l'arborescence le ferait repasser par la WebView, où les outils
//! de développement le liraient.
//!
//! **Et il n'est PAS écrit dans le trousseau à cette étape.** Tant que la source n'est pas
//! confirmée, rien ne prouve que ce partage servira : écrire d'abord laisserait une entrée de
//! trousseau pour chaque essai, y compris ceux qu'on annule.

use std::sync::{LazyLock, Mutex};

use super::client::{ClientSmb, Smb};
use crate::library::SourceReseau;

/// Ce qu'on garde le temps d'explorer une machine. Rien n'en sort vers l'interface.
struct Session {
    hote: String,
    utilisateur: String,
    mot_de_passe: String,
    invite: bool,
}

static SESSION: LazyLock<Mutex<Option<Session>>> = LazyLock::new(|| Mutex::new(None));

/// Une entrée d'un dossier distant, telle que la modale l'affiche.
///
/// Ni taille ni date : on choisit un dossier de musique, et une taille ne sert pas à ça.
/// C'est aussi ce qui garde ce type hors de la contrainte de `specta`, qui refuse les
/// entiers 64 bits sur le fil.
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize, serde::Deserialize, specta::Type)]
pub struct EntreeDistante {
    pub nom: String,
    pub dossier: bool,
}

/// Un client bâti pour l'exploration : une source jetable, qui n'est jamais enregistrée.
fn client(hote: &str, partage: &str, utilisateur: &str, invite: bool, mot_de_passe: String) -> ClientSmb {
    let source = SourceReseau {
        // L'identifiant ne sert à rien ici et n'atteint jamais la base : seule la connexion
        // compte. Le dériver comme à l'enregistrement serait suggérer qu'il en est un.
        id: String::new(),
        nom: hote.to_string(),
        hote: hote.to_string(),
        partage: partage.to_string(),
        chemin_distant: "/".to_string(),
        utilisateur: utilisateur.to_string(),
        domaine: None,
        invite,
        active: true,
    };
    ClientSmb::nouveau(&source, mot_de_passe)
}

/// Se connecte à une machine et rend ses partages. C'est l'étape « Sign in to {hôte} ».
///
/// La session n'est retenue **que si la connexion a réussi** : garder des identifiants
/// refusés ferait échouer en silence toutes les étapes suivantes, qui est exactement le
/// défaut mesuré le 2026-11-25 (quatre saisies de mot de passe pour une connexion en cache).
pub fn ouvrir(
    hote: String,
    utilisateur: String,
    mot_de_passe: String,
    invite: bool,
) -> Result<Vec<String>, super::client::Erreur> {
    let partages = client(&hote, "", &utilisateur, invite, mot_de_passe.clone()).partages()?;
    *SESSION.lock().unwrap_or_else(|e| e.into_inner()) = Some(Session {
        hote,
        utilisateur,
        mot_de_passe,
        invite,
    });
    Ok(partages)
}

/// Le contenu d'un dossier du partage, pour la session ouverte.
///
/// Les fichiers sont rendus **avec** les dossiers : un dossier qui a l'air vide alors qu'il
/// contient trois cents FLAC est un écran qui ment. C'est la modale qui décide de ne rendre
/// cliquables que les dossiers.
pub fn lister(partage: &str, chemin: &str) -> Result<Vec<EntreeDistante>, super::client::Erreur> {
    let (hote, utilisateur, mot_de_passe, invite) = {
        let garde = SESSION.lock().unwrap_or_else(|e| e.into_inner());
        let session = garde.as_ref().ok_or_else(|| super::client::Erreur::Connexion {
            hote: String::new(),
            partage: partage.to_string(),
            detail: "aucune session ouverte : il faut d'abord se connecter à la machine".to_string(),
        })?;
        (
            session.hote.clone(),
            session.utilisateur.clone(),
            session.mot_de_passe.clone(),
            session.invite,
        )
    };

    let entrees = client(&hote, partage, &utilisateur, invite, mot_de_passe).lister(chemin)?;
    let mut sorties: Vec<EntreeDistante> = entrees
        .into_iter()
        .filter(|e| !e.nom.starts_with('.'))
        .map(|e| EntreeDistante {
            nom: e.nom,
            dossier: e.dossier,
        })
        .collect();
    // Les dossiers d'abord, puis l'alphabet : on descend une arborescence, donc ce qui se
    // clique doit être en haut.
    sorties.sort_by(|a, b| {
        b.dossier
            .cmp(&a.dossier)
            .then_with(|| a.nom.to_lowercase().cmp(&b.nom.to_lowercase()))
    });
    Ok(sorties)
}

/// Oublie la session. Appelée quand la modale se ferme, quelle qu'en soit l'issue : un mot de
/// passe n'a aucune raison de survivre à l'écran qui l'a demandé.
pub fn fermer() {
    *SESSION.lock().unwrap_or_else(|e| e.into_inner()) = None;
}

/// Le mot de passe de la session, pour l'écrire dans le trousseau au moment où la source est
/// confirmée — et **seulement** là. `None` quand aucune session n'est ouverte, ou quand la
/// connexion est anonyme : INV-04 refuse d'enregistrer un mot de passe vide.
pub fn mot_de_passe_de_session() -> Option<String> {
    let garde = SESSION.lock().unwrap_or_else(|e| e.into_inner());
    garde
        .as_ref()
        .filter(|s| !s.invite && !s.mot_de_passe.is_empty())
        .map(|s| s.mot_de_passe.clone())
}

/// L'utilisateur de la session, pour l'enregistrer avec la source. Vide en mode invité.
pub fn utilisateur_de_session() -> Option<(String, bool)> {
    let garde = SESSION.lock().unwrap_or_else(|e| e.into_inner());
    garde.as_ref().map(|s| (s.utilisateur.clone(), s.invite))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sans_session_rien_ne_se_liste() {
        fermer();
        let erreur = lister("music", "/").unwrap_err();
        assert!(
            erreur.to_string().contains("se connecter"),
            "le message doit dire quoi faire, pas seulement que ça a échoué : {erreur}"
        );
    }

    #[test]
    fn une_session_invitee_ne_donne_aucun_mot_de_passe_a_enregistrer() {
        *SESSION.lock().unwrap() = Some(Session {
            hote: "nas.local".to_string(),
            utilisateur: String::new(),
            mot_de_passe: String::new(),
            invite: true,
        });
        assert_eq!(mot_de_passe_de_session(), None);
        fermer();
    }

    #[test]
    fn fermer_efface_ce_qui_a_ete_saisi() {
        *SESSION.lock().unwrap() = Some(Session {
            hote: "nas.local".to_string(),
            utilisateur: "admin".to_string(),
            mot_de_passe: "secret".to_string(),
            invite: false,
        });
        assert!(mot_de_passe_de_session().is_some());
        fermer();
        assert_eq!(mot_de_passe_de_session(), None);
        assert_eq!(utilisateur_de_session(), None);
    }
}
