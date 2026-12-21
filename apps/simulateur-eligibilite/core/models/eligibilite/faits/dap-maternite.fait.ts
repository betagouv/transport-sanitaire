import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

const ELOIGNEMENT = given.question("Q2.14.eloignement").answer();
const MOTIF_DE_LA_DAP = given.question("Q2.14.motif").answer();
const SITUATIONS = given.question("Q2.2.1").answer();
const EXAMEN = SITUATIONS.checked("14_EXAMEN_MATERNITE");
const HEBERGEMENT = SITUATIONS.checked("15_HEBERGEMENT_MATERNITE");
const SANS_MATERNITE = SITUATIONS.isValidated()
  .and(EXAMEN.not())
  .and(HEBERGEMENT.not());

export const dapMaternite = unFait("fait_dap_maternite")
  .nonSi(
    given.question("Q2.14.trajet").answer().is("2_HTNM_HORS_MATERNITE"),
    "Le déplacement évalué est celui du HTNM.",
  )
  .nonSi(ELOIGNEMENT.checked("3_AUCUNE"), "Aucun éloignement éligible.")
  .nonSi(MOTIF_DE_LA_DAP.checked("3_AUCUNE"), "Aucun motif éligible.")
  .ouiSi(ELOIGNEMENT.isPresent().and(MOTIF_DE_LA_DAP.isPresent().or(EXAMEN)))
  .inconnuSi(EXAMEN.or(HEBERGEMENT), "À qualifier dans sa branche.")
  .nonSi(
    SANS_MATERNITE,
    "Ni l'examen ni l'hébergement de maternité n'est coché.",
  )
  .sinon(PAS_ENCORE_ETABLI);
