//! Les playlists : une liste ordonnée de **chemins**, et rien de plus.
//!
//! **Pourquoi des chemins et pas des pistes.** INV-06 dit qu'il n'existe qu'un constructeur
//! de liste de pistes, `repository::lister_pistes`, parce qu'il est le seul à porter le
//! filtre d'exclusion. Si ce module rendait des pistes, il deviendrait le second — et un
//! test d'architecture le refuse à la lettre. Il rend donc des chemins, et l'interface les
//! résout avec la liste qu'elle a déjà. Conséquence agréable : une piste exclue disparaît
//! des playlists sans qu'une ligne de code ne s'en occupe.
//!
//! **Pourquoi aucune clé étrangère vers les pistes.** Le NAS porte 91 % de la bibliothèque
//! (`docs/MESURES-V1.md` §1) et il est parfois injoignable. Une contrainte d'intégrité
//! effacerait les playlists de Thomas le jour où son NAS ne répond pas. L'appartenance
//! survit donc à l'absence : à l'affichage, une piste introuvable n'est pas montrée — elle
//! n'est pas perdue.
//!
//! **Pourquoi pas de doublon dans une playlist.** `PRIMARY KEY (playlist_id, path)`. C'est
//! un choix de produit, pas une contrainte technique : deux fois le même morceau dans une
//! playlist est plus souvent une fausse manœuvre qu'une intention. À rouvrir si Thomas veut
//! le contraire ; il faudra alors un rang en clé primaire.

use rusqlite::{params, OptionalExtension};
use serde::Serialize;

use super::lignes::maintenant;
use super::repository::{Depot, Erreur};

/// Une playlist telle que l'interface la voit : son nom, et ses chemins **dans l'ordre**.
///
/// `i32` et non `i64` : specta refuse d'exporter un entier 64 bits, parce qu'un nombre
/// JavaScript perdrait de la précision au-delà de 2^53. Le rowid de SQLite est un `i64`, mais
/// deux milliards de playlists n'est pas un cas.
///
/// **Pas de date de création sur le fil.** Elle existe en base — c'est elle qui donne l'ordre
/// de la barre latérale — mais aucun écran ne l'affiche. Ce que l'IPC ne transporte pas ne
/// peut pas être affiché par erreur dans un format faux.
#[derive(Debug, Clone, PartialEq, Serialize, specta::Type)]
pub struct Playlist {
    pub id: i32,
    pub nom: String,
    /// Les chemins, dans l'ordre choisi par l'utilisateur. Vide pour une playlist neuve.
    pub pistes: Vec<String>,
}

impl Depot {
    /// Toutes les playlists, la plus récemment créée en dernier — c'est l'ordre de la barre
    /// latérale de V1, et il est stable : il ne dépend pas du nom, qu'on peut changer.
    pub fn playlists(&self) -> Result<Vec<Playlist>, Erreur> {
        let mut stmt = self
            .conn
            .prepare("SELECT id, nom FROM playlists ORDER BY creee_le, id")?;
        let entetes = stmt
            .query_map([], |r| Ok((r.get::<_, i32>(0)?, r.get::<_, String>(1)?)))?
            .collect::<Result<Vec<_>, _>>()?;

        let mut out = Vec::with_capacity(entetes.len());
        for (id, nom) in entetes {
            out.push(Playlist {
                id,
                nom,
                pistes: self.chemins_de_la_playlist(id)?,
            });
        }
        Ok(out)
    }

    /// Une playlist précise, ou `None` si elle n'existe plus.
    pub fn playlist(&self, id: i32) -> Result<Option<Playlist>, Erreur> {
        let nom = self
            .conn
            .query_row(
                "SELECT nom FROM playlists WHERE id = ?1",
                params![id],
                |r| r.get::<_, String>(0),
            )
            .optional()?;
        let Some(nom) = nom else {
            return Ok(None);
        };
        Ok(Some(Playlist {
            id,
            nom,
            pistes: self.chemins_de_la_playlist(id)?,
        }))
    }

    fn chemins_de_la_playlist(&self, id: i32) -> Result<Vec<String>, Erreur> {
        let mut stmt = self.conn.prepare(
            "SELECT path FROM playlist_pistes WHERE playlist_id = ?1 ORDER BY rang, path",
        )?;
        let out = stmt
            .query_map(params![id], |r| r.get::<_, String>(0))?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(out)
    }

    /// Crée une playlist vide. Le nom n'a pas à être unique : deux playlists « Jazz » sont
    /// une maladresse de l'utilisateur, pas une erreur du programme, et refuser le nom
    /// l'obligerait à inventer un mot pour satisfaire la base.
    pub fn creer_playlist(&mut self, nom: &str) -> Result<Playlist, Erreur> {
        let le = maintenant();
        self.conn.execute(
            "INSERT INTO playlists (nom, creee_le) VALUES (?1, ?2)",
            params![nom.trim(), le],
        )?;
        // `as i32` : le rowid est un i64 en base, mais le fil IPC ne transporte que des
        // entiers 32 bits (voir le type ci-dessus).
        let id = self.conn.last_insert_rowid() as i32;
        tracing::info!(id, "playlist créée");
        Ok(Playlist {
            id,
            nom: nom.trim().to_string(),
            pistes: Vec::new(),
        })
    }

    pub fn renommer_playlist(&mut self, id: i32, nom: &str) -> Result<Option<Playlist>, Erreur> {
        self.conn.execute(
            "UPDATE playlists SET nom = ?2 WHERE id = ?1",
            params![id, nom.trim()],
        )?;
        self.playlist(id)
    }

    /// Supprime une playlist. Ses pistes partent avec elle (`ON DELETE CASCADE`), et aucun
    /// fichier audio n'est touché : une playlist n'est qu'un ordre de lecture.
    pub fn supprimer_playlist(&mut self, id: i32) -> Result<(), Erreur> {
        self.conn
            .execute("DELETE FROM playlists WHERE id = ?1", params![id])?;
        tracing::info!(id, "playlist supprimée");
        Ok(())
    }

    /// Ajoute des chemins à la fin. Un chemin déjà présent **ne bouge pas** : il garde son
    /// rang. Sans ça, glisser un album entier sur une playlist qui en contient déjà un
    /// morceau réordonnerait la playlist dans le dos de l'utilisateur.
    pub fn ajouter_a_la_playlist(
        &mut self,
        id: i32,
        chemins: &[String],
    ) -> Result<Option<Playlist>, Erreur> {
        if self.playlist(id)?.is_none() {
            return Ok(None);
        }
        let le = maintenant();
        let tx = self.conn.transaction()?;
        let mut rang: i64 = tx
            .query_row(
                "SELECT COALESCE(MAX(rang), -1) FROM playlist_pistes WHERE playlist_id = ?1",
                params![id],
                |r| r.get(0),
            )
            .unwrap_or(-1);
        for chemin in chemins {
            rang += 1;
            tx.execute(
                "INSERT OR IGNORE INTO playlist_pistes (playlist_id, path, rang, ajoutee_le) \
                 VALUES (?1, ?2, ?3, ?4)",
                params![id, chemin, rang, le],
            )?;
        }
        tx.commit()?;
        self.playlist(id)
    }

    pub fn retirer_de_la_playlist(
        &mut self,
        id: i32,
        chemins: &[String],
    ) -> Result<Option<Playlist>, Erreur> {
        let tx = self.conn.transaction()?;
        for chemin in chemins {
            tx.execute(
                "DELETE FROM playlist_pistes WHERE playlist_id = ?1 AND path = ?2",
                params![id, chemin],
            )?;
        }
        tx.commit()?;
        self.playlist(id)
    }

    /// Réécrit l'ordre complet. L'appelant envoie la liste telle qu'elle doit être après le
    /// glissement ; les rangs sont réattribués de 0 à n-1 **en une transaction**, donc il
    /// n'existe aucun instant où deux pistes partagent un rang.
    ///
    /// Les chemins absents de la playlist sont ignorés, et ceux qu'elle contient mais que
    /// l'appelant n'a pas cités sont **conservés à la fin**, dans leur ordre d'avant. Une
    /// vue filtrée qui réordonne ce qu'elle montre ne doit pas effacer ce qu'elle cache.
    pub fn reordonner_playlist(
        &mut self,
        id: i32,
        chemins: &[String],
    ) -> Result<Option<Playlist>, Erreur> {
        let Some(avant) = self.playlist(id)? else {
            return Ok(None);
        };
        let mut ordre: Vec<&String> = chemins.iter().filter(|c| avant.pistes.contains(c)).collect();
        for restant in &avant.pistes {
            if !ordre.contains(&restant) {
                ordre.push(restant);
            }
        }

        let tx = self.conn.transaction()?;
        for (rang, chemin) in ordre.iter().enumerate() {
            tx.execute(
                "UPDATE playlist_pistes SET rang = ?3 WHERE playlist_id = ?1 AND path = ?2",
                params![id, chemin, rang as i64],
            )?;
        }
        tx.commit()?;
        self.playlist(id)
    }
}

#[cfg(test)]
mod tests {
    use crate::library::repository::Depot;

    fn depot() -> Depot {
        Depot::en_memoire().expect("base en mémoire")
    }

    #[test]
    fn une_playlist_se_cree_se_renomme_et_se_supprime() {
        let mut d = depot();
        assert!(d.playlists().expect("vide").is_empty());

        let p = d.creer_playlist("  Jazz du soir  ").expect("création");
        assert_eq!(p.nom, "Jazz du soir", "le nom est nettoyé de ses espaces");
        assert!(p.pistes.is_empty());
        assert_eq!(d.playlists().expect("liste").len(), 1);

        let renommee = d.renommer_playlist(p.id, "Jazz").expect("renommage").expect("existe");
        assert_eq!(renommee.nom, "Jazz");

        d.supprimer_playlist(p.id).expect("suppression");
        assert!(d.playlists().expect("liste").is_empty());
        assert!(d.playlist(p.id).expect("absente").is_none());
    }

    #[test]
    fn lordre_dajout_est_conserve_et_un_doublon_ne_bouge_rien() {
        let mut d = depot();
        let p = d.creer_playlist("Jazz").expect("création");
        let trois = ["/a.flac".to_string(), "/b.flac".to_string(), "/c.flac".to_string()];
        let apres = d
            .ajouter_a_la_playlist(p.id, &trois)
            .expect("ajout")
            .expect("existe");
        assert_eq!(apres.pistes, trois);

        // Ré-ajouter la première ne doit pas la déplacer à la fin : c'est le défaut qu'on
        // verrait en glissant un album sur une playlist qui en contient déjà un morceau.
        let encore = d
            .ajouter_a_la_playlist(p.id, &["/a.flac".to_string(), "/d.flac".to_string()])
            .expect("ajout")
            .expect("existe");
        assert_eq!(
            encore.pistes,
            vec!["/a.flac", "/b.flac", "/c.flac", "/d.flac"],
            "a reste en tête, d s'ajoute à la fin"
        );
    }

    #[test]
    fn reordonner_ne_perd_pas_ce_que_lappelant_na_pas_cite() {
        let mut d = depot();
        let p = d.creer_playlist("Jazz").expect("création");
        let quatre: Vec<String> = ["/a", "/b", "/c", "/d"].iter().map(|s| s.to_string()).collect();
        d.ajouter_a_la_playlist(p.id, &quatre).expect("ajout");

        // L'appelant ne cite que deux chemins, dans l'autre sens. Les deux autres doivent
        // rester, à la fin, dans leur ordre d'avant.
        let apres = d
            .reordonner_playlist(p.id, &["/c".to_string(), "/a".to_string()])
            .expect("réordonnancement")
            .expect("existe");
        assert_eq!(apres.pistes, vec!["/c", "/a", "/b", "/d"]);

        // Un chemin étranger à la playlist est ignoré, il n'y entre pas par la porte du tri.
        let apres = d
            .reordonner_playlist(p.id, &["/zzz".to_string()])
            .expect("réordonnancement")
            .expect("existe");
        assert_eq!(apres.pistes.len(), 4);
        assert!(!apres.pistes.iter().any(|c| c == "/zzz"));
    }

    #[test]
    fn retirer_une_piste_la_retire_delle_seule() {
        let mut d = depot();
        let p = d.creer_playlist("Jazz").expect("création");
        d.ajouter_a_la_playlist(p.id, &["/a".to_string(), "/b".to_string()])
            .expect("ajout");
        let apres = d
            .retirer_de_la_playlist(p.id, &["/a".to_string()])
            .expect("retrait")
            .expect("existe");
        assert_eq!(apres.pistes, vec!["/b"]);
    }

    #[test]
    fn agir_sur_une_playlist_disparue_rend_none_au_lieu_de_paniquer() {
        // Deux fenêtres, ou un clic sur une playlist qu'un autre écran vient de supprimer :
        // l'interface doit recevoir « elle n'existe plus », pas une erreur de base.
        let mut d = depot();
        assert!(d.playlist(404).expect("absente").is_none());
        assert!(d
            .ajouter_a_la_playlist(404, &["/a".to_string()])
            .expect("ajout")
            .is_none());
        assert!(d.renommer_playlist(404, "x").expect("renommage").is_none());
        assert!(d
            .reordonner_playlist(404, &["/a".to_string()])
            .expect("tri")
            .is_none());
        d.supprimer_playlist(404).expect("une suppression idempotente");
    }

    #[test]
    fn les_pistes_partent_avec_la_playlist() {
        // `ON DELETE CASCADE` ne fait rien si `PRAGMA foreign_keys` n'est pas posé — et il
        // se pose par connexion, pas une fois pour toutes. Ce test est là pour ça : sans le
        // pragma, les lignes resteraient, et la prochaine playlist créée hériterait de son
        // id et de ses pistes.
        let mut d = depot();
        let p = d.creer_playlist("Jazz").expect("création");
        d.ajouter_a_la_playlist(p.id, &["/a".to_string()]).expect("ajout");
        d.supprimer_playlist(p.id).expect("suppression");
        let q = d.creer_playlist("Autre").expect("création");
        assert!(
            d.playlist(q.id).expect("existe").expect("existe").pistes.is_empty(),
            "une playlist neuve ne doit pas hériter des pistes d'une disparue"
        );
    }
}
