import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

const SITUATIONS = given.question("Q2.2.1").answer();
const UN_HTNM = SITUATIONS.checked("5_HTNM");
const DEPLACEMENT = given.question("Q2.14.trajet").answer();
const UNE_MATERNITE = SITUATIONS.checked("14_EXAMEN_MATERNITE").or(
  SITUATIONS.checked("15_HEBERGEMENT_MATERNITE"),
);

export const htnmHorsMaternite = unFait("fait_htnm_hors_maternite")
  .nonSi(
    DEPLACEMENT.is("1_ENGAGEMENT_MATERNITE"),
    "Le déplacement évalué est celui de l'Engagement maternité.",
  )
  .ouiSi(
    UN_HTNM.and(
      UNE_MATERNITE.not().or(DEPLACEMENT.is("2_HTNM_HORS_MATERNITE")),
    ),
  )
  .inconnuSi(UN_HTNM, "Le déplacement évalué reste à préciser.")
  .nonSi(
    SITUATIONS.isValidated().and(UN_HTNM.not()),
    "Ni HTNM retenu ni en attente dans Q2.2.1.",
  )
  .sinon(PAS_ENCORE_ETABLI);
