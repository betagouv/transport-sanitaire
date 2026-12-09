import { isDeepStrictEqual } from "node:util";
import { SCHEMA_VERSION } from "../../shared/analytics/analytics-event.constants.ts";
import type { AnalyticsEvent } from "../../shared/analytics/analytics-event.types.ts";

export type Build = { app_version: string; commit_sha: string };

export type AliveEvent = Build & {
  event_id: string;
  type: "alive";
  occurred_at: string;
  simulation_id?: never;
  sequence?: never;
  is_test?: never;
};

export type RattachementNames = { establishment?: string; service?: string };

export class JournalEntry {
  readonly event: AnalyticsEvent | AliveEvent;
  readonly receivedAt: string;
  readonly environment: string;
  readonly commitSha: string;
  readonly schemaVersion: number;
  readonly names: RattachementNames;

  constructor(
    event: AnalyticsEvent | AliveEvent,
    receivedAt: string,
    environment: string,
    commitSha: string,
    schemaVersion: number = SCHEMA_VERSION,
    names: RattachementNames = {},
  ) {
    this.event = event;
    this.receivedAt = receivedAt;
    this.environment = environment;
    this.commitSha = commitSha;
    this.schemaVersion = schemaVersion;
    this.names = names;
  }

  static receivedNow(
    event: AnalyticsEvent,
    environment: string,
    commitSha: string,
    names: RattachementNames = {},
  ): JournalEntry {
    const at = new Date().toISOString();
    return new JournalEntry(
      event,
      at,
      environment,
      commitSha,
      SCHEMA_VERSION,
      names,
    );
  }

  static alive(now: Date, build: Build, environment: string): JournalEntry {
    const at = now.toISOString();
    const hour = at.slice(0, "2026-11-13T15".length);
    const { app_version, commit_sha } = build;
    const event: AliveEvent = {
      event_id: `alive:${hour}:${app_version}:${commit_sha}`,
      type: "alive",
      occurred_at: at,
      app_version,
      commit_sha,
    };
    return new JournalEntry(event, at, environment, commit_sha);
  }

  get eventId(): string {
    return this.event.event_id;
  }

  measures(simulationId: string, documentId: string): boolean {
    const { event } = this;
    return (
      event.type === MEASUREMENT &&
      event.simulation_id === simulationId &&
      event.document_id === documentId
    );
  }

  repeats(other: JournalEntry): boolean {
    const measure = measureOf(this.event);
    return (
      isDeepStrictEqual(this.event, other.event) ||
      (measure !== undefined &&
        isDeepStrictEqual(measure, measureOf(other.event)))
    );
  }
}

const MEASUREMENT = "document_typography_measured";

type NoMeasure = undefined;

type Measure = Omit<AnalyticsEvent, "event_id" | "sequence" | "occurred_at">;

function measureOf(event: JournalEntry["event"]): Measure | NoMeasure {
  if (event.type !== MEASUREMENT) return undefined;
  const {
    event_id: _id,
    sequence: _rank,
    occurred_at: _at,
    ...measure
  } = event;
  return measure;
}
