// Q2.13.admission_had : le départ d'une admission en HAD, quand lui seul
// manque. Q2.1.g dit le retour au domicile pour commencer la HAD, Q2.2.1 et
// son cadre le séjour en établissement, Q2.2.1.a écarte la permission : reste
// à dire que le patient part de cet établissement. « Oui » établit l'admission
// en HAD sans Q2.5 ni la réponse possible 10 de Q2.6 ; « Non » ne déduit rien,
// et laisse Q2.5 se poser (v10.2.3, réutilisation 01).

import { given, question } from "../../question.ts";
import { unSejourEnEtablissement } from "../conditions/sejour.condition.ts";
import { Q2_1_G } from "./q2-1.question.ts";
import { Q2_2_1_A } from "./q2-2-1-a.question.ts";

/**
 * Une admission en HAD depuis un séjour en établissement, hors permission :
 * seul le départ reste à établir.
 */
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

/** Le départ de l'établissement du séjour est confirmé : l'admission en HAD est établie. */
export const uneAdmissionEnHadEtablie = given
  .question(Q2_13_ADMISSION_HAD)
  .answer()
  .is("1_OUI");
