import type { Journal } from "../envoi/journal.port";
import type { Journey } from "../simulation/journey.entity";
import type { Button } from "./button-place.vo";

export class PressAButton {
  readonly #journal: Journal;

  constructor(journal: Journal) {
    this.#journal = journal;
  }

  execute(journey: Journey, button: Button): void {
    for (const event of journey.click(button)) void this.#journal.record(event);
  }
}
