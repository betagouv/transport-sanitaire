import type { AnyCibles } from "../decision-engine/index.ts";
import type { AnyFaits, SimulationModel } from "../model.types.ts";
import {
  type AnsweredQuestionnaire,
  type Answers,
  type AnyQuestions,
  Questionnaire,
} from "../questionnaire-engine/index.ts";
import { Preconisation } from "./preconisation.vo.ts";
import { Lock } from "./simulation-stage.vo.ts";

export class PreconisationService<
  Questions extends AnyQuestions = AnyQuestions,
  Faits extends AnyFaits = AnyFaits,
  Cibles extends AnyCibles = AnyCibles,
> {
  readonly #core: SimulationModel<Questions, Faits, Cibles>;

  constructor(core: SimulationModel<Questions, Faits, Cibles>) {
    this.#core = core;
  }

  ofAnswers(answers: Answers<Questions>): Preconisation<Faits, Cibles> {
    return this.of(this.#before().readWith(answers));
  }

  of(read: AnsweredQuestionnaire<Questions>): Preconisation<Faits, Cibles> {
    const core = this.#core;
    const faits = core.preconisation.faits(
      read.answers,
      read.validated,
      core.relevance,
    );
    return new Preconisation(faits, core.preconisation.cibles(faits));
  }

  lock(reading: AnsweredQuestionnaire<Questions>): Lock {
    const answers = reading.validated.answers();
    return new Lock(answers, this.ofAnswers(answers));
  }

  #before(): Questionnaire<Questions> {
    const core = this.#core;
    return new Questionnaire<Questions>(
      Questionnaire.pagesOf(core.questionnaire),
      core.relevance,
    );
  }
}
