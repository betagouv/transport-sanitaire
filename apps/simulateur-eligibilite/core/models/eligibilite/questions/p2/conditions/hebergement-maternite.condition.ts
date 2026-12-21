import { given } from "../../question.ts";
import { Q2_1_G } from "../questions/q2-1.question.ts";

export const hebergementMaternitePossible = given
  .question(Q2_1_G)
  .answer()
  .is("3_ADMISSION_HAD")
  .not();
