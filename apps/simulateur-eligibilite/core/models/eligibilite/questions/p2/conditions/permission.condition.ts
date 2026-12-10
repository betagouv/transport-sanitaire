import { given } from "../../question.ts";
import { Q2_7 } from "../questions/q2-7.question.ts";

export const unMineurDeVingtAns = given
  .question(Q2_7)
  .answer()
  .isOneOf("1_MOINS_DE_SEIZE_ANS", "2_SEIZE_A_DIX_NEUF_ANS");
