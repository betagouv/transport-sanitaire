import type { AnyCibles } from "../decision-engine/index.ts";
import type { AnyFaits, SimulationModel } from "../model.types.ts";
import type { Answers, AnyQuestions } from "../questionnaire-engine/index.ts";
import { PreconisationService } from "./preconisation.service.ts";
import type { Preconisation } from "./preconisation.vo.ts";

export class EstablishAPreconisation<
  Questions extends AnyQuestions = AnyQuestions,
  Faits extends AnyFaits = AnyFaits,
  Cibles extends AnyCibles = AnyCibles,
> {
  readonly #preconisation: PreconisationService<Questions, Faits, Cibles>;

  constructor(model: SimulationModel<Questions, Faits, Cibles>) {
    this.#preconisation = new PreconisationService(model);
  }

  execute(answers: Answers<Questions>): Preconisation<Faits, Cibles> {
    return this.#preconisation.ofAnswers(answers);
  }
}
