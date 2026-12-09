import { question } from "../../question.ts";
import { unMineurDeVingtAns } from "../conditions/permission.condition.ts";

export const Q2_8_5 = question
  .singleChoice(
    "Q2.8.5",
    "La prescription couvre-t-elle plusieurs permissions ?",
  )
  .possibleAnswers({
    "1_OUI": "Oui.",
    "2_NON": "Non.",
  })
  .appliesWhen(unMineurDeVingtAns);
