import { given } from "../../question.ts";
import { Q2_2_1_INDICATION } from "../questions/q2-2-1-indication.question.ts";

export const dansLeCircuit = given
  .question(Q2_2_1_INDICATION)
  .answer()
  .is("2_NON")
  .not();
