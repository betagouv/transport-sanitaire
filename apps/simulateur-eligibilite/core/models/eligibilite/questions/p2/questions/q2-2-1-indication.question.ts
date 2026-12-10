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
  .possibleAnswers({
    "1_OUI": "Oui.",
    "2_NON": "Non.",
  })
  .appliesWhen(uneIndicationAPoser)
  .shownUnder(Q2_2_1, "10_RETOUR_PENITENTIAIRE")
  .dependsOn(Q1_1, Q1_2, Q1_3);
