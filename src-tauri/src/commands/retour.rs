//! Le retour de bêta : « Give feedback » de la planche `Main`, jusqu'à une issue GitHub.
//!
//! **Il n'y avait rien.** Les deux secrets qui le portent — `NOIR_WORKER_URL` et
//! `NOIR_WORKER_SECRET` — vivaient dans `secrets.rs` depuis le socle, avec un commentaire
//! disant à quoi ils servaient, et aucune ligne ne les lisait. Un bouton sans destinataire,
//! et un testeur sans voix.
//!
//! **Aucun token GitHub dans le binaire.** Le jeton qui ouvre les issues est détenu par un
//! worker Cloudflare ; l'application ne connaît que son adresse et un secret partagé, envoyé
//! en en-tête `X-Noir-Secret`. C'est le montage de V1, et c'est le bon : un `GITHUB_TOKEN`
//! compilé dans un DMG distribué est un jeton public.
//!
//! **La commande est `async`.** Le macro de Tauri range une commande non-`async` en
//! `ExecutionContext::Blocking`, et une commande « sync » n'a aucune garantie de quitter le fil
//! qui porte l'interface. `ureq` est bloquant : posé là, il gèlerait la fenêtre le temps de
//! l'aller-retour réseau. `spawn_blocking` l'envoie sur le pool.

use serde::Deserialize;

use crate::secrets;

/// Combien de temps on attend le worker avant d'abandonner. 15 s : au-delà, quelqu'un qui
/// vient de signaler un bug croit que le bouton ne marche pas, et il recommence.
const DELAI: std::time::Duration = std::time::Duration::from_secs(15);

/// Ce que la modale envoie. Elle ne **descend** que : rien de tout ça ne remonte.
#[derive(Debug, Clone, Deserialize, specta::Type)]
pub struct Retour {
    /// `Bug`, `Feature`, `UX` ou `Other`. Il devient une étiquette d'issue.
    pub genre: String,
    pub titre: String,
    pub description: String,
    /// Facultatif, pour qu'on puisse répondre. Il n'est écrit nulle part ailleurs.
    pub email: Option<String>,
    /// `Blocker`, `High`, `Medium`, `Low` — seulement pour un bug.
    pub severite: Option<String>,
    /// Le bloc de diagnostic que la modale a MONTRÉ à l'utilisateur avant d'envoyer.
    ///
    /// C'est un écart assumé avec la planche, qui propose « Attach recent logs — last ~200 KB ».
    /// heanV2 journalise sur la sortie standard et n'écrit **aucun fichier de journal** : il n'y
    /// a littéralement rien à joindre. Plutôt qu'un interrupteur qui ne fait rien, la modale
    /// montre les quelques lignes qui aident vraiment — version, macOS, sortie audio, format en
    /// cours — et l'utilisateur voit exactement ce qu'il envoie. Un bloc opaque de 200 Ko qu'on
    /// accepte sans le lire est le contraire d'un consentement.
    pub diagnostics: Option<String>,
}

/// Une étiquette d'issue à partir du genre. Liste FERMÉE : une étiquette inconnue, créée par
/// ce que quelqu'un a tapé, remplirait le dépôt de bêta d'étiquettes à usage unique.
fn etiquette(genre: &str) -> &'static str {
    match genre {
        "Bug" => "bug",
        "Feature" => "enhancement",
        "UX" => "ux",
        _ => "question",
    }
}

fn corps(r: &Retour) -> String {
    let mut out = String::new();
    out.push_str(r.description.trim());
    out.push_str("\n\n---\n\n");
    // `trim().is_empty()` et non `is_empty()` : un champ rempli d'espaces est un champ vide
    // pour qui le lit, et « **Severity**:    » est une ligne qui ne dit rien et qu'il faut
    // lire quand même. Le test ci-dessous l'a attrapé.
    if let Some(s) = r.severite.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
        out.push_str(&format!("**Severity**: {s}\n"));
    }
    if let Some(e) = r.email.as_deref().map(str::trim).filter(|e| !e.is_empty()) {
        out.push_str(&format!("**Reply to**: {e}\n"));
    }
    out.push_str(&format!("**Hean**: {}\n", env!("CARGO_PKG_VERSION")));
    if let Some(d) = r.diagnostics.as_deref().map(str::trim).filter(|d| !d.is_empty()) {
        out.push_str("\n```\n");
        out.push_str(d.trim());
        out.push_str("\n```\n");
    }
    out
}

/// Envoie un retour de bêta. Rend `()` : il n'y a rien à rapporter d'une issue créée côté
/// serveur, et renvoyer son numéro demanderait que le worker le relaie.
#[tauri::command]
#[specta::specta]
pub async fn send_feedback(retour: Retour) -> Result<(), String> {
    if retour.titre.trim().is_empty() || retour.description.trim().is_empty() {
        return Err("A summary and a description are both needed.".to_string());
    }

    let (Some(url), Some(secret)) = (secrets::worker_url(), secrets::worker_secret()) else {
        // En développement les secrets sont absents : on le DIT, au lieu d'échouer sur un
        // appel réseau vers rien. C'est le cas de tous les jours pour qui lance `./scripts/dev.sh`.
        return Err(
            "Feedback is not configured in this build — it needs NOIR_WORKER_URL and \
             NOIR_WORKER_SECRET at compile time."
                .to_string(),
        );
    };

    // `serde_json` et non la macro de `ureq` : elle n'existe que derrière une feature que ce
    // crate n'active pas, et `serde_json` est déjà là depuis le socle.
    let charge = serde_json::json!({
        "title": retour.titre.trim(),
        "body": corps(&retour),
        "labels": ["beta", etiquette(&retour.genre)],
    });

    // `/feedback` et non la racine : les deux marchent côté worker, celui-ci est l'alias
    // nommé, et une route nommée se lit dans un journal d'accès.
    let adresse = format!("{}/feedback", url.trim_end_matches('/'));

    tauri::async_runtime::spawn_blocking(move || {
        // ⚠️ `max_redirects(0)` et `https_only(true)` ne sont PAS des précautions de style.
        // Par défaut `ureq` suit jusqu'à dix redirections, et `ureq-proto` ne retire que
        // `Authorization`, `Cookie` et `Content-Length` en chemin : un en-tête maison comme
        // `X-Noir-Secret` SURVIT. Un worker qui répondrait un 302 enverrait donc le secret
        // partagé chez l'hôte du `Location`, en clair si ce `Location` est en `http://`.
        // Une redirection n'est jamais une réponse légitime pour un POST vers un endpoint
        // nommé ; et `https_only` transforme un `NOIR_WORKER_URL` mal réglé en erreur plutôt
        // qu'en envoi en clair.
        let agent = ureq::Agent::config_builder()
            .timeout_global(Some(DELAI))
            .max_redirects(0)
            .https_only(true)
            .build()
            .new_agent();
        match agent
            .post(&adresse)
            .header("X-Noir-Secret", secret)
            .header("Content-Type", "application/json")
            .send_json(&charge)
        {
            Ok(_) => Ok(()),
            // ⚠️ Le message rendu ne porte NI l'adresse NI le secret : il traverse l'IPC et
            // finirait dans les outils de développement de la WebView, puis dans une capture
            // d'écran. Le statut suffit à distinguer « refusé » de « injoignable ».
            Err(ureq::Error::StatusCode(code)) => Err(format!(
                "The feedback service refused this report (HTTP {code}). Trying again later \
                 usually works; if it keeps failing, the build's feedback secret is stale."
            )),
            Err(_) => Err(
                "Could not reach the feedback service. Check this Mac's internet connection."
                    .to_string(),
            ),
        }
    })
    .await
    .map_err(|_| "The feedback request was interrupted.".to_string())?
}

#[cfg(test)]
mod tests {
    use super::{corps, etiquette, Retour};

    fn vide() -> Retour {
        Retour {
            genre: "Bug".to_string(),
            titre: "t".to_string(),
            description: "d".to_string(),
            email: None,
            severite: None,
            diagnostics: None,
        }
    }

    #[test]
    fn un_genre_inconnu_ne_cree_pas_detiquette() {
        assert_eq!(etiquette("Bug"), "bug");
        assert_eq!(etiquette("UX"), "ux");
        // Ce que quelqu'un tape ne devient pas une étiquette GitHub.
        assert_eq!(etiquette("<script>"), "question");
    }

    #[test]
    fn le_corps_porte_toujours_la_version() {
        assert!(corps(&vide()).contains(env!("CARGO_PKG_VERSION")));
    }

    #[test]
    fn un_champ_facultatif_vide_najoute_pas_de_ligne() {
        let mut r = vide();
        r.email = Some(String::new());
        r.severite = Some("   ".to_string());
        let c = corps(&r);
        assert!(!c.contains("Reply to"), "{c}");
        // « Severity:    » serait une ligne qui ne dit rien et qu'il faudrait lire quand même.
        assert!(!c.contains("Severity"), "{c}");
    }

    #[test]
    fn les_diagnostics_arrivent_dans_un_bloc_de_code() {
        let mut r = vide();
        r.diagnostics = Some("macOS 15.5\nDAC: Qutest".to_string());
        let c = corps(&r);
        assert!(c.contains("```"), "{c}");
        assert!(c.contains("DAC: Qutest"), "{c}");
    }
}
