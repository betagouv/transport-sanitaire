import { unRetourPenitentiaire } from "../../p2/conditions/retour-penitentiaire.condition.ts";
import { Q2_1_G } from "../../p2/questions/q2-1.question.ts";
import { Q2_6 } from "../../p2/questions/q2-6.question.ts";
import { Q2_13_SENS } from "../../p2/questions/q2-13.question.ts";
import { given, question } from "../../question.ts";
import {
  pmtOuDap,
  unS3141,
} from "../conditions/supports-du-complement.condition.ts";

const sousType = given.question(Q2_1_G).answer();

const unSensAPoser = pmtOuDap.or(unS3141);

const versLEtablissement = sousType.is("1_ENTREE");
const depuisLEtablissement = versLEtablissement
  .not()
  .and(
    sousType
      .isOneOf("2_SORTIE", "3_ADMISSION_HAD")
      .or(given.question(Q2_6).answer().checked("10_ADMISSION_HAD"))
      .or(unRetourPenitentiaire),
  );

export const Q3_1_2 = question
  .singleChoice("Q3.1.2", "Quel trajet cette prescription doit-elle couvrir ?")
  .possibleAnswers({
    "1_ALLER": "Aller simple",
    "2_RETOUR": "Retour simple",
    "3_ALLER_RETOUR_EQUIVALENT":
      "Aller-retour identique (même trajet en sens inverse, mêmes conditions de transport)",
    "4_ALLER_RETOUR_DIFFERENT":
      "Aller-retour différent (trajets ou conditions différents à l'aller et au retour)",
  })
  .mattersWhile(unSensAPoser)
  .appliesWhen(given.question(Q2_13_SENS).answer().isMissing())
  .possibleAnswer("1_ALLER", (possibleAnswer) =>
    possibleAnswer.offeredWhen(depuisLEtablissement.not()),
  )
  .possibleAnswer("2_RETOUR", (possibleAnswer) =>
    possibleAnswer.offeredWhen(versLEtablissement.not()),
  )
  .possibleAnswer("3_ALLER_RETOUR_EQUIVALENT", (possibleAnswer) =>
    possibleAnswer.offeredWhen(
      versLEtablissement.or(depuisLEtablissement).not(),
    ),
  )
  .possibleAnswer("4_ALLER_RETOUR_DIFFERENT", (possibleAnswer) =>
    possibleAnswer
      .blocks("Ces deux trajets nécessitent deux simulations distinctes.")
      .offersRestart(),
  );
