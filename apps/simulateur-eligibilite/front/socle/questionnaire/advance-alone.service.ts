import type { AskedQuestion } from "../../../core/socle/questionnaire-engine";

export class AdvanceAloneService {
  readonly #questions: readonly AskedQuestion[];

  constructor(questions: readonly AskedQuestion[]) {
    this.#questions = questions;
  }

  isSingleChoicePage(): boolean {
    const [only, ...others] = this.#questions;
    return (
      only !== undefined && others.length === 0 && this.#advancesAlone(only)
    );
  }

  #advancesAlone(question: AskedQuestion): boolean {
    return (
      question.kind === "single choice" &&
      !question.optional &&
      !question.dropdown
    );
  }
}
