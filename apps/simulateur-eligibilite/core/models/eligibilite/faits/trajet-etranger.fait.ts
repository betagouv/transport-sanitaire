import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

const EXTREMITES = given.question("Q2.2.5").answer();

export const trajetEtranger = unFait("fait_trajet_etranger")
  .nonSiEcartee(
    given.question("Q2.2.1").answer(),
    "2_ETRANGER",
    "« l'étranger » proposé, non coché.",
  )
  .ouiSi(EXTREMITES.checked("1_DEPART").or(EXTREMITES.checked("2_ARRIVEE")))
  .nonSi(EXTREMITES.isPresent())
  .sinon(PAS_ENCORE_ETABLI);
