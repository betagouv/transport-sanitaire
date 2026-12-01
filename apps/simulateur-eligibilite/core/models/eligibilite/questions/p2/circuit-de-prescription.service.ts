// Le circuit de prescription, lu sur des réponses validées : un retour
// pénitentiaire sans indication médicale en sort (Q2.2.1.indication).

import type {
  ReadByObject,
  ValidatedAnswers,
} from "../../../../socle/index.ts";
import { Q2_2_1_INDICATION } from "./questions/q2-2-1-indication.question.ts";

export class CircuitDePrescription {
  /** Le retour relève-t-il de la seule organisation pénitentiaire ? */
  static estQuitte(validated: ValidatedAnswers<ReadByObject>): boolean {
    return validated.question(Q2_2_1_INDICATION).is("2_NON");
  }
}
