// Q2.2.1.indication : l'indication médicale d'un retour pénitentiaire, quand
// P1 ne l'établit pas (point 33 de la v10.1.3). « Non » sort le trajet du
// circuit de prescription (`conditions/dans-le-circuit.condition.ts`).

import { Q1_1 } from "../../p1/questions/q1-1.question.ts";
import { Q1_2 } from "../../p1/questions/q1-2.question.ts";
import { Q1_3 } from "../../p1/questions/q1-3.question.ts";
import { question } from "../../question.ts";
import { uneIndicationAPoser } from "../conditions/retour-penitentiaire.condition.ts";
import { Q2_2_1 } from "./q2-2-1.question.ts";

export const Q2_2_1_INDICATION = question
  .singleChoice(
    "Q2.2.1.indication",
    "Ce retour nécessite-t-il un transport pour raison médicale, indépendamment des contraintes d’escorte pénitentiaire ?",
  )
  // Le `Q2.2.1.prison-medical` de l'éditeur (point 33, v10.1.3).
  .possibleAnswers({
    "1_OUI": "Oui.",
    "2_NON": "Non.",
  })
  .appliesWhen(uneIndicationAPoser)
  .shownUnder(Q2_2_1, "10_RETOUR_PENITENTIAIRE")
  // Une modification clinique invalide la qualification (point 33).
  .dependsOn(Q1_1, Q1_2, Q1_3);
