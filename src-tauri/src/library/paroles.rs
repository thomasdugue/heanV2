//! Les paroles embarquées dans les tags.
//!
//! **Pourquoi seulement les tags.** Un service de paroles en ligne — V1 avait `lrclib.net` et
//! `api.lyrics.ovh` dans sa politique de sécurité — demande un appel réseau par morceau, donc
//! une décision sur ce qui part de la machine de l'utilisateur. Les paroles rangées dans le
//! fichier, elles, sont déjà là : elles ne coûtent rien et ne disent rien à personne. Le reste
//! est une question de produit, pas une omission.
//!
//! Le champ lu est `ItemKey::Lyrics`, celui que `USLT` (ID3v2) et `UNSYNCEDLYRICS`
//! (Vorbis/FLAC) alimentent. Les paroles **synchronisées** (LRC, horodatées ligne par ligne)
//! ne sont pas lues ici : elles demandent un analyseur et un défilement, et l'écran ne les
//! affiche pas encore.

use std::path::Path;

use lofty::file::TaggedFileExt;
use lofty::tag::ItemKey;

/// Les paroles d'un fichier local, ou `None` s'il n'en porte pas.
pub fn depuis_le_fichier(chemin: &Path) -> Option<String> {
    nettoyer(depuis(lofty::read_from_path(chemin).ok()?))
}

/// Les mêmes, depuis des octets déjà en mémoire — l'en-tête d'un fichier distant.
pub fn depuis_les_octets(octets: &[u8]) -> Option<String> {
    let fichier = lofty::probe::Probe::new(std::io::Cursor::new(octets))
        .guess_file_type()
        .ok()?
        .read()
        .ok()?;
    nettoyer(depuis(fichier))
}

fn depuis(fichier: lofty::file::TaggedFile) -> Option<String> {
    let tag = fichier.primary_tag().or_else(|| fichier.first_tag())?;
    tag.get_string(&ItemKey::Lyrics).map(str::to_string)
}

/// Un champ présent mais vide n'est pas des paroles : il ferait afficher un écran blanc là
/// où « ce fichier n'en porte pas » est la réponse juste.
fn nettoyer(brut: Option<String>) -> Option<String> {
    let texte = brut?.replace("\r\n", "\n").trim().to_string();
    if texte.is_empty() {
        None
    } else {
        Some(texte)
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn un_champ_vide_ou_blanc_ne_compte_pas_pour_des_paroles() {
        assert_eq!(super::nettoyer(None), None);
        assert_eq!(super::nettoyer(Some(String::new())), None);
        assert_eq!(super::nettoyer(Some("   \n\t ".into())), None);
    }

    #[test]
    fn les_fins_de_ligne_windows_sont_ramenees_a_une_seule_forme() {
        // Sans ça, un fichier tagué sous Windows affiche une ligne vide entre chaque ligne
        // de paroles — sur le seul écran dont la fonction est de lire du texte.
        assert_eq!(
            super::nettoyer(Some("un\r\ndeux\r\n".into())),
            Some("un\ndeux".to_string())
        );
    }

    #[test]
    fn aucune_fixture_du_depot_ne_plante_la_lecture() {
        // La matière réelle : les fixtures n'ont pas de paroles, mais la lecture doit rendre
        // `None` sans paniquer sur chacune. C'est le mode de défaut qui compte ici — un
        // `unwrap` sur un tag absent ferait tomber la commande.
        let fixtures = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
            .parent()
            .expect("racine")
            .join("fixtures/audio");
        let mut lues = 0;
        for entree in std::fs::read_dir(&fixtures).into_iter().flatten().flatten() {
            if entree.path().extension().is_some_and(|e| e == "md") {
                continue;
            }
            let _ = super::depuis_le_fichier(&entree.path());
            lues += 1;
        }
        assert!(lues > 0, "aucune fixture audio lue — le dossier a changé de forme");
    }
}
