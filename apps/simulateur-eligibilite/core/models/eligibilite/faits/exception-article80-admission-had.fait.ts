import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";
import { PAS_ENCORE_ETABLI } from "./noms.constants.ts";

export const exceptionArticle80AdmissionHad = unFait(
  "fait_exception_article80_admission_had",
)
  .ouiSi(
    given.question("Q2.13.admission_had").answer().is("1_OUI"),
    "Le séjour, le retour au domicile pour la HAD et le départ de l'établissement sont établis.",
  )
  .ouiSi(given.question("Q2.6").answer().checked("10_ADMISSION_HAD"))
  .nonSiEcartee(given.question("Q2.6").answer(), "10_ADMISSION_HAD")
  .inconnuSi(
    given.question("Q2.6").answer().isPresent(),
    "« 10_ADMISSION_HAD » ne s'est pas proposée.",
  )
  .sinon(PAS_ENCORE_ETABLI);
