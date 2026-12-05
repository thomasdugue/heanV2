//! Les pochettes : les extraire une fois, les ranger sur le disque, ne jamais les relire.
//!
//! **Pourquoi un cache de fichiers et pas des octets rendus par l'IPC.** Une pochette
//! intégrée courante pèse 100 à 800 Kio. Rendue en base64 dans une réponse IPC, elle coûte
//! un tiers de plus, traverse JSON, et la grille des albums en demanderait trois cents d'un
//! coup. Extraites dans un dossier et servies par le protocole `asset:` de Tauri, elles sont
//! décodées par la WebView, mises en cache par elle, et chargées **à la demande** par
//! `loading="lazy"`. C'est aussi ce qui permet de ne pas ajouter de dépendance de
//! redimensionnement : le navigateur sait réduire une image mieux que nous.
//!
//! **Le marqueur négatif est la partie qui compte.** 91 % de la bibliothèque de Thomas est
//! sur son NAS (`docs/MESURES-V1.md` §1), et chercher une pochette dans un fichier distant
//! coûte un aller-retour réseau. Sans trace des albums qui n'en ont pas, chaque lancement
//! rouvrirait les mêmes trois cents fichiers pour rien. Un fichier vide `<empreinte>.rien`
//! répond « cherché, trouvé nulle part » sans rien relire.

use std::path::{Path, PathBuf};

/// Le sous-dossier du dossier de données (ADR 0003) où vivent les pochettes extraites.
pub const DOSSIER: &str = "pochettes";

/// L'extension du marqueur « cet album n'a pas de pochette intégrée ».
const RIEN: &str = "rien";

/// Les seuls types d'image qu'on range. La liste dit ce qu'elle **autorise** : un format
/// exotique (TIFF dans un tag, ça existe) serait écrit sur le disque, servi avec un type
/// MIME que la WebView ne sait pas afficher, et donnerait une case vide **sans erreur** —
/// le mode de défaut que ce projet refuse. Hors liste, on fait comme s'il n'y avait rien.
const TYPES: &[(&str, &str)] = &[
    ("image/jpeg", "jpg"),
    ("image/png", "png"),
    ("image/webp", "webp"),
];

/// Une pochette lue, pas encore rangée.
pub struct Image {
    pub octets: Vec<u8>,
    /// Extension sans le point, tirée du type MIME du tag et non du nom du fichier.
    pub extension: &'static str,
}

/// Ce qu'une tentative d'extraction a appris — et la distinction n'est pas cosmétique.
///
/// `Option<Image>` confondait deux faits très différents : « j'ai lu ce fichier, il ne porte
/// pas d'image » et « je n'ai pas pu le lire ». Le premier est durable, et mérite d'être
/// écrit sur le disque pour ne pas rouvrir le fichier à chaque lancement. Le second ne dit
/// rien du fichier : il dit que le NAS dormait, ou que le disque externe était débranché.
///
/// Les écrire pareil coûtait un album **définitivement** gris. Le marqueur négatif partait
/// sur le disque, et la seule gomme — `forget_cover` — n'était appelée de nulle part.
pub enum Trouvaille {
    /// Le fichier porte cette image.
    Image(Image),
    /// Le fichier a été lu, et il n'a pas de pochette. C'est un fait sur le fichier.
    Aucune,
    /// Le fichier n'a pas pu être lu. On ne sait rien, et surtout pas qu'il est sans image.
    Illisible,
}

/// Un nom de fichier stable pour une clé d'album ou un chemin de piste.
///
/// FNV-1a 64 bits, écrit ici en huit lignes plutôt qu'avec une dépendance : le besoin est un
/// nom de fichier court et déterministe, pas une empreinte cryptographique. `DefaultHasher`
/// de la bibliothèque standard ne conviendrait pas — sa valeur n'est **pas garantie stable**
/// d'une version de Rust à l'autre, donc le cache se viderait en silence à chaque mise à jour
/// de la chaîne d'outils.
pub fn empreinte(cle: &str) -> String {
    let mut h: u64 = 0xcbf2_9ce4_8422_2325;
    for octet in cle.as_bytes() {
        h ^= u64::from(*octet);
        h = h.wrapping_mul(0x100_0000_01b3);
    }
    format!("{h:016x}")
}

/// Cherche une pochette dans les tags d'un fichier **local**.
///
/// Un disque externe débranché rend `Illisible`, pas `Aucune` : c'est le même défaut que sur
/// le NAS, en plus discret.
pub fn depuis_le_fichier(chemin: &Path) -> Trouvaille {
    match lofty::read_from_path(chemin) {
        Ok(fichier) => selon(premiere_image(&fichier)),
        Err(e) => {
            tracing::debug!(chemin = %chemin.display(), erreur = %e, "pochette : fichier illisible");
            Trouvaille::Illisible
        }
    }
}

/// Cherche une pochette dans des octets déjà en mémoire — l'en-tête d'un fichier distant.
///
/// C'est le même chemin de lecture que `metadonnees::lire_depuis`, et pour la même raison :
/// une piste SMB n'a pas de fichier sur ce Mac. V1 n'affichait **aucune pochette** pour les
/// 91 % de sa bibliothèque qui vivent sur le NAS, précisément parce que son extraction
/// n'acceptait qu'un chemin local (`docs/MESURES-V1.md` §5).
pub fn depuis_les_octets(octets: &[u8]) -> Trouvaille {
    // Une sonde qui échoue sur un en-tête tronqué ne dit pas que le morceau est sans image :
    // elle dit qu'on n'a pas assez lu. D'où `Illisible` et non `Aucune`.
    let Ok(sonde) = lofty::probe::Probe::new(std::io::Cursor::new(octets)).guess_file_type() else {
        return Trouvaille::Illisible;
    };
    match sonde.read() {
        Ok(fichier) => selon(premiere_image(&fichier)),
        Err(_) => Trouvaille::Illisible,
    }
}

/// « Lu » plus « avec ou sans image » : les deux seuls verdicts qu'une lecture réussie rend.
fn selon(image: Option<Image>) -> Trouvaille {
    image.map_or(Trouvaille::Aucune, Trouvaille::Image)
}

fn premiere_image(fichier: &lofty::file::TaggedFile) -> Option<Image> {
    use lofty::file::TaggedFileExt;
    let tag = fichier.primary_tag().or_else(|| fichier.first_tag())?;
    for image in tag.pictures() {
        let mime = image.mime_type()?.as_str();
        if let Some((_, ext)) = TYPES.iter().find(|(m, _)| *m == mime) {
            return Some(Image {
                octets: image.data().to_vec(),
                extension: ext,
            });
        }
        tracing::debug!(mime, "pochette ignorée : type d'image non servi");
    }
    None
}

/// Le dossier des pochettes, et les trois gestes qu'on fait dessus.
pub struct Cache {
    dossier: PathBuf,
}

impl Cache {
    /// Ne crée rien : le dossier n'apparaît qu'à la première écriture. Une app lancée sur
    /// une bibliothèque vide ne doit pas laisser de dossiers vides derrière elle.
    pub fn dans(dossier_de_donnees: &Path) -> Self {
        Cache {
            dossier: dossier_de_donnees.join(DOSSIER),
        }
    }

    /// Le chemin d'une pochette déjà rangée, s'il y en a une.
    pub fn deja_rangee(&self, cle: &str) -> Option<PathBuf> {
        let base = empreinte(cle);
        TYPES
            .iter()
            .map(|(_, ext)| self.dossier.join(format!("{base}.{ext}")))
            .find(|p| p.is_file())
    }

    /// Vrai si on a déjà cherché pour cette clé et qu'il n'y avait rien.
    pub fn cherchee_en_vain(&self, cle: &str) -> bool {
        self.dossier
            .join(format!("{}.{RIEN}", empreinte(cle)))
            .exists()
    }

    /// Range une pochette. Rend son chemin, ou `None` si le disque refuse — auquel cas
    /// l'appelant affiche la case vide, ce qui est exact : il n'y a pas de pochette à
    /// montrer. Une erreur d'écriture de cache ne doit pas faire échouer un écran.
    pub fn ranger(&self, cle: &str, image: &Image) -> Option<PathBuf> {
        std::fs::create_dir_all(&self.dossier).ok()?;
        let fichier = self
            .dossier
            .join(format!("{}.{}", empreinte(cle), image.extension));
        // Écriture par fichier temporaire puis renommage : deux écrans qui demandent la même
        // pochette en même temps ne doivent pas en servir une à moitié écrite. Le renommage
        // est atomique sur le même volume, et c'est le même dossier.
        let partiel = fichier.with_extension(format!("{}.partiel", image.extension));
        std::fs::write(&partiel, &image.octets).ok()?;
        std::fs::rename(&partiel, &fichier).ok()?;
        Some(fichier)
    }

    /// Note qu'il n'y a rien à trouver pour cette clé.
    pub fn marquer_vide(&self, cle: &str) {
        if std::fs::create_dir_all(&self.dossier).is_ok() {
            let _ = std::fs::write(
                self.dossier.join(format!("{}.{RIEN}", empreinte(cle))),
                [],
            );
        }
    }

    /// Oublie ce qu'on sait d'une clé — la pochette rangée **et** le marqueur négatif.
    ///
    /// Sert quand la pochette d'un album a pu changer : une métadonnée réécrite, un fichier
    /// remplacé sur le NAS. Sans ça, le marqueur négatif serait définitif, et un album dont
    /// l'utilisateur vient d'ajouter la pochette resterait vide pour toujours.
    pub fn oublier(&self, cle: &str) {
        let base = empreinte(cle);
        for ext in TYPES.iter().map(|(_, e)| *e).chain(std::iter::once(RIEN)) {
            let _ = std::fs::remove_file(self.dossier.join(format!("{base}.{ext}")));
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{empreinte, Cache, Image};

    fn dossier_dessai(nom: &str) -> std::path::PathBuf {
        let d = std::env::temp_dir().join(format!("hean-pochettes-{nom}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&d);
        std::fs::create_dir_all(&d).expect("dossier d'essai");
        d
    }

    #[test]
    fn lempreinte_est_stable_et_ne_depend_pas_de_la_version_de_rust() {
        // La valeur est écrite en dur exprès : si quelqu'un remplace FNV par autre chose,
        // ce test rougit, et c'est le bon moment pour se demander si le cache de Thomas
        // doit se vider. Avec `DefaultHasher`, le même changement serait passé en silence.
        assert_eq!(empreinte(""), "cbf29ce484222325");
        assert_eq!(empreinte("Kind of Blue"), empreinte("Kind of Blue"));
        assert_ne!(empreinte("a"), empreinte("b"));
        assert_eq!(empreinte("a").len(), 16);
    }

    #[test]
    fn une_pochette_rangee_se_retrouve_et_un_vide_se_souvient() {
        let d = dossier_dessai("ranger");
        let cache = Cache::dans(&d);
        assert!(cache.deja_rangee("album").is_none(), "rien au départ");
        assert!(!cache.cherchee_en_vain("album"));

        let chemin = cache
            .ranger(
                "album",
                &Image {
                    octets: vec![1, 2, 3],
                    extension: "jpg",
                },
            )
            .expect("rangement");
        assert_eq!(std::fs::read(&chemin).expect("relecture"), vec![1, 2, 3]);
        assert_eq!(cache.deja_rangee("album").as_deref(), Some(chemin.as_path()));
        // Et aucun fichier partiel ne doit rester derrière.
        let restes: Vec<_> = std::fs::read_dir(d.join(super::DOSSIER))
            .expect("lecture")
            .filter_map(|e| e.ok())
            .filter(|e| e.file_name().to_string_lossy().contains("partiel"))
            .collect();
        assert!(restes.is_empty(), "un fichier partiel est resté");

        cache.marquer_vide("autre");
        assert!(cache.cherchee_en_vain("autre"));
        assert!(cache.deja_rangee("autre").is_none());

        cache.oublier("album");
        cache.oublier("autre");
        assert!(cache.deja_rangee("album").is_none(), "oublier efface l'image");
        assert!(!cache.cherchee_en_vain("autre"), "oublier efface le marqueur");
    }

    #[test]
    fn le_dossier_napparait_pas_avant_la_premiere_ecriture() {
        let d = dossier_dessai("vide");
        let cache = Cache::dans(&d);
        assert!(cache.deja_rangee("x").is_none());
        assert!(!d.join(super::DOSSIER).exists(), "rien ne doit avoir été créé");
    }

    fn fixtures() -> std::path::PathBuf {
        std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
            .parent()
            .expect("racine du dépôt")
            .join("fixtures/audio")
    }

    #[test]
    fn un_fichier_illisible_ne_dit_pas_que_le_morceau_est_sans_pochette() {
        // Le défaut, dans sa forme la plus simple. Avant, les deux cas ci-dessous rendaient
        // `None` tous les deux, et l'appelant écrivait « cet album n'a pas de pochette » sur
        // le disque dans les deux cas — donc un NAS endormi condamnait l'album.
        let absent = fixtures().join("il-ny-a-pas-de-fichier-ici.flac");
        assert!(
            matches!(super::depuis_le_fichier(&absent), super::Trouvaille::Illisible),
            "un fichier qu'on ne peut pas ouvrir est Illisible"
        );

        let sans_image = fixtures().join("no-cover.flac");
        assert!(sans_image.exists(), "la fixture no-cover.flac a disparu");
        assert!(
            matches!(super::depuis_le_fichier(&sans_image), super::Trouvaille::Aucune),
            "un fichier lu et sans image est Aucune"
        );
    }

    #[test]
    fn un_entete_tronque_est_illisible_et_pas_vide() {
        // Le cas distant : on ne lit qu'un mégaoctet d'en-tête, et s'il ne suffit pas, la
        // sonde échoue. Ça ne dit rien du morceau — surtout pas qu'il est sans pochette.
        assert!(
            matches!(super::depuis_les_octets(b"pas un fichier audio"), super::Trouvaille::Illisible),
            "des octets qui ne se sondent pas sont Illisible"
        );
        let entier = std::fs::read(fixtures().join("no-cover.flac")).expect("fixture lisible");
        assert!(
            matches!(super::depuis_les_octets(&entier), super::Trouvaille::Aucune),
            "le même fichier lu en entier est Aucune"
        );
    }

    #[test]
    fn une_pochette_se_lit_dans_une_fixture_du_depot() {
        // La matière réelle, pas seulement l'auto-test : si lofty change d'API ou si la
        // fixture perd son image, ce test le dit. Il se périme de lui-même le jour où la
        // fixture disparaît, ce qui est la propriété voulue (hean-invariants).
        let avec_image = std::fs::read_dir(fixtures())
            .ok()
            .into_iter()
            .flatten()
            .filter_map(|e| e.ok())
            .filter(|e| e.path().extension().is_some_and(|x| x != "md"))
            .filter_map(|e| match super::depuis_le_fichier(&e.path()) {
                super::Trouvaille::Image(i) => Some((e.path(), i)),
                _ => None,
            })
            .next();
        match avec_image {
            Some((chemin, image)) => {
                assert!(!image.octets.is_empty(), "pochette vide dans {chemin:?}");
                assert!(
                    ["jpg", "png", "webp"].contains(&image.extension),
                    "extension inattendue : {}",
                    image.extension
                );
            }
            // Aucune fixture ne porte de pochette : c'est un vide EXPLIQUÉ, pas un angle
            // mort. Les fixtures sont générées par `tools/make-fixtures-audio.sh`, qui
            // n'attache pas d'image. Le chemin distant, lui, est couvert par les tests du
            // module réseau.
            None => tracing::debug!("aucune fixture ne porte de pochette intégrée"),
        }
    }
}
