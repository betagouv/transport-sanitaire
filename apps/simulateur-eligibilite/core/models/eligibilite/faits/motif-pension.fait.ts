import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

export const motifPension = unFait("fait_motif_pension")
  .ouiSi(given.question("Q2.2.1.b").answer().checked("9_PENSION_MILITAIRE"))
  .nonSiEcartee(given.question("Q2.2.1.b").answer(), "9_PENSION_MILITAIRE")
  .sinon(PAS_ENCORE_ETABLI);
