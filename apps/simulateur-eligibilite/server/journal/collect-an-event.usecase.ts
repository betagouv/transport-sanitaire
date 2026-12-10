import type { AnalyticsEvent } from "../../shared/analytics/analytics-event.types.ts";
import type { Journal, QuarantineReason } from "./journal.port.ts";
import {
  type Build,
  JournalEntry,
  type RattachementNames,
} from "./journal-entry.entity.ts";
import type { KnownRattachements } from "./known-rattachements.port.ts";

export type Collected = "added" | "duplicate" | "collision" | "quarantined";

type Rattachement = { names: RattachementNames; outside?: QuarantineReason };

export class CollectAnEvent {
  readonly #journal: Journal;
  readonly #rattachements: KnownRattachements;
  readonly #environment: string;
  readonly #build: Build;

  constructor(
    journal: Journal,
    rattachements: KnownRattachements,
    environment: string,
    build: Build,
  ) {
    this.#journal = journal;
    this.#rattachements = rattachements;
    this.#environment = environment;
    this.#build = build;
  }

  async execute(event: AnalyticsEvent): Promise<Collected> {
    const { names, outside } = await this.#rattachementOf(event);
    const entry = JournalEntry.receivedNow(
      event,
      this.#environment,
      this.#build.commit_sha,
      names,
    );
    if (outside) {
      await this.#journal.quarantine(entry, outside);
      return "quarantined";
    }
    const known =
      (await this.#journal.find(entry.eventId)) ??
      (await this.#measureOfItsDocument(event));
    if (!known) {
      await this.#journal.append(entry);
      return "added";
    }
    if (entry.repeats(known)) return "duplicate";
    await this.#journal.setAside(entry);
    return "collision";
  }

  async #rattachementOf(event: AnalyticsEvent): Promise<Rattachement> {
    const { establishment_id, service_id } = event;
    if (!establishment_id) return { names: {} };
    const establishment =
      await this.#rattachements.establishmentName(establishment_id);
    if (establishment === undefined) {
      return { names: {}, outside: "unknown_establishment" };
    }
    if (!service_id) return { names: { establishment } };
    const service = await this.#rattachements.serviceName(
      establishment_id,
      service_id,
    );
    if (service === undefined) {
      return {
        names: { establishment },
        outside: "service_outside_establishment",
      };
    }
    return { names: { establishment, service } };
  }

  #measureOfItsDocument({ type, simulation_id, document_id }: AnalyticsEvent) {
    if (type !== "document_typography_measured" || !document_id)
      return undefined;
    return this.#journal.findMeasurement(simulation_id, document_id);
  }
}
