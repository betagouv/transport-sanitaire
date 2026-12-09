import type { AnswerOf, GivenAnswer } from "../../../../../socle/index.ts";
import { Q2_13_SENS } from "../../p2/questions/q2-13.question.ts";
import { given } from "../../question.ts";
import type { Inconnu } from "../../question.types.ts";
import { Q3_1_2 } from "../questions/q3-1-2.question.ts";

type Sens = AnswerOf<typeof Q3_1_2>;

type Choisi = {
  readonly trajetEvalue: GivenAnswer<AnswerOf<typeof Q2_13_SENS>>;
  readonly sens: GivenAnswer<Sens>;
};

export class SensDuTrajet {
  static choisi({ trajetEvalue, sens }: Choisi): Sens | Inconnu {
    return trajetEvalue.hasAnswer() ? trajetEvalue.value : sens.value;
  }

  static readonly CHOISI = given
    .all({
      trajetEvalue: given.question(Q2_13_SENS).answer(),
      sens: given.question(Q3_1_2).answer(),
    })
    .compute(SensDuTrajet.choisi);
}
