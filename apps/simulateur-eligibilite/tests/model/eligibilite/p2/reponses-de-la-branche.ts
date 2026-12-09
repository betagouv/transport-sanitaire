import {
  ciblesDe,
  faits,
  posee,
  type Reponses,
  SANS_SITUATION,
} from "./reponses-de-la-permission";

export { ciblesDe, faits, type Reponses };

export const MATERNITE: Reponses = {
  ...SANS_SITUATION,
  "Q2.2.1": ["15_HEBERGEMENT_MATERNITE"],
};

export const EXAMEN: Reponses = {
  ...SANS_SITUATION,
  "Q2.2.1": ["14_EXAMEN_MATERNITE"],
};

export const MATERNITE_ETABLIE: Reponses = {
  ...EXAMEN,
  "Q2.14.eloignement": ["1_PLUS_DE_QUARANTE_CINQ_MINUTES"],
};

export const MATERNITE_PAR_Q221: Reponses = {
  ...MATERNITE,
  "Q2.1": "1_CONSULTATION",
};

export const HTNM: Reponses = {
  ...MATERNITE_PAR_Q221,
  "Q2.2.1": ["5_HTNM"],
};

export const ENTREE: Reponses = {
  ...SANS_SITUATION,
  "Q2.1": "8_HOSPITALISATION",
  "Q2.1.g": "1_ENTREE",
};

export const BRANCARD_20_KM: Reponses = {
  "Q0.1": "1_VERIFIER",
  "Q1.1": "3_AVEC_UN_PROFESSIONNEL",
  "Q1.2": ["8_BRANCARDAGE"],
  "Q1.3": ["7_AUCUNE"],
  "Q2.2.1": ["0_AUCUNE"],
  "Q2.2.1.b": ["0_AUCUN"],
  "Q2.3.1": "1_CINQUANTE_KM_OU_MOINS",
  "Q2.3.2": false,
};

const PAGE = "P2/branche";

type Id = "Q2.3.4" | "Q2.13.depart" | "Q2.14.eloignement" | "Q2.14.motif";

export const posees = (reponses: Reponses) =>
  (
    ["Q2.13.depart", "Q2.14.eloignement", "Q2.14.motif", "Q2.3.4"] as const
  ).filter((id: Id) => posee(PAGE, id, reponses) !== undefined);

export const incoherences = (id: Id, reponses: Reponses) =>
  posee(PAGE, id, reponses)?.inconsistencies ?? [];

export const p2Complete = (reponses: Reponses) =>
  faits(reponses).fait_p2_complete.value;
