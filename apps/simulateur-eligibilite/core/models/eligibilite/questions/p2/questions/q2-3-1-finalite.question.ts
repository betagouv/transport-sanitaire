import { given, question } from "../../question.ts";
import { Q2_3_1 } from "./q2-3-1.question.ts";

export const Q2_3_1_FINALITE = question
  .singleChoice(
    "Q2.3.1.finalite",
    "Ce déplacement est-il nécessaire pour recevoir des soins ou passer un examen adapté à l’état de santé du patient ?",
  )
  .possibleAnswers({
    "1_OUI": "Oui.",
    "2_NON": "Non.",
  })
  .mattersWhile(given.cible("cible_finalite_longue_distance_decisive").isOui())
  .shownUnder(Q2_3_1, "3_PLUS_DE_CENT_CINQUANTE_KM");
