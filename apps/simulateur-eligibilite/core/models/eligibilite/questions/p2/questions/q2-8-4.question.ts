import { question } from "../../question.ts";
import { unMineurDeVingtAns } from "../conditions/permission.condition.ts";

export const Q2_8_4 = question
  .singleChoice(
    "Q2.8.4",
    "Cette permission a-t-elle été autorisée par l’établissement après avis favorable du médecin chef de service ?",
  )
  .possibleAnswers({
    "1_OUI": "Oui.",
    "2_NON": "Non.",
  })
  .appliesWhen(unMineurDeVingtAns);
