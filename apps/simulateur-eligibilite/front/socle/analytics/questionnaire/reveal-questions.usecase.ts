import type { Journal } from "../envoi/journal.port";
import type { Journey } from "../simulation/journey.entity";

export class RevealQuestions {
  readonly #journal: Journal;

  constructor(journal: Journal) {
    this.#journal = journal;
  }

  execute(journey: Journey, questions: readonly string[]): void {
    for (const event of journey.showQuestions(questions))
      void this.#journal.record(event);
  }
}
