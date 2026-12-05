//! Les commandes IPC des playlists et des favoris.
//!
//! Minces, comme celles de la bibliothèque : verrouiller, déléguer, traduire l'erreur. La
//! logique est dans `library::playlists` et `library::favoris`, testables sans Tauri.
//!
//! **Elles rendent des chemins, jamais des pistes.** INV-06 veut un seul constructeur de
//! liste de pistes ; l'interface résout les chemins avec la liste qu'elle a déjà, filtrée
//! par le dépôt. Une piste exclue quitte donc les playlists sans qu'une ligne de code s'en
//! occupe — et une piste absente parce que le NAS est muet revient quand il répond.

use std::sync::Mutex;

use tauri::State;

use super::bibliotheque::Bibliotheque;
use crate::library::{playlists::Playlist, Depot};

fn echec(contexte: &str, e: impl std::fmt::Display) -> String {
    tracing::error!(contexte, erreur = %e, "commande de playlist en échec");
    format!("{contexte} : {e}")
}

fn depot<'a>(etat: &'a State<'_, Bibliotheque>) -> std::sync::MutexGuard<'a, Depot> {
    let verrou: &Mutex<Depot> = etat.inner();
    verrou.lock().unwrap_or_else(|e| e.into_inner())
}

/// Toutes les playlists, avec leurs chemins dans l'ordre. C'est ce que la barre latérale
/// affiche, mosaïque de pochettes comprise.
#[tauri::command]
#[specta::specta]
pub fn playlists(etat: State<'_, Bibliotheque>) -> Result<Vec<Playlist>, String> {
    depot(&etat)
        .playlists()
        .map_err(|e| echec("lecture des playlists", e))
}

#[tauri::command]
#[specta::specta]
pub fn create_playlist(etat: State<'_, Bibliotheque>, nom: String) -> Result<Playlist, String> {
    depot(&etat)
        .creer_playlist(&nom)
        .map_err(|e| echec("création d'une playlist", e))
}

/// Renomme une playlist. `None` quand elle n'existe plus — deux fenêtres, ou un écran resté
/// ouvert sur une playlist supprimée ailleurs.
#[tauri::command]
#[specta::specta]
pub fn rename_playlist(
    etat: State<'_, Bibliotheque>,
    id: i32,
    nom: String,
) -> Result<Option<Playlist>, String> {
    depot(&etat)
        .renommer_playlist(id, &nom)
        .map_err(|e| echec("renommage d'une playlist", e))
}

#[tauri::command]
#[specta::specta]
pub fn delete_playlist(etat: State<'_, Bibliotheque>, id: i32) -> Result<(), String> {
    depot(&etat)
        .supprimer_playlist(id)
        .map_err(|e| echec("suppression d'une playlist", e))
}

/// Ajoute des chemins à la fin d'une playlist. C'est ce que fait le glisser-déposer (V005)
/// et l'entrée « Add to playlist » du menu contextuel.
#[tauri::command]
#[specta::specta]
pub fn add_to_playlist(
    etat: State<'_, Bibliotheque>,
    id: i32,
    chemins: Vec<String>,
) -> Result<Option<Playlist>, String> {
    depot(&etat)
        .ajouter_a_la_playlist(id, &chemins)
        .map_err(|e| echec("ajout à une playlist", e))
}

#[tauri::command]
#[specta::specta]
pub fn remove_from_playlist(
    etat: State<'_, Bibliotheque>,
    id: i32,
    chemins: Vec<String>,
) -> Result<Option<Playlist>, String> {
    depot(&etat)
        .retirer_de_la_playlist(id, &chemins)
        .map_err(|e| echec("retrait d'une playlist", e))
}

/// Réécrit l'ordre d'une playlist. L'interface envoie la liste telle qu'elle doit être
/// **après** le glissement, et non le déplacement lui-même : une liste complète ne peut pas
/// être interprétée de deux façons, un « déplace l'index 3 en 7 » si.
#[tauri::command]
#[specta::specta]
pub fn reorder_playlist(
    etat: State<'_, Bibliotheque>,
    id: i32,
    chemins: Vec<String>,
) -> Result<Option<Playlist>, String> {
    depot(&etat)
        .reordonner_playlist(id, &chemins)
        .map_err(|e| echec("réordonnancement d'une playlist", e))
}

/// Les chemins marqués comme favoris.
#[tauri::command]
#[specta::specta]
pub fn favorites(etat: State<'_, Bibliotheque>) -> Result<Vec<String>, String> {
    depot(&etat)
        .favoris()
        .map_err(|e| echec("lecture des favoris", e))
}

/// Pose ou retire le favori d'une piste. Idempotent dans les deux sens.
#[tauri::command]
#[specta::specta]
pub fn set_favorite(
    etat: State<'_, Bibliotheque>,
    path: String,
    favori: bool,
) -> Result<(), String> {
    depot(&etat)
        .marquer_favori(&path, favori)
        .map_err(|e| echec("marquage d'un favori", e))
}

#[cfg(test)]
mod tests {
    #[test]
    fn un_echec_porte_son_contexte() {
        assert_eq!(
            super::echec("ajout à une playlist", "base verrouillée"),
            "ajout à une playlist : base verrouillée"
        );
    }
}
