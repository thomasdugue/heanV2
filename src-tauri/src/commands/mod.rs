//! Commandes IPC. Chacune porte `#[tauri::command]` ET `#[specta::specta]`, et doit être
//! inscrite dans `collect_commands!` (src/lib.rs) — sinon elle n'existe pas côté TypeScript.
//!
//! `app_version` sert à prouver la chaîne complète Rust → tauri-specta → bindings.ts →
//! client.ts → Svelte. Les commandes de la bibliothèque sont dans `bibliotheque.rs`, celles
//! de la lecture dans `lecture.rs`.

pub mod bibliotheque;
pub mod fichiers;
pub mod lecture;
pub mod mises_a_jour;
pub mod playlists;
pub mod pochettes;
pub mod reseau;
pub mod retour;

/// Exécute un travail bloquant **hors du fil qui porte la fenêtre**.
///
/// Le macro de Tauri développe une commande non-`async` en un appel **direct** : le corps
/// s'exécute sur le fil qui reçoit le message IPC, sans aucun `spawn` (`tauri-macros`,
/// `body_blocking` — la branche `async`, elle, passe par `respond_async_serialized`, qui
/// confie la tâche au runtime). C'est la seule différence qui compte ici : `scan_network_source`
/// a été mesurée à trente-six minutes, et pendant ce temps le sondage de lecture — toutes les
/// cent millisecondes — faisait la queue derrière elle.
///
/// Rendre la commande `async` suffit à la sortir de ce fil-là. `spawn_blocking` ajoute l'autre
/// moitié : un travail qui bloque trente-six minutes n'y immobilise pas un ouvrier du runtime
/// asynchrone, qui n'en compte qu'un par cœur. Les deux vont ensemble, et c'est pour ça que
/// ce passage n'est pas « une commande à rendre async » mais une fonction partagée.
pub async fn hors_du_fil<T: Send + 'static>(
    travail: impl FnOnce() -> Result<T, String> + Send + 'static,
) -> Result<T, String> {
    match tauri::async_runtime::spawn_blocking(travail).await {
        Ok(resultat) => resultat,
        Err(e) => {
            tracing::error!(erreur = %e, "tâche bloquante interrompue");
            Err(format!("tâche interrompue : {e}"))
        }
    }
}

/// Version de l'application, telle que déclarée dans `Cargo.toml`.
#[tauri::command]
#[specta::specta]
pub fn app_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

/// Quitte l'application. La planche `PanSettings` pose ce bouton tout en bas, et il n'y avait
/// aucun moyen de fermer Hean depuis l'application elle-même — seulement ⌘Q, ou la croix de
/// la fenêtre, qui sur macOS ne quitte PAS le processus.
///
/// `exit(0)` et non `AppHandle::exit` différé : le code de sortie zéro dit que c'est voulu,
/// et c'est ce que le journal verra. Rien n'est à sauvegarder au passage — la bibliothèque est
/// en SQLite avec le WAL activé, et les réglages d'interface sont écrits à chaque changement.
#[tauri::command]
#[specta::specta]
pub fn quit_app(app: tauri::AppHandle) {
    app.exit(0);
}

#[cfg(test)]
mod tests {
    #[test]
    fn app_version_rend_la_version_du_crate() {
        assert_eq!(super::app_version(), env!("CARGO_PKG_VERSION"));
    }
}
