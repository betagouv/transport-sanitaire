// Le catalogue des seeds : les situations de référence du simulateur.
//
// Les tests le rejouent et l'écran des seeds l'affiche. Dix seeds, une par
// issue de R2, faites de réponses complètes jusqu'à la fin de P2, deux pour la
// demande d'accord préalable en avion ou en bateau de ligne régulière, une pour
// l'Engagement maternité, qui mène à Q3.8, une pour le mineur en soins
// prolongés, qui coche l'ALD non exonérante, une pour l'orientation d'un retour
// pénitentiaire, qui n'a pas d'issue, et une par cadre du séjour en cours,
// établissement ou HAD (TS1014-B01). Une dernière s'arrête sur un conflit de
// lieux certain, avant R2. Deux autres répondent à la finalité de soins
// d'un autre motif à plus de 150 km, Oui puis Non (TS1018-01). Une rejoue la
// recette du 19 novembre 2026 : la permission d'un adulte dont l'établissement
// ne confirme pas la facturation. Elles suivent les dix traces de l'oracle
// de la v10.1.0 : le patient est accompagné d'un professionnel (Q1.1) et ses
// critères sont ceux de la trace, 1 et 5 pour les quatre premières et
// l'étranger, 1 pour les autres. Les cibles attendues sont
// celles des règles.
//
// Une seule trace ne se rejoue pas telle quelle : l'oracle donne à la caisse
// une ALD dont la base juridique est inconnue, et nos questions ne la posent
// pas (`oracle-par-reponses.test.ts`). La seed de la caisse prend un transfert
// que le Centre 15 a demandé, autre raison d'envoyer le patient à la caisse.

import type { Seed } from "../../socle/index.ts";
import type { Cibles } from "./cibles/noms.constants.ts";
import type { Questions } from "./questions/reponses.types.ts";

const TRAJET_COURT = {
  "Q2.3.1": "1_CINQUANTE_KM_OU_MOINS",
  "Q2.3.2": false,
} as const;

// Le patient de l'oracle : un professionnel l'aide, il est TAP (critères 1 et 5).
const TAP_1_5 = {
  "Q0.1": "1_VERIFIER",
  "Q1.1": "3_AVEC_UN_PROFESSIONNEL",
  "Q1.2": ["1_PAS_AUTONOME", "5_RISQUE_DE_MALAISE"],
} as const;

// Le même, avec le seul critère 1.
const TAP_1 = { ...TAP_1_5, "Q1.2": ["1_PAS_AUTONOME"] } as const;

// Une séance d'hémodialyse en centre : la séance motive le transport, et P1
// prouve le motif, donc Q2.1 ne se pose pas.
const DIALYSE = {
  ...TAP_1_5,
  "Q1.3": ["5_DIALYSE", "6_PARTAGE_INCOMPATIBLE"],
  "Q1.3.a": "1_OUI",
  "Q2.2.1": ["0_AUCUNE"],
  "Q2.2.1.b": ["0_AUCUN"],
  ...TRAJET_COURT,
} as const;

// Plus de 150 km, sans série : la demande d'accord préalable, avec ou sans urgence.
const DIALYSE_LONGUE = {
  ...DIALYSE,
  "Q2.3.1": "3_PLUS_DE_CENT_CINQUANTE_KM",
  "Q2.3.3": "2_NON",
} as const;

// La même dialyse, sur un trajet court dont une partie se fait en avion ou en
// bateau de ligne régulière : l'accord préalable. Sans partie terrestre
// (Q2.3.2.terrestre), le trajet n'est que la ligne régulière.
const DIALYSE_EN_LIGNE_REGULIERE = {
  ...DIALYSE,
  "Q2.3.2": true,
  "Q2.3.2.terrestre": "2_NON",
} as const;

// Une permission ne se dit qu'en Q2.2.1.a, pendant un séjour en
// établissement : Q2.1 n'y a que l'autre motif.
const EN_PERMISSION = {
  "Q1.3": ["7_AUCUNE"],
  "Q2.1": "14_AUTRE",
  "Q2.2.1": ["1_HOSPITALISATION"],
  "Q2.2.1.b": ["0_AUCUN"],
  "Q2.2.1.cadre": "1_ETABLISSEMENT",
  "Q2.2.1.a": "1_OUI",
} as const;

// Un mineur de moins de 16 ans, en permission autorisée, la première.
const PERMISSION_DU_MINEUR = {
  ...TAP_1_5,
  ...EN_PERMISSION,
  ...TRAJET_COURT,
  "Q2.7": "1_MOINS_DE_SEIZE_ANS",
  "Q2.8.1": "2026-10-01",
  "Q2.8.2": "2026-10-14",
  "Q2.8.3": "2026-10-15",
  "Q2.8.duree_48h": "1_OUI",
  "Q2.8.4": "1_OUI",
  "Q2.8.5": "2_NON",
} as const;

// Un transfert entre établissements, depuis les urgences : aucun séjour.
const TRANSFERT = {
  ...TAP_1,
  "Q1.3": ["7_AUCUNE"],
  "Q2.1": "9_TRANSFERT",
  "Q2.2.1": ["0_AUCUNE"],
  "Q2.2.1.b": ["0_AUCUN"],
  ...TRAJET_COURT,
  "Q2.5": "1_TRANSFERT",
} as const;

// Un déplacement dont la nature est le motif, sans soin : Q1.3 n'a rien à dire.
const SANS_SOIN = {
  ...TAP_1,
  "Q1.3": ["7_AUCUNE"],
  "Q2.2.1": ["0_AUCUNE"],
  "Q2.2.1.b": ["0_AUCUN"],
  ...TRAJET_COURT,
} as const;

// Un autre motif à plus de 150 km, sans série : rien ne prouve un soin, la
// finalité se demande (TS1018-01).
const LOIN_POUR_UN_AUTRE_MOTIF = {
  ...SANS_SOIN,
  "Q2.1": "14_AUTRE",
  "Q2.3.1": "3_PLUS_DE_CENT_CINQUANTE_KM",
  "Q2.3.3": "2_NON",
} as const;

const DOCUMENTS = {
  cible_financeur: "ASSURANCE_MALADIE",
  cible_mode_id: "TAP",
} as const;

export const SEEDS: readonly Seed<Questions, Cibles>[] = [
  {
    id: "issue-pmt",
    label: "Résultat : prescription médicale de transport, pour une dialyse",
    description:
      "Ouvre le résultat d'un patient TAP (critères 1 et 5) qui se rend à une séance d'hémodialyse. L'issue est la prescription médicale de transport (Cerfa S3138g).",
    answers: DIALYSE,
    expected: {
      cible_issue_id: "ISSUE_PMT",
      cible_support_id: "S3138g",
      ...DOCUMENTS,
    },
  },
  {
    id: "issue-dap-sans-urgence",
    label: "Résultat : accord préalable, sans urgence attestée",
    description:
      "Ouvre le résultat d'une dialyse à plus de 150 km, sans urgence attestée en Q2.3.4. L'issue est la demande d'accord préalable (Cerfa S3139h).",
    answers: { ...DIALYSE_LONGUE, "Q2.3.4": "2_NON" },
    expected: {
      cible_issue_id: "ISSUE_DAP_SANS_URGENCE",
      cible_support_id: "S3139h",
      ...DOCUMENTS,
    },
  },
  {
    id: "issue-dap-urgence-attestee",
    label: "Résultat : accord préalable, urgence attestée",
    description:
      "Ouvre le résultat d'une dialyse à plus de 150 km, avec une urgence attestée en Q2.3.4. L'issue est la demande d'accord préalable (Cerfa S3139h), avec son rappel d'urgence.",
    answers: { ...DIALYSE_LONGUE, "Q2.3.4": "1_OUI" },
    expected: {
      cible_issue_id: "ISSUE_DAP_URGENCE_ATTESTEE",
      cible_support_id: "S3139h",
      ...DOCUMENTS,
    },
  },
  {
    id: "issue-dap-avion-ou-bateau",
    label: "Résultat : accord préalable, en avion ou bateau de ligne régulière",
    description:
      "Ouvre le résultat d'une dialyse dont une partie du trajet se fait en avion ou en bateau de ligne régulière (Q2.3.2), sans partie terrestre (Q2.3.2.terrestre), sans urgence attestée. La fiche prend les titres de la ligne régulière, la dit en texte comme mode de transport, et n'a ni carte, ni étape, ni badge.",
    answers: { ...DIALYSE_EN_LIGNE_REGULIERE, "Q2.3.4": "2_NON" },
    expected: {
      cible_issue_id: "ISSUE_DAP_SANS_URGENCE",
      cible_support_id: "S3139h",
      ...DOCUMENTS,
    },
  },
  {
    id: "issue-dap-trajet-mixte",
    label:
      "Résultat : accord préalable, en avion ou bateau de ligne régulière avec une partie terrestre",
    description:
      "Ouvre le résultat d'une dialyse dont une partie du trajet se fait en avion ou en bateau de ligne régulière (Q2.3.2), avec une partie terrestre (Q2.3.2.terrestre), sans urgence attestée. La fiche prend les titres de la ligne régulière, sans carte ; elle dit en texte la partie terrestre en TAP non partagé, puis ses étapes à part, sans badge (R01).",
    answers: {
      ...DIALYSE_EN_LIGNE_REGULIERE,
      "Q2.3.2.terrestre": "1_OUI",
      "Q2.3.4": "2_NON",
    },
    expected: {
      cible_issue_id: "ISSUE_DAP_SANS_URGENCE",
      cible_support_id: "S3139h",
      ...DOCUMENTS,
    },
  },
  {
    id: "issue-dap-avion-ou-bateau-urgence-attestee",
    label:
      "Résultat : accord préalable, en avion ou bateau de ligne régulière, urgence attestée",
    description:
      "Ouvre le résultat d'une dialyse dont une partie du trajet se fait en avion ou en bateau de ligne régulière (Q2.3.2), sans partie terrestre (Q2.3.2.terrestre), avec une urgence attestée en Q2.3.4. La fiche prend les titres de la ligne régulière dans l'urgence, la dit en texte comme mode de transport, et n'a ni carte, ni étape, ni badge.",
    answers: { ...DIALYSE_EN_LIGNE_REGULIERE, "Q2.3.4": "1_OUI" },
    expected: {
      cible_issue_id: "ISSUE_DAP_URGENCE_ATTESTEE",
      cible_support_id: "S3139h",
      ...DOCUMENTS,
    },
  },
  {
    id: "issue-s3141",
    label: "Résultat : permission d'un mineur, formulaire S3141",
    description:
      "Ouvre le résultat d'un mineur de moins de 16 ans en permission autorisée (Q2.7, Q2.8), la première. Q2.8.5 dit une permission unique. L'issue est le formulaire S3141.",
    answers: PERMISSION_DU_MINEUR,
    expected: {
      cible_issue_id: "ISSUE_S3141",
      cible_support_id: "S3141",
      ...DOCUMENTS,
    },
  },
  {
    id: "issue-non-eligible",
    label: "Résultat : aucun motif de transport, pour une consultation",
    description:
      "Ouvre le résultat d'un patient TAP qui se rend à une consultation (Q2.1 option 1). Aucun motif ne prend le transport en charge : l'issue est « non éligible ».",
    answers: { ...SANS_SOIN, "Q2.1": "1_CONSULTATION" },
    expected: {
      cible_issue_id: "ISSUE_NON_ELIGIBLE",
      cible_support_id: "AUCUN",
      cible_financeur: "NON_CONCLU",
      cible_mode_id: "TAP",
    },
  },
  {
    id: "finalite-longue-distance-oui",
    label: "Résultat : accord préalable, pour un autre motif à plus de 150 km",
    description:
      "Ouvre le résultat d'un autre motif (Q2.1) à plus de 150 km, sans série. Aucune réponse ne prouve un soin : Q2.3.1.finalite se pose après la série, et Oui ouvre l'accord préalable, puis l'urgence, ici Non (TS1018-01).",
    answers: {
      ...LOIN_POUR_UN_AUTRE_MOTIF,
      "Q2.3.1.finalite": "1_OUI",
      "Q2.3.4": "2_NON",
    },
    expected: {
      cible_issue_id: "ISSUE_DAP_SANS_URGENCE",
      cible_support_id: "S3139h",
      ...DOCUMENTS,
    },
  },
  {
    id: "finalite-longue-distance-non",
    label:
      "Résultat : aucun motif de transport, pour un autre motif à plus de 150 km",
    description:
      "Ouvre le résultat d'un autre motif (Q2.1) à plus de 150 km, sans série. Q2.3.1.finalite dit Non : la distance seule n'ouvre pas l'accord préalable, l'issue est « non éligible » (TS1018-01).",
    answers: { ...LOIN_POUR_UN_AUTRE_MOTIF, "Q2.3.1.finalite": "2_NON" },
    expected: {
      cible_issue_id: "ISSUE_NON_ELIGIBLE",
      cible_support_id: "AUCUN",
      cible_financeur: "NON_CONCLU",
      cible_mode_id: "TAP",
    },
  },
  {
    id: "issue-caisse",
    label: "Résultat : la caisse tranche, transfert demandé par le Centre 15",
    description:
      "Ouvre le résultat d'un transfert entre établissements définitif que le Centre 15 a demandé (Q2.6). La caisse tranche : l'issue renvoie le prescripteur vers elle.",
    answers: {
      ...TRANSFERT,
      "Q2.6.a": "1_DEFINITIF",
      "Q2.6": ["3_CENTRE_QUINZE"],
    },
    expected: {
      cible_issue_id: "ISSUE_CAISSE",
      cible_support_id: "AUCUN",
      cible_financeur: "NON_CONCLU",
      cible_mode_id: "TAP",
    },
  },
  {
    id: "issue-etablissement",
    label: "Résultat : l'établissement finance un transfert provisoire",
    description:
      "Ouvre le résultat d'un transfert entre établissements provisoire (Q2.5, Q2.6.a), sans exception de l'article 80 (Q2.6 option 11). L'établissement est le financeur.",
    answers: { ...TRANSFERT, "Q2.6.a": "2_PROVISOIRE", "Q2.6": ["11_AUCUNE"] },
    expected: {
      cible_issue_id: "ISSUE_ETABLISSEMENT",
      cible_support_id: "AUCUN",
      cible_financeur: "ETABLISSEMENT",
      cible_mode_id: "TAP",
    },
  },
  {
    id: "issue-permission-patient",
    label: "Résultat : permission d'un adulte, à sa charge",
    description:
      "Ouvre le résultat d'un adulte en permission, dont le transport est demandé par écrit par lui (Q2.7 option 4), conditions de facturation vérifiées (Q2.7.a). Le patient finance.",
    answers: {
      ...TAP_1,
      ...EN_PERMISSION,
      ...TRAJET_COURT,
      "Q2.7": "4_ADULTE_A_SA_CHARGE",
      "Q2.7.a": "1_OUI",
    },
    expected: {
      cible_issue_id: "ISSUE_PERMISSION_PATIENT",
      cible_support_id: "AUCUN",
      cible_financeur: "PATIENT",
      cible_mode_id: "TAP",
    },
  },
  {
    id: "permission-non-confirmee",
    label: "Résultat : permission d'un adulte, facturation non confirmée",
    description:
      "Ouvre le résultat d'un adulte seul, en véhicule personnel, qui se rend à une consultation pendant une permission demandée par écrit par lui (Q2.7 option 4), sans que l'établissement confirme la facturation (Q2.7.a = Non). Le cadre financier reste inconnu : la caisse le précise, sans PMT ni financeur (recette du 19 novembre 2026).",
    answers: {
      "Q0.1": "1_VERIFIER",
      "Q1.1": "1_SEUL",
      "Q1.4": "1_VEHICULE_PERSONNEL",
      ...EN_PERMISSION,
      "Q2.1": "1_CONSULTATION",
      ...TRAJET_COURT,
      "Q2.7": "4_ADULTE_A_SA_CHARGE",
      "Q2.7.a": "2_NON",
    },
    expected: {
      cible_issue_id: "ISSUE_CAISSE",
      cible_support_id: "AUCUN",
      cible_financeur: "NON_CONCLU",
      cible_mode_id: "VEHICULE_PERSONNEL",
    },
  },
  {
    id: "issue-convocation",
    label: "Résultat : convocation au contrôle médical",
    description:
      "Ouvre le résultat d'un patient convoqué au contrôle médical de l'Assurance Maladie (Q2.2.1.b option 13, Q2.10 option 1). L'Assurance Maladie finance, sans document à remplir.",
    answers: {
      ...SANS_SOIN,
      "Q2.1": "14_AUTRE",
      "Q2.2.1.b": ["13_CONVOCATION"],
      "Q2.10": "1_CONTROLE_MEDICAL",
    },
    expected: {
      cible_issue_id: "ISSUE_CONVOCATION",
      cible_support_id: "AUCUN",
      cible_financeur: "ASSURANCE_MALADIE",
      cible_mode_id: "TAP",
    },
  },
  {
    id: "issue-dap-etranger-a-examiner",
    label: "Résultat : transport à l'étranger, demande d'examen",
    description:
      "Ouvre le résultat d'une série de dialyses à plus de 50 km dont le départ est à l'étranger (Q2.2.1, Q2.2.5). La série demande l'accord préalable : la caisse examine la demande (Cerfa S3139h), le financeur n'est pas conclu.",
    answers: {
      ...DIALYSE,
      "Q2.3.1": "2_PLUS_DE_CINQUANTE_KM",
      "Q2.3.3": "1_OUI",
      "Q2.3.4": "2_NON",
      "Q2.2.1": ["2_ETRANGER"],
      "Q2.2.1.b": ["0_AUCUN"],
      "Q2.2.5": ["1_DEPART"],
    },
    expected: {
      cible_issue_id: "ISSUE_DAP_ETRANGER_A_EXAMINER",
      cible_support_id: "S3139h",
      cible_financeur: "NON_CONCLU",
      cible_mode_id: "TAP",
    },
  },
  {
    id: "issue-caisse-etranger",
    label: "Résultat : transport à l'étranger, circuit à confirmer",
    description:
      "Ouvre le résultat d'une dialyse proche dont le départ est à l'étranger (Q2.2.1, Q2.2.5). Aucun motif de demande d'accord préalable n'est établi : la caisse confirme le circuit, sans document (R31, v10.2.1).",
    answers: {
      ...DIALYSE,
      "Q2.2.1": ["2_ETRANGER"],
      "Q2.2.1.b": ["0_AUCUN"],
      "Q2.2.5": ["1_DEPART"],
    },
    expected: {
      cible_issue_id: "ISSUE_CAISSE",
      cible_support_id: "AUCUN",
      cible_financeur: "NON_CONCLU",
      cible_mode_id: "TAP",
    },
  },
  {
    id: "dap-engagement-maternite",
    label: "Résultat : accord préalable, Engagement maternité",
    description:
      "Ouvre le résultat d'une patiente qui se rend seule à l'examen obligatoire du 8ᵉ mois, à plus de 45 minutes de la maternité (Q2.2.1, Q2.14). L'issue est la demande d'accord préalable (Cerfa S3139h), motif Engagement maternité ; P3 finit par Q3.8.",
    answers: {
      "Q0.1": "1_VERIFIER",
      "Q1.1": "1_SEUL",
      "Q1.3": ["7_AUCUNE"],
      "Q1.4": "1_VEHICULE_PERSONNEL",
      "Q2.1": "14_AUTRE",
      "Q2.2.1": ["14_EXAMEN_MATERNITE"],
      "Q2.2.1.b": ["0_AUCUN"],
      ...TRAJET_COURT,
      "Q2.14.eloignement": ["1_PLUS_DE_QUARANTE_CINQ_MINUTES"],
      "Q2.3.4": "2_NON",
    },
    expected: {
      cible_issue_id: "ISSUE_DAP_SANS_URGENCE",
      cible_support_id: "S3139h",
      cible_dap_motif_engagement_maternite: true,
    },
  },
  {
    id: "pmt-mineur-soins-continus",
    label: "Résultat : prescription médicale de transport, pour un mineur",
    description:
      "Ouvre le résultat d'un mineur en soins prolongés, sans ALD à 100 %, qui se rend à une séance d'hémodialyse (cas 8 de Q1.3). L'issue est la PMT (Cerfa S3138g) ; P3 faite, elle coche « ALD non exonérante » et porte la mention du mineur sur le volet médical.",
    answers: {
      ...DIALYSE,
      "Q1.3": [
        "5_DIALYSE",
        "6_PARTAGE_INCOMPATIBLE",
        "8_MINEUR_SOINS_CONTINUS",
      ],
    },
    expected: {
      cible_issue_id: "ISSUE_PMT",
      cible_support_id: "S3138g",
      cible_mineur_ald_non_exonerante_reconnue: true,
    },
  },
  {
    id: "orientation-penitentiaire",
    label: "Résultat : retour vers la prison, sans indication médicale",
    description:
      "Ouvre le résultat d'un patient qui rentre seul en prison après une consultation, sans indication médicale de transport (Q2.2.1.indication). Le déplacement relève de l'administration pénitentiaire : aucune issue, aucun document.",
    answers: {
      "Q0.1": "1_VERIFIER",
      "Q1.1": "1_SEUL",
      "Q1.3": ["7_AUCUNE"],
      "Q1.4": "1_VEHICULE_PERSONNEL",
      "Q2.1": "1_CONSULTATION",
      "Q2.2.1": ["10_RETOUR_PENITENTIAIRE"],
      "Q2.2.1.indication": "2_NON",
    },
    // Sans objet depuis la v10.2.3 : la convocation, jamais évoquée, suspend la
    // décision (`cible_convocation_a_preciser`).
    expected: { cible_issue_id: null },
  },
  {
    id: "sejour-en-etablissement",
    label: "Résultat : permission de sortie d'un patient hospitalisé",
    description:
      "Ouvre le résultat d'un patient en séjour dans un établissement de santé (Q2.2.1.cadre), dont le trajet est une permission de sortie autorisée d'un adulte. Elle relève de l'article 80 : sans exception (Q2.6), l'établissement prend le transport en charge.",
    answers: {
      "Q0.1": "1_VERIFIER",
      "Q1.1": "3_AVEC_UN_PROFESSIONNEL",
      "Q1.2": ["8_BRANCARDAGE"],
      "Q1.3": ["7_AUCUNE"],
      "Q2.2.1": ["1_HOSPITALISATION"],
      "Q2.2.1.b": ["0_AUCUN"],
      "Q2.2.1.cadre": "1_ETABLISSEMENT",
      "Q2.2.1.a": "1_OUI",
      ...TRAJET_COURT,
      "Q2.7": "3_ADULTE_AUTORISEE",
      "Q2.6": ["11_AUCUNE"],
    },
    expected: {
      cible_issue_id: "ISSUE_ETABLISSEMENT",
      cible_support_id: "AUCUN",
      cible_financeur: "ETABLISSEMENT",
      cible_mode_id: "AMBULANCE",
    },
  },
  {
    id: "sejour-en-had",
    label:
      "Résultat : transport d'un patient en HAD, à la charge de l'établissement",
    description:
      "Ouvre le résultat d'un patient en Hospitalisation à Domicile (Q2.2.1.cadre). La HAD n'ouvre aucune permission : ni Q2.2.1.a, ni Q2.7, ni Q2.8 ne se posent. Q2.6 qualifie l'article 80, sans exception ici.",
    answers: {
      "Q0.1": "1_VERIFIER",
      "Q1.1": "3_AVEC_UN_PROFESSIONNEL",
      "Q1.2": ["8_BRANCARDAGE"],
      "Q1.3": ["7_AUCUNE"],
      "Q2.2.1": ["1_HOSPITALISATION"],
      "Q2.2.1.b": ["0_AUCUN"],
      "Q2.2.1.cadre": "2_HAD",
      ...TRAJET_COURT,
      "Q2.6": ["11_AUCUNE"],
    },
    expected: {
      cible_issue_id: "ISSUE_ETABLISSEMENT",
      cible_support_id: "AUCUN",
      cible_financeur: "ETABLISSEMENT",
      cible_mode_id: "AMBULANCE",
    },
  },
  {
    id: "conflit-de-lieux-certain",
    label: "Situations particulières : lieux incompatibles",
    description:
      "S'arrête sur les situations particulières d'une dialyse en centre que Q2.2.1.a dit aussi permission de sortie. Aucun sens du trajet ne concilie les deux lieux : l'alerte bloque Suivant avant R2.",
    answers: {
      "Q0.1": "1_VERIFIER",
      "Q1.1": "1_SEUL",
      "Q1.3": ["5_DIALYSE"],
      "Q1.3.a": "2_AUTRE_DIALYSE",
      "Q1.4": "1_VEHICULE_PERSONNEL",
      "Q2.1": "1_CONSULTATION",
      "Q2.2.1": ["1_HOSPITALISATION"],
      "Q2.2.1.cadre": "1_ETABLISSEMENT",
      "Q2.2.1.a": "1_OUI",
    },
    expected: {},
  },
];
