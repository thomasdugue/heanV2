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

use std::collections::HashSet;
use std::path::PathBuf;
use std::sync::Mutex;

use tauri::State;

use super::bibliotheque::Bibliotheque;
use crate::library::{dossier, paroles, pochettes, scan};
use pochettes::Trouvaille;

/// Les clés dont la lecture a échoué **dans cette session**, et rien de plus.
///
/// Le marqueur « rien trouvé » du cache part sur le disque et survit aux lancements : c'est
/// voulu pour un album réellement sans pochette, et c'était une faute pour un NAS endormi.
/// Ce qu'il faut à la place, quand on n'a pas pu lire, c'est un coupe-circuit : ne pas
/// retenter cent fois dans la même seconde — la grille des albums redemande chaque case —
/// sans pour autant écrire un verdict qu'on n'a pas. D'où cet ensemble, qui vit en mémoire,
/// se vide au prochain lancement, et que `forget_cover` comme un scan réseau réussi effacent.
pub type HorsDePortee = std::sync::Arc<Mutex<HashSet<String>>>;

fn hors_de_portee(partage: &HorsDePortee) -> std::sync::MutexGuard<'_, HashSet<String>> {
    partage.lock().unwrap_or_else(|e| e.into_inner())
}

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
pub async fn cover_for_album(
    etat: State<'_, Bibliotheque>,
    injoignables: State<'_, HorsDePortee>,
    cle_album: String,
    chemins: Vec<String>,
) -> Result<Option<String>, String> {
    let (depot, absents) = emporter(&etat, &injoignables);
    super::hors_du_fil(move || Ok(resoudre(&depot, &absents, &cle_album, &chemins))).await
}

/// La pochette d'une piste précise — ce que le lecteur et le plein écran affichent.
///
/// Indexée par chemin et non par album : deux pistes d'une compilation peuvent porter deux
/// images différentes, et c'est celle du morceau qui joue qui doit être montrée.
#[tauri::command]
#[specta::specta]
pub async fn cover_for_track(
    etat: State<'_, Bibliotheque>,
    injoignables: State<'_, HorsDePortee>,
    path: String,
) -> Result<Option<String>, String> {
    let (depot, absents) = emporter(&etat, &injoignables);
    super::hors_du_fil(move || {
        let chemins = std::slice::from_ref(&path);
        Ok(resoudre(&depot, &absents, &path, chemins))
    })
    .await
}

/// Les deux états partagés, en version emportable sur un autre fil : un `State` ne survit
/// pas à l'appel, un `Arc` cloné si.
fn emporter(
    etat: &State<'_, Bibliotheque>,
    injoignables: &State<'_, HorsDePortee>,
) -> (Bibliotheque, HorsDePortee) {
    (
        std::sync::Arc::clone(etat.inner()),
        std::sync::Arc::clone(injoignables.inner()),
    )
}

/// Oublie ce qu'on sait de cette clé — l'image rangée **et** le marqueur « rien trouvé ».
///
/// Sans cette porte, le marqueur négatif serait définitif : un album dont l'utilisateur
/// vient d'écrire la pochette dans ses fichiers resterait vide jusqu'à la fin des temps.
#[tauri::command]
#[specta::specta]
pub fn forget_cover(injoignables: State<'_, HorsDePortee>, cle: String) {
    if let Some(d) = dossier::dossier_de_donnees() {
        pochettes::Cache::dans(&d).oublier(&cle);
    }
    hors_de_portee(injoignables.inner()).remove(&cle);
}

/// Rouvre la question pour tout le monde : ce qui était injoignable ne l'est peut-être plus.
///
/// Appelée après un scan réseau réussi, c'est-à-dire au moment précis où le NAS vient de
/// répondre. Sans elle, le coupe-circuit de la session tiendrait jusqu'au prochain lancement.
pub fn rouvrir_les_injoignables(injoignables: &State<'_, HorsDePortee>) {
    hors_de_portee(injoignables.inner()).clear();
}

/// Le cœur, partagé par les deux commandes : cache, puis essais, puis marqueur négatif.
fn resoudre(
    etat: &Bibliotheque,
    injoignables: &HorsDePortee,
    cle: &str,
    chemins: &[String],
) -> Option<String> {
    let cache = pochettes::Cache::dans(&dossier::dossier_de_donnees()?);
    if let Some(deja) = cache.deja_rangee(cle) {
        return Some(deja.display().to_string());
    }
    if cache.cherchee_en_vain(cle) {
        return None;
    }
    if hors_de_portee(injoignables).contains(cle) {
        return None;
    }

    // Verrou COURT : on ne garde que ce qui est en bibliothèque, puis on le relâche. Lire un
    // chemin arbitraire venu de l'interface serait lire un fichier que l'utilisateur n'a
    // jamais ajouté ; le filtre d'exclusion s'applique aussi, puisque `piste()` le porte.
    let connus: Vec<String> = {
        let depot = super::bibliotheque::verrou(etat);
        chemins
            .iter()
            .filter(|c| depot.piste(c).ok().flatten().is_some())
            .cloned()
            .collect()
    };

    let mut un_fichier_illisible = false;
    for chemin in &connus {
        match if scan::est_distant(chemin) {
            depuis_le_reseau(etat, chemin)
        } else {
            pochettes::depuis_le_fichier(&PathBuf::from(chemin))
        } {
            Trouvaille::Image(image) => {
                return cache.ranger(cle, &image).map(|p| p.display().to_string());
            }
            Trouvaille::Aucune => {}
            Trouvaille::Illisible => un_fichier_illisible = true,
        }
    }

    // Un seul fichier illisible suffit à ne rien conclure : la pochette était peut-être dans
    // celui-là. On note l'échec pour la session — pas sur le disque — et on redemandera.
    if un_fichier_illisible {
        hors_de_portee(injoignables).insert(cle.to_owned());
        return None;
    }

    // Tous lus, aucun n'a d'image : ça, c'est un fait durable. On l'écrit, pour ne pas
    // rouvrir ces fichiers au prochain lancement.
    cache.marquer_vide(cle);
    None
}

/// Lit l'en-tête d'un fichier distant et y cherche une image.
///
/// Le même mégaoctet que le scan réseau (`network::entete::TAILLE_ENTETE`), et ce n'est pas
/// une coïncidence : cette taille a été choisie pour « laisser place à une pochette intégrée
/// de taille courante » (ADR 0016). Une pochette plus grosse que ça n'est pas cherchée plus
/// loin — mieux vaut une case vide qu'un album qui télécharge 60 Mio pour s'afficher.
fn depuis_le_reseau(etat: &Bibliotheque, uri: &str) -> Trouvaille {
    use std::io::Read;
    let Ok(distant) = crate::network::ouvrir_pour_lecture(etat, uri)
        .inspect_err(|e| tracing::debug!(uri, erreur = %e, "pochette distante : ouverture refusée"))
    else {
        return Trouvaille::Illisible;
    };
    let mut octets = Vec::new();
    if distant
        .take(crate::network::entete::TAILLE_ENTETE as u64)
        .read_to_end(&mut octets)
        .inspect_err(|e| tracing::debug!(uri, erreur = %e, "pochette distante : lecture courte"))
        .is_err()
    {
        return Trouvaille::Illisible;
    }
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
pub async fn lyrics_for_track(
    etat: State<'_, Bibliotheque>,
    path: String,
) -> Result<Option<String>, String> {
    let depot = std::sync::Arc::clone(etat.inner());
    super::hors_du_fil(move || Ok(paroles_de(&depot, &path))).await
}

fn paroles_de(etat: &Bibliotheque, path: &str) -> Option<String> {
    let connue = super::bibliotheque::verrou(etat).piste(path).ok().flatten().is_some();
    if !connue {
        return None;
    }
    if !scan::est_distant(path) {
        return paroles::depuis_le_fichier(&PathBuf::from(path));
    }
    use std::io::Read;
    let distant = crate::network::ouvrir_pour_lecture(etat, path).ok()?;
    let mut octets = Vec::new();
    distant
        .take(crate::network::entete::TAILLE_ENTETE as u64)
        .read_to_end(&mut octets)
        .ok()?;
    paroles::depuis_les_octets(&octets)
}
