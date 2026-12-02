// fait_exception_article80_admission_had : retour à domicile pour admission en
// HAD.
//
// Q2.13.admission_had l'établit sans Q2.6 : le séjour en établissement, le
// retour au domicile pour commencer la HAD et le départ de cet établissement
// sont alors acquis (v10.2.3, réutilisation 01). Sinon la réponse possible 10
// de Q2.6 le dit, une fois Q2.6 validée : cochée, elle l'établit ; proposée et
// écartée, elle vaut « non ». Sans l'une ni l'autre, il reste absent.
//
// Il suit `CORRECTIF_FAITS_SANS_REPONSE.md`, qui prime sur
// `CONTRAT_REPONSES_FAITS.json`.

import { unFait } from "../../../socle/index.ts";
import { given } from "./communs.ts";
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
