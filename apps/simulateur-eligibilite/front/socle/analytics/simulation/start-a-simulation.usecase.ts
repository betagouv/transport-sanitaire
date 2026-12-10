import type {
  Provenance,
  RattachementDuParcours,
} from "../../../../shared/analytics/analytics-event.types";
import type { RattachementDuReferentiel } from "../../../../shared/rattachement-du-referentiel.vo";
import type { Journal } from "../envoi/journal.port";
import { Journey } from "./journey.entity";

export type SimulationStart = {
  rattachement: RattachementDuReferentiel | null;
  seeded: boolean;
  modelVersion: string;
};

export type Build = Pick<Provenance, "app_version">;

export class StartASimulation {
  readonly #journal: Journal;
  readonly #build: Build;

  constructor(journal: Journal, build: Build) {
    this.#journal = journal;
    this.#build = build;
  }

  execute({ rattachement, seeded, modelVersion }: SimulationStart): Journey {
    const provenance = {
      ...this.#build,
      model_version: modelVersion,
      ...(rattachement && rattachementDuParcours(rattachement)),
    };
    const journey = new Journey({ seeded, provenance });
    const event = journey.start();
    if (event) void this.#journal.record(event);
    return journey;
  }
}

function rattachementDuParcours({
  etabId,
  serviceId,
}: RattachementDuReferentiel): RattachementDuParcours {
  return {
    ...(etabId && { establishment_id: etabId }),
    ...(serviceId && { service_id: serviceId }),
  };
}
