//! L'égaliseur : huit bandes, et le défaut de V1 qu'il corrige en passant.
//!
//! Le panneau existait depuis le portage du canevas — huit curseurs, onze préréglages, et un
//! bandeau qui disait honnêtement que la courbe n'atteignait pas le son. C'est ce fichier qui
//! la branche.
//!
//! # ⚠️ Le gain de V1 n'était pas celui qu'il affichait
//!
//! V1 posait ses coefficients avec `Type::PeakingEQ(10f32.powf(gain_db / 20.0))`
//! (`bootstrap/03-architecture/code-reference/rust/eq.rs`), sous le commentaire « le gain_db
//! de biquad::Type::PeakingEQ attend un gain linéaire, pas dB ». La caisse dit l'inverse, et
//! explicitement : « The `LowShelf`, `HighShelf`, and `PeakingEQ` all have a gain value for
//! its field, and represents the gain, **in decibels**, that the filter provides. »
//! (biquad 0.4.2, `coefficients.rs:52` ; l'implémentation calcule bien `10^(dB/40)` à partir
//! du paramètre). V1 passait donc du linéaire là où des décibels étaient attendus :
//!
//! | curseur | ce que V1 passait | ce que le filtre faisait |
//! |---|---|---|
//! | +12 dB | 3,98 | **+3,98 dB** |
//! | 0 dB | 1,0 | +1 dB (et non le bypass) |
//! | −12 dB | 0,25 | **+0,25 dB** |
//!
//! Les boosts arrivaient au tiers de ce qu'ils annonçaient, et **tout le côté coupe
//! remontait au lieu de descendre** : un creux à −12 dB était une bosse. Le bypass à 0 dB
//! sauvait la courbe plate, donc le défaut ne s'entendait que si on touchait un curseur —
//! précisément ce que personne n'a fait assez pour s'en plaindre (la bêta V1 n'a jamais eu
//! d'utilisateur). Ici le gain en dB part tel quel vers `Type::PeakingEQ`.
//!
//! # Ce qui est porté à l'identique
//!
//! Les huit fréquences, la plage ±12 dB, le Q de Butterworth, les filtres qui vivent dans le
//! callback (ils ont une mémoire, donc ils ne se partagent pas), les coefficients recalculés
//! dans le callback quand un gain bouge, et **le bypass d'une bande exactement à 0 dB** —
//! qui n'est pas une optimisation mais le chemin bit-perfect (voir [`super::chain`]).

use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};

use biquad::{Biquad, Coefficients, DirectForm1, ToHertz, Type, Q_BUTTERWORTH_F64};

/// Le nombre de bandes. Donnée de parité avec V1 : huit, pas dix ni cinq.
pub const BANDES: usize = 8;

/// Les fréquences centrales, en Hz. Copiées de `EQ_FREQUENCIES` de V1 — et les mêmes que
/// celles du panneau (`src/lib/ui/panneaux/PanneauEgaliseur.svelte`).
pub const FREQUENCES_HZ: [f32; BANDES] =
    [32.0, 64.0, 250.0, 1000.0, 2000.0, 4000.0, 8000.0, 16000.0];

pub const GAIN_MIN_DB: f32 = -12.0;
pub const GAIN_MAX_DB: f32 = 12.0;

/// Les huit gains, en dB, dans l'ordre de [`FREQUENCES_HZ`].
pub type Gains = [f32; BANDES];

/// La courbe plate : le seul réglage compatible avec le bit-perfect.
pub const PLAT: Gains = [0.0; BANDES];

/// Pleine échelle d'un `i32` (2^31). Les échantillons du moteur sont des `i32` à l'échelle
/// 32 bits (ADR 0007) ; les filtres travaillent entre −1 et 1.
const ECHELLE: f64 = 2_147_483_648.0;

/// L'état de l'égaliseur, tel que le fil de lecture et le callback le partagent.
///
/// Atomique et sans verrou : le callback le lit sur le fil temps réel. Le défaut — `actif`
/// faux, tous les gains à zéro — est la courbe plate, donc le chemin bit-perfect.
#[derive(Debug, Default)]
pub struct EtatEgaliseur {
    actif: AtomicBool,
    /// Les gains en dB, chacun dans les bits d'un `f32`.
    gains: [AtomicU32; BANDES],
}

impl EtatEgaliseur {
    /// Range les gains, bornés à ±12 dB. Une valeur hors plage ne vient pas d'un curseur :
    /// elle vient d'un appel IPC bricolé, et un gain de +90 dB écrêterait tout.
    pub fn definir(&self, actif: bool, gains: Gains) {
        for (case, gain) in self.gains.iter().zip(gains) {
            let borne = if gain.is_finite() {
                gain.clamp(GAIN_MIN_DB, GAIN_MAX_DB)
            } else {
                0.0
            };
            case.store(borne.to_bits(), Ordering::Relaxed);
        }
        // `actif` en dernier : tant qu'il n'est pas posé, le callback ne lit pas les gains,
        // donc il ne peut pas en voir la moitié.
        self.actif.store(actif, Ordering::Release);
    }

    pub fn actif(&self) -> bool {
        self.actif.load(Ordering::Acquire)
    }

    pub fn gains(&self) -> Gains {
        std::array::from_fn(|i| f32::from_bits(self.gains[i].load(Ordering::Relaxed)))
    }

    /// Les gains à appliquer, ou `None` quand il n'y a **rien** à faire : égaliseur éteint,
    /// ou huit bandes exactement à 0 dB.
    ///
    /// Comparaison exacte, pour la raison écrite en tête de [`super::chain`] : une tolérance
    /// ferait prendre le chemin transparent pour une courbe que Thomas a réellement réglée.
    pub fn gains_a_appliquer(&self) -> Option<Gains> {
        if !self.actif() {
            return None;
        }
        let gains = self.gains();
        if gains.iter().all(|g| *g == 0.0) {
            return None;
        }
        Some(gains)
    }

    /// Vrai quand l'égaliseur ne modifie aucun échantillon. **C'est la quatrième condition du
    /// bit-perfect** (`lecteur/publication.rs`).
    pub fn est_plat(&self) -> bool {
        self.gains_a_appliquer().is_none()
    }

    pub fn copier_depuis(&self, autre: &Self) {
        self.definir(autre.actif(), autre.gains());
    }
}

/// Une bande : son filtre par canal, et le gain pour lequel les coefficients ont été calculés.
struct Bande {
    frequence_hz: f32,
    gain_db: f32,
    /// Un filtre par canal — ils ont chacun leur mémoire. V1 en câblait deux (L/R) ; ici le
    /// nombre suit le format, donc un mono ou un 5.1 ne sort pas du cadre.
    filtres: Vec<DirectForm1<f64>>,
}

impl Bande {
    fn nouvelle(frequence_hz: f32, canaux: usize, echantillonnage: f64) -> Self {
        let coeffs = coefficients(frequence_hz, 0.0, echantillonnage);
        Self {
            frequence_hz,
            gain_db: 0.0,
            filtres: (0..canaux).map(|_| DirectForm1::<f64>::new(coeffs)).collect(),
        }
    }

    /// Recalcule les coefficients si le gain a changé. **Appelé sur le fil temps réel** : des
    /// `powf` et des `sin`/`cos`, soit quelques dizaines de nanosecondes, et seulement quand
    /// un curseur bouge. Aucune allocation.
    fn regler(&mut self, gain_db: f32, echantillonnage: f64) {
        if gain_db == self.gain_db {
            return;
        }
        self.gain_db = gain_db;
        let coeffs = coefficients(self.frequence_hz, gain_db, echantillonnage);
        for filtre in self.filtres.iter_mut() {
            filtre.update_coefficients(coeffs);
        }
    }
}

/// Les coefficients d'une cloche. Le gain part **en dB**, ce que `Type::PeakingEQ` attend —
/// voir l'en-tête du module pour ce que V1 en faisait.
fn coefficients(frequence_hz: f32, gain_db: f32, echantillonnage: f64) -> Coefficients<f64> {
    // Une bande au-dessus de Nyquist n'a pas de coefficients : à 32 kHz d'échantillonnage,
    // la bande 16 kHz est pile à la limite. On la rend plate plutôt que de refuser le flux.
    let f0 = f64::from(frequence_hz).min(echantillonnage / 2.0 - 1.0).max(1.0);
    Coefficients::<f64>::from_params(
        Type::PeakingEQ(f64::from(gain_db)),
        echantillonnage.hz(),
        f0.hz(),
        Q_BUTTERWORTH_F64,
    )
    .unwrap_or(Coefficients {
        a1: 0.0,
        a2: 0.0,
        b0: 1.0,
        b1: 0.0,
        b2: 0.0,
    })
}

/// Les huit filtres. **Vivent dans le callback** : ils portent l'état du signal, donc ils ne
/// se partagent ni ne se clonent. Construits à l'ouverture du flux, jamais pendant.
pub struct ProcesseurEq {
    echantillonnage: f64,
    canaux: usize,
    bandes: Vec<Bande>,
}

impl ProcesseurEq {
    pub fn nouveau(frequence: u32, canaux: usize) -> Self {
        let echantillonnage = f64::from(frequence.max(1));
        let canaux = canaux.max(1);
        Self {
            echantillonnage,
            canaux,
            bandes: FREQUENCES_HZ
                .iter()
                .map(|hz| Bande::nouvelle(*hz, canaux, echantillonnage))
                .collect(),
        }
    }

    /// Filtre des trames entrelacées, en place.
    ///
    /// **Fil temps réel : aucune allocation, aucun verrou, aucun log.** Une bande exactement
    /// à 0 dB est sautée, comme en V1 : c'est ce qui fait qu'une courbe plate ne touche à
    /// rien du tout.
    ///
    /// Un boost peut dépasser la pleine échelle ; la valeur est alors bornée. Écrêter est
    /// audible, mais moins qu'un repliement de signe, et l'égaliseur n'est de toute façon
    /// plus le chemin bit-perfect dès qu'une bande bouge.
    pub fn appliquer(&mut self, gains: &Gains, echantillons: &mut [i32]) {
        let echantillonnage = self.echantillonnage;
        for (bande, gain) in self.bandes.iter_mut().zip(gains) {
            bande.regler(*gain, echantillonnage);
        }
        let canaux = self.canaux;
        for (n, e) in echantillons.iter_mut().enumerate() {
            let canal = n % canaux;
            let mut x = f64::from(*e) / ECHELLE;
            for bande in self.bandes.iter_mut() {
                if bande.gain_db != 0.0 {
                    x = bande.filtres[canal].run(x);
                }
            }
            *e = (x * ECHELLE).clamp(f64::from(i32::MIN), f64::from(i32::MAX)).round() as i32;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const FE: f64 = 48_000.0;
    const POINTS: usize = 48_000;

    /// La valeur efficace d'une tranche. Elle ne dépend pas de la phase d'échantillonnage,
    /// contrairement à la plus grande valeur relevée — voir [`gain_mesure_db`].
    fn efficace(t: &[f64]) -> f64 {
        (t.iter().map(|x| x * x).sum::<f64>() / t.len() as f64).sqrt()
    }

    /// Le gain, en dB, qu'un traitement échantillon par échantillon applique à une sinusoïde.
    /// La première moitié du signal est jetée : le temps que le filtre s'établisse.
    fn gain_db_a_travers(frequence_hz: f64, mut traiter: impl FnMut(f64) -> f64) -> f32 {
        let entree: Vec<f64> = (0..POINTS)
            .map(|i| 0.25 * (std::f64::consts::TAU * frequence_hz * i as f64 / FE).sin())
            .collect();
        let sortie: Vec<f64> = entree.iter().map(|x| traiter(*x)).collect();
        let m = POINTS / 2;
        (20.0 * (efficace(&sortie[m..]) / efficace(&entree[m..])).log10()) as f32
    }

    /// Le gain mesuré à une fréquence, en dB, **à travers tout le processeur** — donc en
    /// passant par les `i32` du moteur, ce que [`gain_db_a_travers`] ne fait pas.
    ///
    /// **En valeur efficace et non en crête**, et ce n'était pas le premier choix : à
    /// 8 kHz sur 48 kHz il n'y a que six points par période, donc la plus grande valeur
    /// échantillonnée tombe à 0,866 de l'amplitude réelle — soit −1,25 dB attribués au
    /// filtre alors qu'ils venaient de la règle. La valeur efficace ne dépend pas de la
    /// phase d'échantillonnage.
    fn gain_mesure_db(gains: Gains, frequence_hz: f64) -> f32 {
        let mut eq = ProcesseurEq::nouveau(FE as u32, 1);
        let amplitude = ECHELLE / 4.0;
        let entree: Vec<i32> = (0..POINTS)
            .map(|i| {
                let t = i as f64 / FE;
                (amplitude * (std::f64::consts::TAU * frequence_hz * t).sin()).round() as i32
            })
            .collect();
        let mut sortie = entree.clone();
        eq.appliquer(&gains, &mut sortie);
        let m = POINTS / 2;
        let flotte = |t: &[i32]| -> Vec<f64> { t.iter().map(|e| f64::from(*e)).collect() };
        let avant = efficace(&flotte(&entree[m..]));
        let apres = efficace(&flotte(&sortie[m..]));
        (20.0 * (apres / avant).log10()) as f32
    }

    #[test]
    fn une_courbe_plate_ne_touche_a_rien() {
        // Le chemin bit-perfect : pas « presque inchangé », inchangé.
        let depart = vec![i32::MIN, -1, 0, 1, 1234, i32::MAX];
        let mut e = depart.clone();
        ProcesseurEq::nouveau(44_100, 2).appliquer(&PLAT, &mut e);
        assert_eq!(e, depart);
    }

    #[test]
    fn un_boost_de_six_db_monte_bien_de_six_db() {
        // LE TEST QUI AURAIT ROUGI EN V1 : elle montait de 2 dB.
        let mut gains = PLAT;
        gains[3] = 6.0; // la bande 1 kHz
        let mesure = gain_mesure_db(gains, 1000.0);
        assert!(
            (mesure - 6.0).abs() < 0.5,
            "+6 dB demandés, {mesure:.2} dB mesurés"
        );
    }

    #[test]
    fn une_coupe_de_douze_db_descend() {
        // LE DÉFAUT DE V1 EN UNE ASSERTION : sa coupe à −12 dB était un boost de +0,25 dB.
        let mut gains = PLAT;
        gains[3] = -12.0;
        let mesure = gain_mesure_db(gains, 1000.0);
        assert!(
            (mesure + 12.0).abs() < 1.0,
            "−12 dB demandés, {mesure:.2} dB mesurés"
        );
    }

    #[test]
    fn une_bande_ne_touche_pas_les_autres_frequences() {
        let mut gains = PLAT;
        gains[0] = 12.0; // 32 Hz
        let loin = gain_mesure_db(gains, 8000.0);
        assert!(loin.abs() < 0.5, "8 kHz a bougé de {loin:.2} dB");
    }

    /// **La mesure du défaut de V1, pas son affirmation.** On reconstruit ses coefficients
    /// avec sa formule — gain linéaire passé à `PeakingEQ`, qui attend des décibels — et on
    /// mesure ce que le filtre fait vraiment. Ce test documente du code qui n'est plus dans
    /// le dépôt : il rougirait si quelqu'un « corrigeait » l'en-tête de ce module à l'envers.
    #[test]
    fn la_formule_de_v1_transformait_une_coupe_en_bosse() {
        let a_la_mode_de_v1 = |gain_db: f32| {
            let lineaire = 10.0f32.powf(gain_db / 20.0);
            let coeffs = Coefficients::<f64>::from_params(
                Type::PeakingEQ(f64::from(lineaire)),
                48_000.0f64.hz(),
                1000.0f64.hz(),
                Q_BUTTERWORTH_F64,
            )
            .unwrap();
            let mut filtre = DirectForm1::<f64>::new(coeffs);
            gain_db_a_travers(1000.0, |x| filtre.run(x))
        };
        let coupe = a_la_mode_de_v1(-12.0);
        assert!(
            coupe > 0.0 && (coupe - 0.25).abs() < 0.2,
            "une coupe de 12 dB remontait de {coupe:.2} dB"
        );
        let boost = a_la_mode_de_v1(12.0);
        assert!(
            (boost - 3.98).abs() < 0.3,
            "un boost de 12 dB n'en donnait que {boost:.2}"
        );
    }

    #[test]
    fn letat_par_defaut_est_plat() {
        let etat = EtatEgaliseur::default();
        assert!(etat.est_plat());
        assert_eq!(etat.gains(), PLAT);
        assert!(!etat.actif());
    }

    #[test]
    fn un_egaliseur_eteint_est_plat_meme_avec_une_courbe() {
        let etat = EtatEgaliseur::default();
        etat.definir(false, [3.0; BANDES]);
        assert!(etat.est_plat(), "éteint, donc transparent");
        assert_eq!(etat.gains(), [3.0; BANDES], "la courbe est conservée");
        etat.definir(true, [3.0; BANDES]);
        assert!(!etat.est_plat());
    }

    #[test]
    fn un_egaliseur_actif_a_zero_reste_plat() {
        let etat = EtatEgaliseur::default();
        etat.definir(true, PLAT);
        assert!(etat.est_plat(), "huit bandes à 0 dB ne traitent rien");
    }

    #[test]
    fn un_gain_hors_plage_est_borne() {
        let etat = EtatEgaliseur::default();
        etat.definir(true, [90.0, -90.0, f32::NAN, 0.0, 0.0, 0.0, 0.0, 0.0]);
        let g = etat.gains();
        assert_eq!(g[0], GAIN_MAX_DB);
        assert_eq!(g[1], GAIN_MIN_DB);
        assert_eq!(g[2], 0.0, "un NaN ne devient pas un coefficient");
    }

    #[test]
    fn les_bandes_sont_celles_du_panneau() {
        // Donnée de parité : si cette liste change, le panneau mentirait sur ses étiquettes.
        assert_eq!(
            FREQUENCES_HZ,
            [32.0, 64.0, 250.0, 1000.0, 2000.0, 4000.0, 8000.0, 16000.0]
        );
    }
}
