import type { SimulationModel } from "../model.types.ts";
import {
  type AnsweredQuestionnaire,
  type Answers,
  Questionnaire,
} from "../questionnaire-engine/index.ts";
import type { PreconisationService } from "./preconisation.service.ts";
import { SimulationStage } from "./simulation-stage.vo.ts";

export class QuestionnaireReadingService {
  readonly #core: SimulationModel;
  readonly #preconisation: PreconisationService;

  constructor(core: SimulationModel, preconisation: PreconisationService) {
    this.#core = core;
    this.#preconisation = preconisation;
  }

  at(stage: SimulationStage, answers: Answers): AnsweredQuestionnaire {
    const core = this.#core;
    const before = Questionnaire.pagesOf(core.questionnaire);
    if (!stage.isLocked()) {
      return new Questionnaire(before, core.relevance).readWith(answers);
    }
    return new Questionnaire(
      [...before, ...core.complement.pages],
      core.relevance,
    ).readWith(answers, stage.locked.preconisation.cibles);
  }

  whereAnswersLead(answers: Answers, on: Date): SimulationStage {
    const after = this.#core.complement.pages.flatMap((page) =>
      page.questions.map(({ id }) => id),
    );
    const questionnaire = SimulationStage.questionnaire();
    const pastLock = Object.keys(answers).some((id) => after.includes(id));
    if (!pastLock) {
      const complete = this.at(questionnaire, answers).isComplete();
      return complete ? SimulationStage.resultat() : questionnaire;
    }
    const before = Object.fromEntries(
      Object.entries(answers).filter(([id]) => !after.includes(id)),
    );
    const lock = this.#preconisation.lock(this.at(questionnaire, before));
    const complement = SimulationStage.complement(lock);
    return this.at(complement, answers).isComplete()
      ? complement.next(on)
      : complement;
  }
}
