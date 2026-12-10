import type { Journal } from "../envoi/journal.port";
import type { DocumentRequest } from "../resultat/revision.entity";
import type { Journey } from "../simulation/journey.entity";

export class LaunchADocument {
  readonly #journal: Journal;

  constructor(journal: Journal) {
    this.#journal = journal;
  }

  execute(journey: Journey, request: DocumentRequest): void {
    for (const event of journey.requestDocument(request))
      void this.#journal.record(event);
  }
}
