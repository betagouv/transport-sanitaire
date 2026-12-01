// Des réponses aux faits : ce qui est commandé, en toutes lettres, et ce qu'on
// sait du lait et du citron (`index.ts`).

import type { GivenAnswers, ValidatedAnswers } from "../../../socle/index.ts";
import type { Questions } from "../questions/reponses.types.ts";
import { CATALOGUE_DES_FAITS } from "./index.ts";
import type { Faits } from "./noms.constants.ts";

export class FaitsDesReponses {
  /** Les faits de ces réponses : ceux du catalogue, sur les questions validées. */
  static de(
    _answers: GivenAnswers<Questions>,
    validated: ValidatedAnswers<Questions>,
  ): Faits {
    return CATALOGUE_DES_FAITS.read(validated);
  }
}
