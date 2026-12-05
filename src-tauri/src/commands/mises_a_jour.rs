//! « Check for updates » : la section Updates de la planche `PanSettings`.
//!
//! **Ce que cette commande fait, et ce qu'elle ne fait pas.** Elle DEMANDE à GitHub la liste
//! des publications du dépôt et rend la plus récente. Elle ne télécharge rien, n'installe
//! rien, ne remplace aucun binaire : V1 avait l'updater de Tauri, qui demande une clé de
//! signature, un `latest.json` publié à chaque version et un tarball fabriqué à la main après
//! la notarisation (quatre étapes manuelles de `BETA_LAUNCH_GUIDE`). heanV2 n'a aucune de ces
//! pièces — version 0.0.0, zéro publication — et un bouton « Install » qui échouerait
//! silencieusement serait exactement la faute qu'on refait le moins volontiers. Ce qu'on
//! montre est donc : il existe une version plus récente, voici son numéro, voici l'adresse de
//! sa page. L'installation revient quand la chaîne de release existe (ADR 0026 ne la couvre
//! pas, et elle touche la zone release, pas celle-ci).
//!
//! **Les prépublications comptent.** `/releases/latest` de GitHub exclut les brouillons ET
//! les prépublications ; or les bêtas de Hean sont publiées en prépublication. Interroger
//! `latest` aurait donc répondu « rien » le jour où une bêta sort, ce qui est pire que ne rien
//! demander. On liste donc les publications, on écarte les brouillons (invisibles du public),
//! et l'interface DIT qu'il s'agit d'une prépublication quand c'en est une.
//!
//! **Aucune donnée ne part.** La requête est un GET anonyme vers l'API publique de GitHub.
//! Pas de jeton (le dépôt est public depuis l'ADR 0019), pas d'identifiant d'installation,
//! pas de numéro de série — rien qui permette de compter ou de suivre qui demande. Le
//! `User-Agent` porte le nom et la version de l'application, que GitHub exige, et rien d'autre.

use std::time::Duration;

use serde::{Deserialize, Serialize};

/// Le temps qu'on accorde à GitHub. 10 s : c'est un geste que l'utilisateur regarde, et
/// au-delà il a déjà conclu que le bouton ne marche pas.
const DELAI: Duration = Duration::from_secs(10);

/// Le dépôt interrogé. En dur, et c'est voulu : une adresse réglable serait une adresse qu'un
/// fichier de préférences modifié peut détourner vers un hôte choisi par quelqu'un d'autre.
const PUBLICATIONS: &str = "https://api.github.com/repos/thomasdugue/heanV2/releases?per_page=10";

/// La publication la plus récente, telle que l'interface la montre.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, specta::Type)]
pub struct Publication {
    /// Le numéro seul, sans son « v » : `0.2.1`. C'est ce que le frontend compare.
    pub version: String,
    /// L'étiquette telle qu'elle est sur GitHub : `v0.2.1`. C'est ce qu'on AFFICHE.
    pub etiquette: String,
    /// La page de la publication, montrée en texte sélectionnable.
    pub page: String,
    /// Vrai pour une bêta. L'interface le dit, au lieu de la présenter comme une version.
    pub prepublication: bool,
    /// La date ISO rendue par GitHub, ou une chaîne vide si elle manque.
    pub publiee_le: String,
}

/// Ce qu'on lit de la réponse de GitHub. Tous les autres champs sont ignorés.
#[derive(Debug, Clone, Deserialize)]
struct Brute {
    tag_name: String,
    html_url: String,
    #[serde(default)]
    draft: bool,
    #[serde(default)]
    prerelease: bool,
    #[serde(default)]
    published_at: Option<String>,
}

/// Retire le `v` de tête d'une étiquette. `v0.2.1` → `0.2.1`, `0.2.1` → `0.2.1`.
fn numero(etiquette: &str) -> String {
    etiquette.strip_prefix('v').unwrap_or(etiquette).to_string()
}

/// La plus récente des publications VISIBLES.
///
/// GitHub rend la liste du plus récent au plus ancien ; on garde donc la première qui n'est pas
/// un brouillon. Un brouillon n'est visible que de qui peut publier : l'annoncer enverrait les
/// gens sur une page en 404.
fn derniere(brutes: Vec<Brute>) -> Option<Publication> {
    brutes.into_iter().find(|b| !b.draft).map(|b| Publication {
        version: numero(&b.tag_name),
        etiquette: b.tag_name,
        page: b.html_url,
        prepublication: b.prerelease,
        publiee_le: b.published_at.unwrap_or_default(),
    })
}

/// Demande à GitHub la publication la plus récente. `None` = le dépôt n'en a aucune.
///
/// `async` pour la même raison que `send_feedback` : le macro de Tauri rangerait une commande
/// non-`async` en `Blocking`, sans garantie de quitter le fil qui porte la fenêtre, et `ureq`
/// est bloquant — posé là, il gèlerait l'interface le temps de l'aller-retour.
#[tauri::command]
#[specta::specta]
pub async fn check_for_update() -> Result<Option<Publication>, String> {
    tauri::async_runtime::spawn_blocking(|| {
        // `https_only` : une adresse en clair n'est pas une réponse légitime ici.
        // `max_redirects(0)` : l'API de GitHub ne redirige pas cette route ; si elle le
        // faisait un jour, c'est que le dépôt a été renommé — un changement de code, pas une
        // condition d'exécution à suivre aveuglément.
        let agent = ureq::Agent::config_builder()
            .timeout_global(Some(DELAI))
            .max_redirects(0)
            .https_only(true)
            .build()
            .new_agent();

        // GitHub REFUSE une requête sans `User-Agent`. Celui-ci ne porte que le nom et la
        // version de l'application : rien sur la machine, rien sur qui l'utilise.
        let reponse = agent
            .get(PUBLICATIONS)
            .header("User-Agent", concat!("hean/", env!("CARGO_PKG_VERSION")))
            .header("Accept", "application/vnd.github+json")
            .call();

        match reponse {
            Ok(mut r) => {
                let brutes: Vec<Brute> = r
                    .body_mut()
                    .read_json()
                    .map_err(|_| "GitHub answered something this version cannot read.".to_string())?;
                Ok(derniere(brutes))
            }
            // 403 et 429 : l'API publique de GitHub laisse 60 requêtes par heure et par
            // adresse. Le dire, plutôt que « échec », évite de chercher une panne qui n'existe pas.
            Err(ureq::Error::StatusCode(403 | 429)) => {
                Err("GitHub is rate-limiting this Mac. Try again in an hour.".to_string())
            }
            Err(ureq::Error::StatusCode(code)) => {
                Err(format!("GitHub answered HTTP {code}."))
            }
            Err(_) => Err("Could not reach GitHub. Check this Mac's internet connection.".to_string()),
        }
    })
    .await
    .map_err(|_| "The update check was interrupted.".to_string())?
}

#[cfg(test)]
mod tests {
    use super::{derniere, numero, Brute};

    fn brute(tag: &str, draft: bool) -> Brute {
        Brute {
            tag_name: tag.to_string(),
            html_url: format!("https://github.com/thomasdugue/heanV2/releases/tag/{tag}"),
            draft,
            prerelease: tag.contains("beta"),
            published_at: Some("2026-12-04T10:00:00Z".to_string()),
        }
    }

    #[test]
    fn le_v_de_tete_ne_part_que_sil_est_la() {
        assert_eq!(numero("v0.2.1"), "0.2.1");
        assert_eq!(numero("0.2.1"), "0.2.1");
        // Pas de retrait aveugle du premier caractère : « 1.0.0 » ne devient pas « .0.0 ».
        assert_eq!(numero("1.0.0"), "1.0.0");
    }

    #[test]
    fn aucune_publication_ne_rend_rien() {
        assert_eq!(derniere(vec![]), None);
    }

    #[test]
    fn un_brouillon_est_ecarte() {
        // Un brouillon n'est visible que de qui peut publier : l'annoncer enverrait sur un 404.
        let p = derniere(vec![brute("v0.3.0", true), brute("v0.2.1", false)]).unwrap();
        assert_eq!(p.etiquette, "v0.2.1");
    }

    #[test]
    fn une_prepublication_est_rendue_et_signalee() {
        let p = derniere(vec![brute("v0.2.0-beta.1", false)]).unwrap();
        assert_eq!(p.version, "0.2.0-beta.1");
        // Rendue, parce que les bêtas de Hean sont publiées ainsi ; signalée, pour qu'elle ne
        // soit pas présentée comme une version stable.
        assert!(p.prepublication);
    }
}
