import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

export const exceptionArticle80Radiotherapie = unFait(
  "fait_exception_article80_radiotherapie",
)
  .ouiSi(given.question("Q2.6").answer().checked("8_RADIOTHERAPIE"))
  .nonSiEcartee(given.question("Q2.6").answer(), "8_RADIOTHERAPIE")
  .nonSi(
    given
      .question("Q2.6")
      .answer()
      .isPresent()
      .and(given.question("Q2.6.a").answer().is("1_DEFINITIF")),
    "Elle ne s'est pas proposée : transfert définitif.",
  )
  .nonSi(
    given.question("Q2.6").answer().isPresent(),
    "Elle ne s'est pas proposée : une admission en HAD n'est pas un transfert provisoire.",
  )
  .sinon(PAS_ENCORE_ETABLI);
