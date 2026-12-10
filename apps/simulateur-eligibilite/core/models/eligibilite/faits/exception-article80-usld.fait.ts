import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

export const exceptionArticle80Usld = unFait("fait_exception_article80_usld")
  .ouiSi(given.question("Q2.6").answer().checked("6_USLD"))
  .nonSiEcartee(given.question("Q2.6").answer(), "6_USLD")
  .inconnuSi(
    given.question("Q2.6").answer().isPresent(),
    "« 6_USLD » ne s'est pas proposée.",
  )
  .sinon(PAS_ENCORE_ETABLI);
