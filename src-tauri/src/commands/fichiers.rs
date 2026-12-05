//! Les deux commandes qui ouvrent une boîte de dialogue du système : choisir un dossier de
//! musique, enregistrer une playlist en M3U.
//!
//! **Le plugin `dialog` reste côté Rust** (ADR 0026). L'interface ne l'appelle jamais : elle
//! appelle ces deux commandes-ci, typées comme les autres, et aucune permission `dialog:*`
//! n'entre dans `capabilities/default.json`. La WebView ne peut donc pas ouvrir un sélecteur
//! de fichiers de son propre chef, et ce que l'utilisateur désigne traverse un seul guichet.
//!
//! **Les deux sont `async` et passent par `hors_du_fil`.** Une boîte modale du système
//! immobilise son fil tant qu'elle est ouverte — autant de temps que l'utilisateur en prend —
//! et les variantes `blocking_*` du plugin paniquent si on les appelle depuis le fil qui porte
//! la fenêtre. Les mêmes deux raisons que `scan_network_source`, pour une durée qui dépend
//! cette fois d'un humain.

use tauri::State;
use tauri_plugin_dialog::DialogExt;

use super::bibliotheque::Bibliotheque;
use crate::library::m3u;

fn echec(contexte: &str, e: impl std::fmt::Display) -> String {
    tracing::error!(contexte, erreur = %e, "commande de fichier en échec");
    format!("{contexte} : {e}")
}

/// Ouvre le sélecteur de dossiers de macOS. `None` quand l'utilisateur annule.
///
/// Elle rend un chemin, pas une source : c'est `add_library_root` qui décide ensuite si ce
/// dossier entre dans la bibliothèque. Les deux restent séparées parce qu'on annule bien plus
/// souvent qu'on ajoute, et qu'un sélecteur annulé ne doit toucher à rien.
#[tauri::command]
#[specta::specta]
pub async fn choisir_un_dossier(app: tauri::AppHandle) -> Result<Option<String>, String> {
    super::hors_du_fil(move || {
        let choisi = app.dialog().file().set_title("Choose a music folder").blocking_pick_folder();
        match choisi {
            None => Ok(None),
            // `into_path` échoue sur une référence de contenu Android, qui n'existe pas ici :
            // l'erreur est traduite plutôt qu'ignorée, parce qu'un `None` silencieux se
            // lirait « j'ai annulé » à l'écran.
            Some(chemin) => chemin
                .into_path()
                .map(|p| Some(p.to_string_lossy().to_string()))
                .map_err(|e| echec("lecture du dossier choisi", e)),
        }
    })
    .await
}

/// Enregistre une playlist en M3U, là où l'utilisateur le demande. `None` s'il annule.
///
/// Le texte est construit **dans la base** et non dans l'interface : INV-06 veut un seul
/// constructeur de liste de pistes, et le fichier a besoin de la durée, de l'artiste et du
/// titre de chacune. Une piste de la playlist que la bibliothèque ne connaît plus — le NAS
/// est muet, le disque est débranché — garde sa ligne de chemin **sans** `#EXTINF` : un
/// export qui perdrait des lignes en silence serait pire qu'un export incomplet qui se voit.
#[tauri::command]
#[specta::specta]
pub async fn exporter_playlist_m3u(
    app: tauri::AppHandle,
    etat: State<'_, Bibliotheque>,
    id: i32,
) -> Result<Option<String>, String> {
    let partage = std::sync::Arc::clone(etat.inner());
    super::hors_du_fil(move || {
        let (nom, entrees) = {
            let depot = partage.lock().unwrap_or_else(|e| e.into_inner());
            let playlist = depot
                .playlist(id)
                .map_err(|e| echec("lecture de la playlist à exporter", e))?
                .ok_or_else(|| "cette playlist n'existe plus".to_string())?;
            let mut entrees = Vec::with_capacity(playlist.pistes.len());
            for chemin in &playlist.pistes {
                let connue = depot
                    .piste(chemin)
                    .map_err(|e| echec("lecture d'une piste à exporter", e))?;
                entrees.push(match connue {
                    Some(p) => m3u::Entree {
                        chemin: p.path,
                        duree_ms: p.duree_ms,
                        artiste: p.artiste,
                        titre: p.titre,
                    },
                    None => m3u::Entree {
                        chemin: chemin.clone(),
                        duree_ms: 0,
                        artiste: String::new(),
                        titre: String::new(),
                    },
                });
            }
            (playlist.nom, entrees)
        };

        let texte = m3u::contenu(&entrees);
        let ou = app
            .dialog()
            .file()
            .set_title("Export playlist as M3U")
            .set_file_name(m3u::nom_de_fichier(&nom))
            .add_filter("M3U playlist", &["m3u"])
            .blocking_save_file();
        let Some(ou) = ou else { return Ok(None) };
        let chemin = ou
            .into_path()
            .map_err(|e| echec("lecture du fichier choisi", e))?;
        std::fs::write(&chemin, texte).map_err(|e| echec("écriture du fichier M3U", e))?;
        Ok(Some(chemin.to_string_lossy().to_string()))
    })
    .await
}

#[cfg(test)]
mod tests {
    /// Comme partout ailleurs : le message porte son contexte, sinon une capture d'écran de
    /// Thomas ne dit pas quelle étape a échoué.
    #[test]
    fn un_echec_est_lisible() {
        let m = super::echec("écriture du fichier M3U", "permission refusée");
        assert_eq!(m, "écriture du fichier M3U : permission refusée");
    }
}
