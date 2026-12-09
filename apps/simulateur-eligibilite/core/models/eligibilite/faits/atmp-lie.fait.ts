import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

export const atmpLie = unFait("fait_atmp_lie")
  .ouiSi(given.question("Q2.2.1.b").answer().checked("1_ATMP"))
  .nonSiEcartee(given.question("Q2.2.1.b").answer(), "1_ATMP")
  .sinon(PAS_ENCORE_ETABLI);
