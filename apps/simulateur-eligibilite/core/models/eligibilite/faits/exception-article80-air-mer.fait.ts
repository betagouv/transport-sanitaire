import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

export const exceptionArticle80AirMer = unFait(
  "fait_exception_article80_air_mer",
)
  .ouiSi(given.question("Q2.6").answer().checked("4_AIR_MER"))
  .nonSiEcartee(given.question("Q2.6").answer(), "4_AIR_MER")
  .ouiSi(
    given.question("Q2.6").answer().isPresent(),
    "La ligne régulière de Q2.3.2 se réutilise sans revote.",
  )
  .ouiSi(
    given
      .question("Q2.7")
      .answer()
      .is("3_ADULTE_AUTORISEE")
      .and(given.question("Q2.3.2").answer().is(true)),
    "La permission d'un adulte se fait sur une ligne régulière, dite en Q2.3.2.",
  )
  .sinon(PAS_ENCORE_ETABLI);
