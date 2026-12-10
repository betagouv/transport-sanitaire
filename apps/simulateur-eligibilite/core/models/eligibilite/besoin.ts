import type { Intent } from "../../socle/index.ts";
import { given } from "./questions/reponses.ts";

export const BESOIN = given
  .question("Q0.1")
  .answer()
  .compute((besoin): Intent | null => {
    if (besoin.is("1_VERIFIER")) return "check";
    if (besoin.is("2_VERIFIER_ET_PRESCRIRE")) return "prescribe";
    return null;
  });
