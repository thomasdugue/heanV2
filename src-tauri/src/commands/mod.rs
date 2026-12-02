//! Commandes IPC. Chacune porte `#[tauri::command]` ET `#[specta::specta]`, et doit être
//! inscrite dans `collect_commands!` (src/lib.rs) — sinon elle n'existe pas côté TypeScript.
//!
//! `app_version` sert à prouver la chaîne complète Rust → tauri-specta → bindings.ts →
//! client.ts → Svelte. Les commandes de la bibliothèque sont dans `bibliotheque.rs`, celles
//! de la lecture dans `lecture.rs`.

pub mod bibliotheque;
pub mod lecture;
pub mod playlists;
pub mod pochettes;
pub mod reseau;
pub mod retour;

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
