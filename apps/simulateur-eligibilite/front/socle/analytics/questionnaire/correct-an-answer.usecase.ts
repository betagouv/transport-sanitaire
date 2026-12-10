import type { Journal } from "../envoi/journal.port";
import type { Journey, PageValidation } from "../simulation/journey.entity";

export class CorrectAnAnswer {
  readonly #journal: Journal;

  constructor(journal: Journal) {
    this.#journal = journal;
  }

  execute(journey: Journey, validation: PageValidation): void {
    for (const event of journey.validate(validation))
      void this.#journal.record(event);
  }
}
