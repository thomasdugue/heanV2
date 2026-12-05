// Les phrases qui annoncent une DURÉE MESURÉE, écrites une seule fois.
//
// INV-28 : un chiffre annoncé porte son origine sur la même ligne. La conséquence pratique,
// c'est qu'un tel chiffre ne se recopie pas — recopié, il vieillit dans un seul des deux
// endroits, et c'est l'autre qu'on lit. Celui-ci est affiché à deux endroits depuis que le
// premier lancement indexe lui aussi une source réseau : les réglages réseau, et l'étape 2 du
// parcours.

/** Ce qu'un scan SMB coûte, et d'où on le sait. */
export const ATTENTE_SMB =
  'Reading tags over SMB takes a while — about 40 minutes for 3 000 tracks. You can keep using Hean while it runs.'; // 36 min mesurées le 2026-11-25 sur 3 116 pistes (ADR 0016 §3)
