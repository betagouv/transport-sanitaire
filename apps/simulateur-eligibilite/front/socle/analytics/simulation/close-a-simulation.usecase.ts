import type { ClosureReason } from "../../../../shared/analytics/analytics-event.constants";
import type { Journal } from "../envoi/journal.port";
import type { Journey } from "./journey.entity";

export class CloseASimulation {
  readonly #journal: Journal;

  constructor(journal: Journal) {
    this.#journal = journal;
  }

  execute(journey: Journey, reason: ClosureReason): void {
    const event = journey.close(reason);
    if (event) void this.#journal.record(event);
  }
}
