import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

export const exceptionArticle80DialyseDomicile = unFait(
  "fait_exception_article80_dialyse_domicile",
)
  .ouiSi(given.question("Q2.6").answer().checked("9_DIALYSE_A_DOMICILE"))
  .nonSiEcartee(given.question("Q2.6").answer(), "9_DIALYSE_A_DOMICILE")
  .inconnuSi(
    given.question("Q2.6").answer().isPresent(),
    "« 9_DIALYSE_A_DOMICILE » ne s'est pas proposée.",
  )
  .sinon(PAS_ENCORE_ETABLI);
