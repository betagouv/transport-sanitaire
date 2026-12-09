import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

export const exceptionArticle80Ehpad = unFait("fait_exception_article80_ehpad")
  .ouiSi(given.question("Q2.6").answer().checked("7_EHPAD"))
  .nonSiEcartee(given.question("Q2.6").answer(), "7_EHPAD")
  .inconnuSi(
    given.question("Q2.6").answer().isPresent(),
    "« 7_EHPAD » ne s'est pas proposée.",
  )
  .sinon(PAS_ENCORE_ETABLI);
