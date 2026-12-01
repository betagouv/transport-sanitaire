// Le sens des transports du document : Q2.13.sens l'a qualifié avant R2,
// sinon Q3.1.2 le dit. Plusieurs permissions (Q2.8.5) ne disent aucun sens,
// même chacune un aller-retour. Les rôles des lieux
// (`roles-dans-le-sens.service.ts`), Q3.1.1, Q3.4.a et le cerfa le lisent.

import type { AnswerOf, GivenAnswer } from "../../../../../socle/index.ts";
import { Q2_13_SENS } from "../../p2/questions/q2-13.question.ts";
import { given } from "../../question.ts";
import type { Inconnu } from "../../question.types.ts";
import { Q3_1_2 } from "../questions/q3-1-2.question.ts";

type Sens = AnswerOf<typeof Q3_1_2>;

/** Les questions qui disent le sens : Q2.13.sens, puis Q3.1.2. */
type Choisi = {
  readonly trajetEvalue: GivenAnswer<AnswerOf<typeof Q2_13_SENS>>;
  readonly sens: GivenAnswer<Sens>;
};

export class SensDuTrajet {
  /** Le sens choisi : en Q2.13.sens, sinon en Q3.1.2. */
  static choisi({ trajetEvalue, sens }: Choisi): Sens | Inconnu {
    return trajetEvalue.hasAnswer() ? trajetEvalue.value : sens.value;
  }

  /** Le sens choisi, tel que l'endroit le lit (`choisi`). */
  static readonly CHOISI = given
    .all({
      trajetEvalue: given.question(Q2_13_SENS).answer(),
      sens: given.question(Q3_1_2).answer(),
    })
    .compute(SensDuTrajet.choisi);
}
