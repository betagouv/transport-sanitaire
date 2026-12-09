import type { Journal } from "../envoi/journal.port";
import type { Journey } from "../simulation/journey.entity";

export class FailADocument {
  readonly #journal: Journal;

  constructor(journal: Journal) {
    this.#journal = journal;
  }

  execute(journey: Journey): void {
    for (const event of journey.failADocument())
      void this.#journal.record(event);
  }
}
