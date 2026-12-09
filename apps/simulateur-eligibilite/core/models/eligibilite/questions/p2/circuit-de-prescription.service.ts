import type {
  ReadByObject,
  ValidatedAnswers,
} from "../../../../socle/index.ts";
import { Q2_2_1_INDICATION } from "./questions/q2-2-1-indication.question.ts";

export class CircuitDePrescription {
  static estQuitte(validated: ValidatedAnswers<ReadByObject>): boolean {
    return validated.question(Q2_2_1_INDICATION).is("2_NON");
  }
}
