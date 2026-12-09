import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

export const exceptionArticle80HadIntercurrent = unFait(
  "fait_exception_article80_had_intercurrent",
)
  .ouiSi(given.question("Q2.6").answer().checked("5_HAD"))
  .nonSiEcartee(given.question("Q2.6").answer(), "5_HAD")
  .inconnuSi(
    given.question("Q2.6").answer().isPresent(),
    "« 5_HAD » ne s'est pas proposée.",
  )
  .sinon(PAS_ENCORE_ETABLI);
