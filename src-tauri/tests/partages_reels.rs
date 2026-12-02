//! Lister les partages d'une vraie machine. **Ignoré par défaut** : il faut un NAS allumé et
//! un mot de passe dans le trousseau, ce que la CI n'a pas.
//!
//! Il existe parce que la connexion « au niveau du serveur » — un partage vide, puis
//! `list_dir("")` — ne s'éprouve contre rien d'autre. Le faux `Smb` des autres tests répond ce
//! qu'on lui dit de répondre ; il ne dira jamais si `libsmbclient` accepte une connexion sans
//! partage. C'est exactement le genre d'hypothèse que V1 a payée cher en la supposant vraie.
//!
//! ```sh
//! HEAN_NAS_HOTE=… HEAN_NAS_SOURCE=… HEAN_NAS_USER=… \
//!   cargo test --test partages_reels -- --ignored --nocapture
//! ```
//!
//! `HEAN_NAS_SOURCE` est l'identifiant d'une source déjà enregistrée : c'est lui qui sert de
//! clé au trousseau, donc le mot de passe n'apparaît ni dans ce fichier ni dans la ligne de
//! commande.

use hean_lib::network::{exploration, identifiants};

#[test]
#[ignore = "demande un NAS allumé et un mot de passe dans le trousseau"]
fn une_vraie_machine_rend_ses_partages() {
    let hote = std::env::var("HEAN_NAS_HOTE").expect("HEAN_NAS_HOTE");
    let source = std::env::var("HEAN_NAS_SOURCE").expect("HEAN_NAS_SOURCE");
    let utilisateur = std::env::var("HEAN_NAS_USER").unwrap_or_default();
    let mot_de_passe = identifiants::mot_de_passe(&source).expect("mot de passe au trousseau");

    let partages = exploration::ouvrir(hote, utilisateur, mot_de_passe, false)
        .expect("la machine doit répondre et lister ses partages");
    // Pas de `println!`, INV-21 vaut aussi ici : ce que le test a vu part dans le message
    // d'assertion, qui est la seule sortie qu'un test doive produire.
    assert!(
        !partages.is_empty(),
        "une machine qui accepte la connexion expose au moins un partage de disque"
    );

    let premier = partages.first().expect("au moins un partage");
    let racine = exploration::lister(premier, "/").expect("la racine du partage doit se lire");
    assert!(
        !racine.is_empty(),
        "le partage {premier} de cette machine est vide, ce qui n'éprouve rien : \
         en choisir un qui contient de la musique, parmi {partages:?}"
    );
    exploration::fermer();
}
