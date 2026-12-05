//! Les favoris : un ensemble de chemins, et c'est tout.
//!
//! **Pourquoi une table et pas une colonne de `tracks`.** Une colonne disparaîtrait avec la
//! ligne. Or une piste quitte la table quand son disque est débranché ou son NAS muet : le
//! favori serait perdu à chaque absence, et reviendrait faux après un rescan. Une table à
//! part survit à tout ça, et ne coûte qu'une requête — ce qui compte, parce que le cœur se
//! lit sur **chaque** ligne de la vue Pistes, sans passer la souris.
//!
//! Comme les playlists, ce module rend des **chemins** et jamais des pistes : INV-06 veut un
//! seul constructeur de liste de pistes, et c'est `repository::lister_pistes`.

use rusqlite::params;
use std::collections::BTreeSet;

use super::lignes::maintenant;
use super::repository::{Depot, Erreur};

impl Depot {
    /// Les chemins marqués comme favoris. Un ensemble ordonné : l'interface en fait un
    /// `Set` pour répondre en temps constant à « cette ligne-là est-elle un favori ? », et
    /// l'ordre rend la réponse de l'IPC stable d'un appel à l'autre.
    pub fn favoris(&self) -> Result<Vec<String>, Erreur> {
        let mut stmt = self.conn.prepare("SELECT path FROM favoris ORDER BY path")?;
        let out = stmt
            .query_map([], |r| r.get::<_, String>(0))?
            .collect::<Result<BTreeSet<String>, _>>()?;
        Ok(out.into_iter().collect())
    }

    /// Pose ou retire le favori. Idempotent dans les deux sens : double-cliquer sur le cœur
    /// ne doit jamais rendre d'erreur, et deux fenêtres qui le posent en même temps ne
    /// doivent pas en faire une.
    pub fn marquer_favori(&mut self, chemin: &str, favori: bool) -> Result<(), Erreur> {
        if favori {
            self.conn.execute(
                "INSERT OR IGNORE INTO favoris (path, ajoute_le) VALUES (?1, ?2)",
                params![chemin, maintenant()],
            )?;
        } else {
            self.conn
                .execute("DELETE FROM favoris WHERE path = ?1", params![chemin])?;
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use crate::library::repository::Depot;

    #[test]
    fn un_favori_se_pose_se_retire_et_les_deux_gestes_sont_idempotents() {
        let mut d = Depot::en_memoire().expect("base");
        assert!(d.favoris().expect("vide").is_empty());

        d.marquer_favori("/b.flac", true).expect("pose");
        d.marquer_favori("/a.flac", true).expect("pose");
        d.marquer_favori("/a.flac", true).expect("deux fois");
        assert_eq!(d.favoris().expect("liste"), vec!["/a.flac", "/b.flac"]);

        d.marquer_favori("/a.flac", false).expect("retrait");
        d.marquer_favori("/a.flac", false).expect("deux fois");
        assert_eq!(d.favoris().expect("liste"), vec!["/b.flac"]);
    }

    #[test]
    fn un_favori_sur_une_piste_inconnue_est_accepte() {
        // Il n'y a pas de clé étrangère, et c'est voulu : le NAS de Thomas porte 91 % de sa
        // bibliothèque et il est parfois muet. Marquer un favori pendant ce temps-là doit
        // marcher, et le favori doit être encore là quand le NAS revient.
        let mut d = Depot::en_memoire().expect("base");
        d.marquer_favori("smb://nas/musique/x.flac", true).expect("pose");
        assert_eq!(d.favoris().expect("liste").len(), 1);
    }
}
