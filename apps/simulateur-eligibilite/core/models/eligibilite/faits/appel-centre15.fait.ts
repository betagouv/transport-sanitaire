import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

export const appelCentre15 = unFait("fait_appel_centre15")
  .ouiSi(given.question("Q2.6").answer().checked("3_CENTRE_QUINZE"))
  .nonSiEcartee(given.question("Q2.6").answer(), "3_CENTRE_QUINZE")
  .sinon(PAS_ENCORE_ETABLI);
