import type { GivenAnswers, ValidatedAnswers } from "../../../socle/index.ts";
import type { Questions } from "../questions/reponses.types.ts";
import { CATALOGUE_DES_FAITS } from "./index.ts";
import type { Faits } from "./noms.constants.ts";

export class FaitsDesReponses {
  static de(
    _answers: GivenAnswers<Questions>,
    validated: ValidatedAnswers<Questions>,
  ): Faits {
    return CATALOGUE_DES_FAITS.read(validated);
  }
}
