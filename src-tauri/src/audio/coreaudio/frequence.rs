//! La négociation de fréquence : lire, écrire, vérifier, et choisir un repli.
//!
//! C'est **le** module du bit-perfect, et la règle du produit n'est pas « jamais de
//! rééchantillonnage » : c'est **« bit-perfect quand le DAC sait décoder, et le dire quand
//! il ne sait pas »**. La fréquence du périphérique suit donc celle du fichier quand elle
//! peut, et sinon on replie sur la plus proche au-dessus — ce qui fait rééchantillonner
//! l'AUHAL, ce qui est une altération, et ce qui **s'affiche** (fréquence entrante, fréquence
//! sortante, pas de badge bit-perfect).
//!
//! ⚠️ **Ne pas confondre avec « aucun rééchantillonnage », formule qu'on lit encore dans le
//! skill `hean-invariants`.** Prise au pied de la lettre, elle ferait refuser le repli, donc
//! supprimer une fonction que Thomas veut. Ce qui est interdit, c'est le rééchantillonnage
//! par confort, par optimisation ou par défaut de conception — pas celui qu'impose un
//! périphérique qui ne sait pas faire autrement.
//!
//! Porté de `get_device_sample_rate`, `set_device_sample_rate_internal`,
//! `get_supported_sample_rates` et `find_best_supported_rate` de V1.

use std::time::Duration;

use coreaudio_sys::{
    kAudioDevicePropertyAvailableNominalSampleRates, kAudioDevicePropertyNominalSampleRate,
    AudioObjectID, AudioValueRange,
};

use super::hal;
use crate::audio::error::ErreurAudio;

/// Les fréquences dites « audiophiles ». Reprise telle quelle de `SampleRate::STANDARD_RATES`
/// de V1. C'est elle que le repli consulte (`meilleure_frequence_supportee`), exactement
/// comme V1, et c'est aussi elle que l'écran montre.
pub const FREQUENCES_STANDARD: [u32; 8] = [
    44_100, 48_000, 88_200, 96_000, 176_400, 192_000, 352_800, 384_000,
];

/// Le délai avant la première relecture. 100 ms, la valeur de V1 — mais V1 s'arrêtait là.
const PREMIERE_RELECTURE: Duration = Duration::from_millis(100);

/// L'écart entre deux relectures suivantes : le retard ajouté au démarrage d'une piste.
const PAS_DE_RELECTURE: Duration = Duration::from_millis(20);

/// Au-delà, le périphérique ne prendra pas la fréquence et on se replie.
///
/// Mesuré le 2026-12-22 sur la sortie casque du Mac mini de Thomas, 48 changements : 203 à
/// 241 ms au repos, **jusqu'à 494 ms** quand ils s'enchaînent. Trois fois le pire cas : seul
/// un périphérique qui n'obéit pas paie l'attente entière, et elle a lieu dans le fil de
/// lecture, jamais dans celui de l'écran.
const ATTENTE_MAX: Duration = Duration::from_millis(1_500);

/// La fréquence à laquelle le périphérique tourne en ce moment.
pub fn frequence_du_peripherique(id: AudioObjectID) -> Result<u32, ErreurAudio> {
    let adr = hal::globale(kAudioDevicePropertyNominalSampleRate);
    let hz: f64 = hal::lire(id, &adr, 0.0f64, "lire la fréquence du périphérique")?;
    Ok(hz.round() as u32)
}

/// Les plages de fréquences que le périphérique annonce servir, **brutes**.
///
/// Une plage dont le minimum égale le maximum est une fréquence discrète (le cas usuel) ;
/// une vraie plage existe sur certains périphériques agrégés, qui acceptent tout l'intervalle.
pub fn plages_de_frequences(id: AudioObjectID) -> Result<Vec<AudioValueRange>, ErreurAudio> {
    let adr = hal::globale(kAudioDevicePropertyAvailableNominalSampleRates);
    hal::lire_tableau(id, &adr, "lire les fréquences disponibles")
}

/// Les fréquences **standard** que le périphérique sait servir, triées. C'est la liste que
/// V1 appelait `get_supported_sample_rates`, et c'est celle qu'on montre à l'écran.
pub fn frequences_supportees(id: AudioObjectID) -> Result<Vec<u32>, ErreurAudio> {
    let plages = plages_de_frequences(id)?;
    let mut hz: Vec<u32> = FREQUENCES_STANDARD
        .iter()
        .copied()
        .filter(|&f| dans_les_plages(f, &plages))
        .collect();
    hz.sort_unstable();
    hz.dedup();
    Ok(hz)
}

/// Vrai si `hz` tombe dans une des plages annoncées.
pub fn dans_les_plages(hz: u32, plages: &[AudioValueRange]) -> bool {
    let cible = f64::from(hz);
    plages
        .iter()
        .any(|p| cible >= p.mMinimum && cible <= p.mMaximum)
}

/// La fréquence à demander au périphérique pour jouer une source à `source_hz`.
///
/// Porté **tel quel** de `find_best_supported_rate` (V1, `coreaudio_backend.rs:761`) :
/// correspondance exacte, sinon la plus petite fréquence supportée **supérieure ou égale**,
/// sinon la plus haute disponible. Quand la liste est vide, 44 100 — qui échouera au réglage,
/// et c'est préférable à un choix inventé.
///
/// Rendre autre chose que `source_hz` veut dire que l'AUHAL va rééchantillonner. Ce n'est
/// **pas** un défaut : c'est le repli que Thomas veut, et l'appelant doit l'**afficher**
/// (voir [`super::negociation::Negociation`]).
///
/// ⚠️ La liste reçue est celle des huit fréquences **standard** que le périphérique annonce,
/// pas ses plages brutes — exactement comme V1. Un périphérique qui annoncerait une plage
/// continue 8–96 kHz jouerait donc un MP3 en 32 kHz replié à 44,1 kHz, alors qu'il saurait
/// le servir nativement. C'est le comportement de V1, repris sans le changer : « porter
/// d'abord », et aucun défaut n'a été mesuré ici. Noté comme question ouverte.
pub fn meilleure_frequence_supportee(source_hz: u32, supportees: &[u32]) -> u32 {
    if supportees.is_empty() {
        return 44_100;
    }
    if supportees.contains(&source_hz) {
        return source_hz;
    }
    if let Some(&au_dessus) = supportees.iter().filter(|&&f| f >= source_hz).min() {
        return au_dessus;
    }
    supportees.iter().copied().max().unwrap_or(44_100)
}

/// Relit la fréquence jusqu'à ce qu'elle vaille `hz`, ou jusqu'à [`ATTENTE_MAX`]. Rend la
/// dernière lue et le temps attendu.
///
/// La lecture et l'attente sont des paramètres pour qu'un test puisse jouer un matériel lent :
/// c'est la seule partie de la négociation qui se vérifie sans DAC.
fn attendre_la_frequence(
    hz: u32,
    mut lire: impl FnMut() -> Result<u32, ErreurAudio>,
    mut dormir: impl FnMut(Duration),
) -> Result<(u32, Duration), ErreurAudio> {
    dormir(PREMIERE_RELECTURE);
    let mut attendu = PREMIERE_RELECTURE;
    loop {
        let obtenue = lire()?;
        if obtenue == hz || attendu >= ATTENTE_MAX {
            return Ok((obtenue, attendu));
        }
        dormir(PAS_DE_RELECTURE);
        attendu += PAS_DE_RELECTURE;
    }
}

/// Règle la fréquence du périphérique, **puis la relit** — et rend celle qu'il sert vraiment.
///
/// La relecture n'est pas de la prudence décorative : `AudioObjectSetPropertyData` peut
/// rendre `0` sans que le matériel ait suivi, et la différence entre « réglé » et « demandé »
/// est exactement celle entre bit-perfect et rééchantillonnage silencieux.
///
/// **Et une seule relecture ne suffit pas** : le changement est asynchrone. Relu une fois à
/// 100 ms, un périphérique qui obéit en 200 ms passait pour un DAC incapable — Hean affichait
/// 44,1 kHz pendant que la sortie passait à 96 (journal du 2026-12-22, 16:08:54).
///
/// **Un périphérique qui n'a pas pris l'ordre n'est pas une panne** — décidé par Thomas le
/// 2026-12-05 ([ADR 0024](../../../../docs/adr/0024-un-dac-qui-annonce-faux-se-replie.md)) :
/// annoncer une fréquence puis ne pas la tenir, c'est ne pas en être capable, et un DAC
/// incapable se replie comme les autres. Cette fonction rend donc la fréquence **obtenue**
/// et ne lève plus `FormatRefuse` : le faire rendait le fichier muet alors que le matériel
/// était prêt à le jouer converti.
///
/// L'appelant doit traiter ce retour comme la fréquence de sortie — c'est lui qui l'affiche
/// (voir [`super::negociation::Negociation`]).
pub fn definir_frequence_du_peripherique(
    id: AudioObjectID,
    hz: u32,
) -> Result<u32, ErreurAudio> {
    let adr = hal::globale(kAudioDevicePropertyNominalSampleRate);
    let demande = f64::from(hz);
    hal::ecrire(id, &adr, &demande, "régler la fréquence du périphérique")?;

    let (obtenue, attendu) =
        attendre_la_frequence(hz, || frequence_du_peripherique(id), std::thread::sleep)?;
    let attendu_ms = attendu.as_millis() as u64;
    if obtenue != hz {
        // `warn!` et non `error!` : la lecture continue, convertie, et l'écran le dit. C'est
        // la seule trace qui distingue « le DAC a menti » de « le fichier était en 44,1 ».
        tracing::warn!(
            peripherique = id,
            demandee = hz,
            obtenue,
            attendu_ms,
            "le périphérique n'a pas pris la fréquence demandée : repli sur ce qu'il sert"
        );
    } else {
        tracing::info!(peripherique = id, hz, attendu_ms, "fréquence du périphérique réglée");
    }
    Ok(obtenue)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn plage(min: u32, max: u32) -> AudioValueRange {
        AudioValueRange {
            mMinimum: f64::from(min),
            mMaximum: f64::from(max),
        }
    }

    /// Un périphérique simulé, à 44,1 kHz, qui passe à `cible` après `delai` (`None` : jamais).
    fn negocier(cible: u32, delai: Option<u64>) -> (u32, Duration) {
        let horloge = std::cell::Cell::new(Duration::ZERO);
        attendre_la_frequence(
            cible,
            || {
                let pris = delai.is_some_and(|ms| horloge.get() >= Duration::from_millis(ms));
                Ok(if pris { cible } else { 44_100 })
            },
            |d| horloge.set(horloge.get() + d),
        )
        .expect("la lecture simulée n'échoue pas")
    }

    /// Le défaut du 2026-12-22 : la sortie casque met 200 à 500 ms à changer, et une relecture
    /// unique à 100 ms la déclarait incapable. Les délais sont ceux mesurés sur le matériel.
    #[test]
    fn un_peripherique_lent_nest_pas_un_peripherique_incapable() {
        for hz in [88_200, 96_000] {
            for ms in [205, 241, 494] {
                let (obtenue, attendu) = negocier(hz, Some(ms));
                assert_eq!(obtenue, hz, "{hz} Hz pris après {ms} ms");
                assert!(attendu < Duration::from_millis(ms) + PAS_DE_RELECTURE);
            }
        }
    }

    /// Un périphérique rapide ne paie pas l'attente des lents.
    #[test]
    fn un_peripherique_rapide_ne_fait_pas_attendre() {
        assert_eq!(negocier(96_000, Some(50)), (96_000, PREMIERE_RELECTURE));
    }

    /// Le vrai DAC menteur (ADR 0024) se replie toujours, et en temps borné.
    #[test]
    fn un_peripherique_qui_nobeit_jamais_se_replie_en_temps_borne() {
        assert_eq!(negocier(88_200, None), (44_100, ATTENTE_MAX));
    }

    /// Un périphérique débranché pendant l'attente rend son erreur tout de suite.
    #[test]
    fn une_lecture_qui_echoue_nest_pas_reessayee() {
        let mut lectures = 0;
        let rendu = attendre_la_frequence(
            96_000,
            || {
                lectures += 1;
                Err(ErreurAudio::AucunPeripherique)
            },
            |_| {},
        );
        assert!(rendu.is_err());
        assert_eq!(lectures, 1);
    }

    /// Le cas usuel : un DAC annonce des fréquences discrètes, une plage par fréquence.
    #[test]
    fn des_frequences_discretes_se_reconnaissent_une_par_une() {
        let plages = [plage(44_100, 44_100), plage(48_000, 48_000), plage(96_000, 96_000)];
        for servie in [44_100, 48_000, 96_000] {
            assert!(dans_les_plages(servie, &plages), "{servie} Hz");
        }
        for absente in [22_050, 88_200, 192_000, 384_000] {
            assert!(!dans_les_plages(absente, &plages), "{absente} Hz");
        }
    }

    /// Un périphérique agrégé peut annoncer un intervalle continu. Tout ce qui est dedans
    /// est servi — y compris des fréquences qui ne sont dans aucune liste « standard ».
    #[test]
    fn une_plage_continue_sert_tout_ce_quelle_contient() {
        let plages = [plage(8_000, 96_000)];
        for servie in [8_000, 22_050, 32_000, 44_100, 96_000] {
            assert!(dans_les_plages(servie, &plages), "{servie} Hz");
        }
        assert!(!dans_les_plages(192_000, &plages));
    }

    #[test]
    fn aucune_plage_annoncee_ne_sert_rien() {
        assert!(!dans_les_plages(44_100, &[]));
    }

    /// Le repli, porté tel quel de V1 : exact, sinon au-dessus, sinon le plus haut.
    #[test]
    fn le_repli_prefere_la_frequence_exacte_puis_celle_juste_au_dessus() {
        let dac = [44_100, 48_000, 88_200, 96_000];
        // Exact : aucun rééchantillonnage, c'est le cas bit-perfect.
        assert_eq!(meilleure_frequence_supportee(96_000, &dac), 96_000);
        assert_eq!(meilleure_frequence_supportee(44_100, &dac), 44_100);
        // Au-dessus : un MP3 en 32 kHz monte à 44,1 — la fréquence AUGMENTE.
        assert_eq!(meilleure_frequence_supportee(32_000, &dac), 44_100);
        assert_eq!(meilleure_frequence_supportee(22_050, &dac), 44_100);
        assert_eq!(meilleure_frequence_supportee(64_000, &dac), 88_200);
        // Rien au-dessus : le plus haut disponible, et là la fréquence DESCEND.
        assert_eq!(meilleure_frequence_supportee(192_000, &dac), 96_000);
        assert_eq!(meilleure_frequence_supportee(384_000, &dac), 96_000);
    }

    /// Le cas réel du Mac mini de Thomas, relevé le 2026-11-26 : ses haut-parleurs
    /// plafonnent à 96 kHz. Un 24/192 s'y joue donc replié, et l'app doit afficher
    /// « 192 kHz / 24 bit → 96 kHz » sans badge bit-perfect.
    #[test]
    fn un_24_192_sur_les_haut_parleurs_du_mac_mini_se_replie_a_96() {
        let haut_parleurs = [44_100, 48_000, 88_200, 96_000];
        assert_eq!(meilleure_frequence_supportee(192_000, &haut_parleurs), 96_000);
    }

    /// **La décision de Thomas du 2026-12-05 : jamais au-dessus de la fréquence du fichier
    /// quand le périphérique sait la servir.** Dans ses mots : « si j'ai un fichier en 96
    /// alors que mon DAC supporte du 192, je veux que le port s'ouvre en 96 ». C'est déjà le
    /// comportement, puisque la correspondance exacte passe avant tout — ce test existe pour
    /// que personne ne l'« améliore » en ouvrant à la plus haute fréquence disponible.
    ///
    /// Le raffinement écarté le même jour, avec sa mesure : descendre en **changeant de
    /// famille** (176,4 → 96 au lieu de 176,4 → 88,2, qui serait un rapport entier) ne
    /// concerne que **4 pistes sur 3 421** dans la bibliothèque de Thomas — relevé dans
    /// `docs/MESURES-V1.md` §1bis. Et aucune piste n'est sous 44,1 kHz, donc le repli vers le
    /// haut testé juste au-dessus est théorique sur ce matériel.
    #[test]
    fn un_dac_qui_depasse_le_fichier_souvre_a_la_frequence_du_fichier() {
        let dac = [44_100, 48_000, 88_200, 96_000, 176_400, 192_000];
        assert_eq!(meilleure_frequence_supportee(96_000, &dac), 96_000);
        assert_eq!(meilleure_frequence_supportee(88_200, &dac), 88_200);
        assert_eq!(meilleure_frequence_supportee(44_100, &dac), 44_100);
        // Et l'inverse ne bouge pas : au-dessus du plafond du matériel, on descend.
        let plafonne = [44_100, 48_000, 88_200, 96_000];
        assert_eq!(meilleure_frequence_supportee(352_800, &plafonne), 96_000);
    }

    /// Liste vide : 44 100, qui échouera au réglage. Un choix inventé qui « marche » serait
    /// pire — il jouerait à une fréquence que personne n'a vérifiée.
    #[test]
    fn sans_aucune_frequence_annoncee_le_repli_est_44_100() {
        assert_eq!(meilleure_frequence_supportee(192_000, &[]), 44_100);
    }
}
