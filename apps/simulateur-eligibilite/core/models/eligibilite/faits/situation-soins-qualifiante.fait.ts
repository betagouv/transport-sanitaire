import { unFait } from "../../../socle/index.ts";
import { given, SANS_SEANCE_NI_SEJOUR } from "./lectures-des-faits.ts";

export const situationSoinsQualifiante = unFait(
  "fait_situation_soins_qualifiante",
)
  .nonSi(
    SANS_SEANCE_NI_SEJOUR,
    "Ni séance qualifiante en Q1.3, ni séjour en Q2.1.",
  )
  .ouiSi(given.question("Q2.1.g").answer().isOneOf("1_ENTREE", "2_SORTIE"))
  .ouiSi(
    given
      .question("Q1.3")
      .answer()
      .checked("3_CHIMIOTHERAPIE")
      .or(given.question("Q1.3").answer().checked("4_RADIOTHERAPIE")),
  )
  .ouiSi(
    given.question("Q1.3.a").answer().is("1_OUI"),
    "Une séance d'hémodialyse.",
  )
  .inconnuSi(
    given.question("Q1.3").answer().isPresent(),
    "Aucune séance qualifiante en P1 : Q2.1.g décidera.",
  )
  .sinon("Q1.3 n'est pas encore validée.");
