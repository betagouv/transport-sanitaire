import type { Button } from "../boutons/button-place.vo";
import type { Journal } from "../envoi/journal.port";
import type { Journey } from "../simulation/journey.entity";
import type { ShownResult } from "./revision.entity";

export class DisplayAResult {
  readonly #journal: Journal;

  constructor(journal: Journal) {
    this.#journal = journal;
  }

  execute(
    journey: Journey,
    shown: ShownResult,
    buttons: readonly Button[],
  ): void {
    const displayed = journey.displayResult(shown);
    const exposed = journey.exposeButtons(buttons);
    for (const event of [...displayed, ...exposed])
      void this.#journal.record(event);
  }
}
