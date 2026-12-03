// Collecter un événement : le garder s'il est nouveau, ignorer un renvoi
// identique, et mettre à part un autre événement qui reprend le même
// `event_id` (ANA-1015 : deux contenus sous la même identité ne se fusionnent
// pas). Un document n'a qu'une taille de champs : sa mesure rejouée sous un
// autre `event_id` est ignorée, une mesure contradictoire mise à part
// (ANA22-03). Un événement dont l'établissement n'est pas au référentiel, ou
// dont le service n'est pas sous son établissement, va en quarantaine
// (ANA22-01). Les autres gardent le nom que le référentiel donne à leur
// établissement et à leur service : il reste lisible quand le référentiel les
// retire. La collecte ne connaît le stockage et le référentiel que par leurs
// ports.

import type { AnalyticsEvent } from "../../shared/analytics/analytics-event.types.ts";
import type { Journal, QuarantineReason } from "./journal.port.ts";
import {
  type Build,
  JournalEntry,
  type RattachementNames,
} from "./journal-entry.entity.ts";
import type { KnownRattachements } from "./known-rattachements.port.ts";

export type Collected = "added" | "duplicate" | "collision" | "quarantined";

/**
 * Ce que le référentiel dit du rattachement d'un événement : les noms qu'il lui
 * donne, et ce qu'il n'en connaît pas.
 */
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

  // Le contrat garantit qu'un service vient avec son établissement.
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

  // La mesure déjà reçue du document que cet événement mesure.
  #measureOfItsDocument({ type, simulation_id, document_id }: AnalyticsEvent) {
    if (type !== "document_typography_measured" || !document_id)
      return undefined;
    return this.#journal.findMeasurement(simulation_id, document_id);
  }
}
