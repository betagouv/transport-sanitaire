import { given, question } from "../../question.ts";
import { Q2_3_2 } from "./q2-3-2.question.ts";

export const Q2_3_2_TERRESTRE = question
  .singleChoice(
    "Q2.3.2.terrestre",
    "Pour ce déplacement, un transport terrestre est-il également prévu avant ou après l’avion ou le bateau ?",
  )
  .possibleAnswers({
    "1_OUI": "Oui",
    "2_NON": "Non",
  })
  .hint(
    "Par exemple, en voiture, transports en commun, taxi/VSL, TPMR ou ambulance, pour rejoindre ou quitter l’aéroport ou le port.",
  )
  .appliesWhen(given.question(Q2_3_2).answer().is(true))
  .dependsOn(Q2_3_2)
  .shownUnder(Q2_3_2);
