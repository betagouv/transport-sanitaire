// Le questionnaire du modèle : ses parties, dans l'ordre du catalogue de
// l'éditeur.

import { page } from "../../../socle/index.ts";
import { P1 } from "./p1/partie-1.constants.ts";
import { P2 } from "./p2/partie-2.constants.ts";
import { question } from "./question.ts";

/** P0 : le besoin du prescripteur. */
const P0 = {
  id: "P0",
  title: "Mon besoin",
  pages: [
    page(
      "P0/1",
      question
        .singleChoice("Q0.1", "Quel est votre besoin ?")
        .possibleAnswers({
          "1_VERIFIER": "Vérifier une éligibilité",
          "2_VERIFIER_ET_PRESCRIRE":
            "Vérifier une éligibilité et prescrire si la situation le permet",
        })
        .boldLabels()
        .possibleAnswer("1_VERIFIER", (possibleAnswer) =>
          possibleAnswer.description("1 minute 30 chrono !"),
        )
        .possibleAnswer("2_VERIFIER_ET_PRESCRIRE", (possibleAnswer) =>
          possibleAnswer.description("4 minutes"),
        ),
    ),
  ],
};

/** P0 à P2 : modifiables tant que le résultat n'est pas verrouillé. */
export const PARTS = [P0, P1, P2];
