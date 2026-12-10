import { given, question } from "../../question.ts";
import { unSejourEnEtablissement } from "../conditions/sejour.condition.ts";
import { Q2_1_G } from "./q2-1.question.ts";
import { Q2_2_1_A } from "./q2-2-1-a.question.ts";

export const unDepartDeLAdmissionAPoser = given
  .question(Q2_1_G)
  .answer()
  .is("3_ADMISSION_HAD")
  .and(unSejourEnEtablissement)
  .and(given.question(Q2_2_1_A).answer().is("2_NON"));

export const Q2_13_ADMISSION_HAD = question
  .singleChoice(
    "Q2.13.admission_had",
    "Pour ce trajet, le patient part-il de l’établissement où il est hospitalisé ?",
  )
  .possibleAnswers({
    "1_OUI": "Oui.",
    "2_NON": "Non.",
  })
  .appliesWhen(unDepartDeLAdmissionAPoser);

export const uneAdmissionEnHadEtablie = given
  .question(Q2_13_ADMISSION_HAD)
  .answer()
  .is("1_OUI");
