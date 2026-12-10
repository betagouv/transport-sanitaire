import {
  type ActivityOrigin,
  type ClosureReason,
  CONTRACT_VERSION,
} from "../../../../shared/analytics/analytics-event.constants";
import type {
  AnalyticsEvent,
  EventDetails,
  Provenance,
} from "../../../../shared/analytics/analytics-event.types";

export type NothingToRecord = null;

export class EventSequence {
  readonly simulationId = crypto.randomUUID();
  readonly #seeded: boolean;
  readonly #provenance: Provenance;
  #sequence = 0;
  #closed = false;

  constructor(opening: { seeded: boolean; provenance: Provenance }) {
    this.#seeded = opening.seeded;
    this.#provenance = opening.provenance;
  }

  record(details: EventDetails): AnalyticsEvent | NothingToRecord {
    if (this.#seeded || this.#closed) return null;
    this.#sequence += 1;
    return {
      event_id: `${this.simulationId}:${this.#sequence}`,
      simulation_id: this.simulationId,
      sequence: this.#sequence,
      occurred_at: new Date().toISOString(),
      version: CONTRACT_VERSION,
      ...this.#provenance,
      activity_origin: originOf(details),
      is_test: false,
      ...details,
    };
  }

  recordAll(details: readonly EventDetails[]): AnalyticsEvent[] {
    return details.flatMap((each) => this.record(each) ?? []);
  }

  close(reason: ClosureReason): AnalyticsEvent | NothingToRecord {
    const closure = this.record({
      type: "simulation_closed",
      closure_reason: reason,
      lifecycle_version: CONTRACT_VERSION,
    });
    this.#closed = true;
    return closure;
  }
}

const BY_THE_APP: readonly AnalyticsEvent["type"][] = [
  "button_exposed",
  "feedback_exposed",
  "document_typography_measured",
  "document_generation_failed",
  "document_download_succeeded",
];

function originOf({ type }: EventDetails): ActivityOrigin {
  return BY_THE_APP.includes(type) ? "background" : "user";
}
