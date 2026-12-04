//! Le TEXTE d'un fichier M3U, construit à part de son écriture.
//!
//! La forme vient de V1 (`export_playlist_m3u`) et elle est reprise à l'identique : un
//! en-tête `#EXTM3U`, puis par piste une ligne `#EXTINF:<secondes>,<artiste> - <titre>` et
//! le chemin. Les lecteurs tiers lisent cette forme-là ; en inventer une autre ferait un
//! fichier que seul Hean sait relire, ce qui vide l'export de son intérêt.
//!
//! Il est séparé de la commande parce que la commande, elle, ouvre une boîte de dialogue et
//! écrit sur le disque : rien de ça n'est vérifiable sans fenêtre, alors que le texte produit
//! l'est entièrement.

/// Une entrée du fichier : son chemin, et ce que `#EXTINF` annonce.
pub struct Entree {
    pub chemin: String,
    pub duree_ms: u32,
    pub artiste: String,
    pub titre: String,
}

/// Le contenu complet du fichier, terminé par un saut de ligne.
///
/// La durée d'`#EXTINF` est en **secondes entières**, arrondies au plus proche : c'est ce que
/// la spécification demande, et un flottant y est accepté par certains lecteurs seulement.
pub fn contenu(entrees: &[Entree]) -> String {
    let mut texte = String::from("#EXTM3U\n");
    for e in entrees {
        let secondes = (f64::from(e.duree_ms) / 1000.0).round() as i64;
        texte.push_str(&format!(
            "#EXTINF:{secondes},{} - {}\n{}\n",
            e.artiste, e.titre, e.chemin
        ));
    }
    texte
}

/// Le nom de fichier proposé par la boîte de dialogue, pour une playlist donnée.
///
/// Les séparateurs et les caractères qu'APFS ou un partage SMB refusent deviennent des
/// soulignés — un nom de playlist est du texte libre, et « Live @ Tokyo / 1996 » ferait
/// autrement un chemin à deux segments.
pub fn nom_de_fichier(nom_de_playlist: &str) -> String {
    let propre: String = nom_de_playlist
        .trim()
        .chars()
        .map(|c| match c {
            '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|' => '_',
            // Un caractère de contrôle dans un nom de fichier passe les API mais rend un nom
            // qu'on ne peut plus désigner dans un terminal.
            c if c.is_control() => '_',
            c => c,
        })
        .collect();
    let propre = propre.trim().to_string();
    if propre.is_empty() {
        return "playlist.m3u".to_string();
    }
    // Une playlist nommée « mix.m3u » — ça arrive, elle vient d'un import — ne gagne pas une
    // seconde extension. Insensible à la casse : macOS ne distingue pas `.M3U` de `.m3u`.
    let bas = propre.to_lowercase();
    if bas.ends_with(".m3u") || bas.ends_with(".m3u8") {
        propre
    } else {
        format!("{propre}.m3u")
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn entree(chemin: &str, duree_ms: u32, artiste: &str, titre: &str) -> Entree {
        Entree {
            chemin: chemin.to_string(),
            duree_ms,
            artiste: artiste.to_string(),
            titre: titre.to_string(),
        }
    }

    #[test]
    fn len_tete_est_toujours_la() {
        assert_eq!(contenu(&[]), "#EXTM3U\n");
    }

    #[test]
    fn chaque_piste_porte_son_extinf_puis_son_chemin() {
        let texte = contenu(&[entree("/Music/a.flac", 215_000, "Zoé Léger", "Ailleurs")]);
        assert_eq!(
            texte,
            "#EXTM3U\n#EXTINF:215,Zoé Léger - Ailleurs\n/Music/a.flac\n"
        );
    }

    /// Arrondi au plus proche, et non troncature : 215,6 s s'écrit 216.
    #[test]
    fn la_duree_sarrondit() {
        let texte = contenu(&[entree("/a.flac", 215_600, "A", "B")]);
        assert!(texte.contains("#EXTINF:216,"), "{texte}");
    }

    /// Une piste du NAS garde son URI : c'est le chemin que Hean sait rouvrir.
    #[test]
    fn une_uri_smb_passe_telle_quelle() {
        let texte = contenu(&[entree("smb://nas/music/a.flac", 1000, "A", "B")]);
        assert!(texte.contains("smb://nas/music/a.flac"), "{texte}");
    }

    #[test]
    fn le_nom_de_fichier_perd_ses_separateurs() {
        assert_eq!(nom_de_fichier("Live @ Tokyo / 1996"), "Live @ Tokyo _ 1996.m3u");
        assert_eq!(nom_de_fichier("a:b*c?d\"e<f>g|h"), "a_b_c_d_e_f_g_h.m3u");
    }

    #[test]
    fn un_nom_vide_ou_blanc_a_quand_meme_un_fichier() {
        assert_eq!(nom_de_fichier("   "), "playlist.m3u");
        assert_eq!(nom_de_fichier(""), "playlist.m3u");
    }

    /// Le point d'extension n'est pas doublé quand le nom en porte déjà un : « mix.m3u »
    /// deviendrait « mix.m3u.m3u », ce qui n'est pas faux mais se lit mal dans le Finder.
    #[test]
    fn un_nom_qui_finit_par_m3u_nen_gagne_pas_un_second() {
        assert_eq!(nom_de_fichier("mix.m3u"), "mix.m3u");
    }
}
