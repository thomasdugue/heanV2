//! Les commandes IPC des pochettes.
//!
//! Elles rendent un **chemin de fichier**, pas une image : l'extraction est rangée dans le
//! dossier de données et servie à la WebView par le protocole `asset:`, qui la décode, la
//! met en cache et la charge à la demande. Le raisonnement complet est dans
//! `library::pochettes` ; ce qui est décidé ici est l'ordre des essais et la discipline du
//! verrou.
//!
//! **Le verrou de la bibliothèque n'est jamais tenu pendant une lecture.** C'est la cause de
//! W005 (« l'UI gèle quand le NAS est injoignable ») prise par la racine : les chemins
//! candidats sont validés sous un verrou **court**, qui est relâché avant le moindre
//! aller-retour réseau. Un fichier de 60 Mio sur un NAS muet peut alors prendre dix secondes
//! sans que la fenêtre s'en aperçoive.

use std::path::PathBuf;

use tauri::State;

use super::bibliotheque::Bibliotheque;
use crate::library::{dossier, paroles, pochettes, scan};

/// La pochette d'un album, extraite d'une de ses pistes.
///
/// L'interface envoie la clé d'album — celle que le dépôt lui a donnée, jamais recalculée
/// (INV-01) — et les chemins de ses pistes, qu'elle a déjà en mémoire. Le cache est indexé
/// **par clé d'album** : un album de douze pistes ne coûte qu'une extraction, et c'est ce
/// qui rend la grille des albums tenable sur un NAS.
///
/// Rend `None` quand aucune piste de l'album ne porte d'image. Ce n'est pas une erreur :
/// une partie de la bibliothèque de Thomas n'a pas de pochette intégrée, et l'interface
/// affiche alors sa case vide, qui est la vérité.
#[tauri::command]
#[specta::specta]
pub fn cover_for_album(
    etat: State<'_, Bibliotheque>,
    cle_album: String,
    chemins: Vec<String>,
) -> Option<String> {
    resoudre(&etat, &cle_album, &chemins)
}

/// La pochette d'une piste précise — ce que le lecteur et le plein écran affichent.
///
/// Indexée par chemin et non par album : deux pistes d'une compilation peuvent porter deux
/// images différentes, et c'est celle du morceau qui joue qui doit être montrée.
#[tauri::command]
#[specta::specta]
pub fn cover_for_track(etat: State<'_, Bibliotheque>, path: String) -> Option<String> {
    resoudre(&etat, &path, std::slice::from_ref(&path))
}

/// Oublie ce qu'on sait de cette clé — l'image rangée **et** le marqueur « rien trouvé ».
///
/// Sans cette porte, le marqueur négatif serait définitif : un album dont l'utilisateur
/// vient d'écrire la pochette dans ses fichiers resterait vide jusqu'à la fin des temps.
#[tauri::command]
#[specta::specta]
pub fn forget_cover(cle: String) {
    if let Some(d) = dossier::dossier_de_donnees() {
        pochettes::Cache::dans(&d).oublier(&cle);
    }
}

/// Le cœur, partagé par les deux commandes : cache, puis essais, puis marqueur négatif.
fn resoudre(etat: &State<'_, Bibliotheque>, cle: &str, chemins: &[String]) -> Option<String> {
    let cache = pochettes::Cache::dans(&dossier::dossier_de_donnees()?);
    if let Some(deja) = cache.deja_rangee(cle) {
        return Some(deja.display().to_string());
    }
    if cache.cherchee_en_vain(cle) {
        return None;
    }

    // Verrou COURT : on ne garde que ce qui est en bibliothèque, puis on le relâche. Lire un
    // chemin arbitraire venu de l'interface serait lire un fichier que l'utilisateur n'a
    // jamais ajouté ; le filtre d'exclusion s'applique aussi, puisque `piste()` le porte.
    let connus: Vec<String> = {
        let depot = etat.inner().lock().unwrap_or_else(|e| e.into_inner());
        chemins
            .iter()
            .filter(|c| depot.piste(c).ok().flatten().is_some())
            .cloned()
            .collect()
    };

    for chemin in &connus {
        let image = if scan::est_distant(chemin) {
            depuis_le_reseau(etat, chemin)
        } else {
            pochettes::depuis_le_fichier(&PathBuf::from(chemin))
        };
        if let Some(image) = image {
            return cache.ranger(cle, &image).map(|p| p.display().to_string());
        }
    }

    // Rien trouvé : on l'écrit, pour ne pas rouvrir ces fichiers au prochain lancement.
    cache.marquer_vide(cle);
    None
}

/// Lit l'en-tête d'un fichier distant et y cherche une image.
///
/// Le même mégaoctet que le scan réseau (`network::entete::TAILLE_ENTETE`), et ce n'est pas
/// une coïncidence : cette taille a été choisie pour « laisser place à une pochette intégrée
/// de taille courante » (ADR 0016). Une pochette plus grosse que ça n'est pas cherchée plus
/// loin — mieux vaut une case vide qu'un album qui télécharge 60 Mio pour s'afficher.
fn depuis_le_reseau(etat: &State<'_, Bibliotheque>, uri: &str) -> Option<pochettes::Image> {
    use std::io::Read;
    let distant = crate::network::ouvrir_pour_lecture(etat.inner(), uri)
        .inspect_err(|e| tracing::debug!(uri, erreur = %e, "pochette distante : ouverture refusée"))
        .ok()?;
    let mut octets = Vec::new();
    distant
        .take(crate::network::entete::TAILLE_ENTETE as u64)
        .read_to_end(&mut octets)
        .inspect_err(|e| tracing::debug!(uri, erreur = %e, "pochette distante : lecture courte"))
        .ok()?;
    pochettes::depuis_les_octets(&octets)
}

/// Les paroles embarquées dans les tags d'une piste, ou `None`.
///
/// Même discipline de verrou que les pochettes : la piste est validée sous un verrou court,
/// qui est relâché avant la lecture. Et même raison de n'essayer que le fichier — aucun
/// service en ligne n'est appelé, c'est une décision de produit écrite dans
/// `library::paroles`.
#[tauri::command]
#[specta::specta]
pub fn lyrics_for_track(etat: State<'_, Bibliotheque>, path: String) -> Option<String> {
    let connue = {
        let depot = etat.inner().lock().unwrap_or_else(|e| e.into_inner());
        depot.piste(&path).ok().flatten().is_some()
    };
    if !connue {
        return None;
    }
    if !scan::est_distant(&path) {
        return paroles::depuis_le_fichier(&PathBuf::from(&path));
    }
    use std::io::Read;
    let distant = crate::network::ouvrir_pour_lecture(etat.inner(), &path).ok()?;
    let mut octets = Vec::new();
    distant
        .take(crate::network::entete::TAILLE_ENTETE as u64)
        .read_to_end(&mut octets)
        .ok()?;
    paroles::depuis_les_octets(&octets)
}
