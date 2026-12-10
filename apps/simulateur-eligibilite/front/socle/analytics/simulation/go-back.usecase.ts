import type { Journal } from "../envoi/journal.port";
import type { Journey } from "./journey.entity";

export class GoBack {
  readonly #journal: Journal;

  constructor(journal: Journal) {
    this.#journal = journal;
  }

  execute(journey: Journey): void {
    const event = journey.navigate();
    if (event) void this.#journal.record(event);
  }
}
