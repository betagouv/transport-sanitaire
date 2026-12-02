// Afficher le document R3, son PDF prêt. Le journal reçoit sa version ; une
// version réaffichée n'en reçoit rien. Les boutons offerts y sont exposés :
// leurs clics s'y rattacheront.

import type { Button } from "../boutons/button-place.vo";
import type { Journal } from "../envoi/journal.port";
import type { Journey } from "../simulation/journey.entity";
import type { DocumentContent } from "./document-version.entity";

export class DisplayADocument {
  readonly #journal: Journal;

  constructor(journal: Journal) {
    this.#journal = journal;
  }

  execute(
    journey: Journey,
    content: DocumentContent,
    buttons: readonly Button[],
  ): void {
    const displayed = journey.displayDocument(content);
    const exposed = journey.exposeButtons(buttons);
    for (const event of [...displayed, ...exposed])
      void this.#journal.record(event);
  }
}
