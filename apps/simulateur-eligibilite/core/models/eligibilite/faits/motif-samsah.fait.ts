import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

export const motifSamsah = unFait("fait_motif_samsah")
  .ouiSi(given.question("Q2.2.1.b").answer().checked("7_SAMSAH"))
  .nonSiEcartee(given.question("Q2.2.1.b").answer(), "7_SAMSAH")
  .sinon(PAS_ENCORE_ETABLI);
